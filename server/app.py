"""API local do MCOC Rosters. Executar somente em 127.0.0.1."""
import io
import json
import os
import threading
import unicodedata
import zipfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from starlette.middleware.trustedhost import TrustedHostMiddleware

from server.database import ROOT, connect, initialize, snapshot

CLASSES = {"science", "skill", "mutant", "cosmic", "tech", "mystic", "unknown"}
EVOLUTION_FIELDS = {"rank", "level", "awakened", "ascended", "ascensionLevel", "ascensionEligible", "power", "portraitVariant"}


class HeroInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    name: str = Field(min_length=2, max_length=80)
    stars: Literal[6, 7]
    classId: Literal["science", "skill", "mutant", "cosmic", "tech", "mystic", "unknown"] = "unknown"
    power: int | None = Field(default=None, ge=1, le=9999999)
    rank: int | None = Field(default=None, ge=1, le=6)
    level: int | None = Field(default=None, ge=1, le=75)
    awakened: Literal["unknown", "yes", "no"] = "unknown"
    ascended: Literal["unknown", "yes", "no"] = "unknown"
    ascensionEligible: Literal["unknown", "yes", "no"] = "unknown"
    ascensionLevel: int | None = Field(default=None, ge=0, le=6)
    portraitVariant: Literal["unknown", "standard", "firstAppearance"] = "unknown"

    @field_validator("name")
    @classmethod
    def valid_name(cls, value):
        value = value.strip()
        if len(value) < 2 or any(c in "<>|" or unicodedata.category(c).startswith("C") for c in value):
            raise ValueError("Confira o nome e a variante do campeão.")
        return value

    @model_validator(mode="after")
    def evolution(self):
        if isinstance(self.stars, bool):
            raise ValueError("Raridade inválida.")
        if self.rank is not None:
            if self.stars == 6 and self.rank > 5:
                raise ValueError("6★ vai até R5.")
            if self.level is not None and self.level > [25, 35, 45, 55, 65, 75][self.rank - 1]:
                raise ValueError("Nível acima do máximo do rank.")
        elif self.level is not None:
            raise ValueError("Informe o rank para registrar o nível.")
        if self.stars == 6 and (self.ascensionLevel is not None or self.ascensionEligible != "unknown"):
            raise ValueError("Ascensão+ e elegibilidade são campos de 7★.")
        if self.stars == 7 and self.ascended != "unknown":
            raise ValueError("Use o nível de Ascensão+ para 7★.")
        if self.ascensionEligible == "no" and self.ascensionLevel is not None and self.ascensionLevel > 0:
            raise ValueError("Ascensão A1+ exige elegibilidade; confira os valores.")
        return self


class ImportInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    schemaVersion: Literal[1] = 1
    accountId: str
    reviewed: Literal[True] = True
    heroes: list[HeroInput] = Field(default_factory=list, max_length=500)
    updates: list[HeroInput] = Field(default_factory=list, max_length=500)

    @model_validator(mode="after")
    def duplicates(self):
        if not self.heroes and not self.updates:
            raise ValueError("Selecione ao menos um campeão para importar ou atualizar.")
        keys = [(normalize(h.name), h.stars) for h in self.heroes + self.updates]
        if len(keys) != len(set(keys)):
            raise ValueError("Há campeões repetidos no JSON; confira nomes e variantes.")
        return self


class ProgressionInput(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    title: str = Field(min_length=1, max_length=48)
    emblem: Literal["conqueror", "collector", "knight", "thronebreaker", "exemplar", "valiant", "custom"] = "custom"
    nextTitle: str = Field(default="", max_length=48)
    nextEmblem: Literal["conqueror", "collector", "knight", "thronebreaker", "exemplar", "valiant", "custom"] = "custom"
    nextProgress: int | None = Field(default=None, ge=0, le=100)
    requirement: str = Field(default="", max_length=240)
    storyProgress: str = Field(default="", max_length=100)

    @field_validator("title", "nextTitle", "requirement", "storyProgress")
    @classmethod
    def clean_text(cls, value):
        return value.strip()


def normalize(value):
    return "".join(c for c in unicodedata.normalize("NFKD", value).casefold() if c.isalnum())


def create_app(db_path=None):
    db_path = Path(db_path or os.environ.get("MCOC_DB_PATH", ROOT / "local-data" / "rosters.sqlite3"))
    initialize(db_path)
    app = FastAPI(title="MCOC Rosters — banco local", docs_url=None, redoc_url=None)
    publish_lock = threading.Lock()
    publish_job = {"state": "idle", "messages": [], "result": None, "queued": False}
    app.state.publish_job = publish_job
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost", "testserver"])

    @app.middleware("http")
    async def local_writes(request: Request, call_next):
        if request.method not in {"GET", "HEAD", "OPTIONS"}:
            origin = request.headers.get("origin")
            if origin and origin != str(request.base_url).rstrip("/"):
                return JSONResponse({"detail": "Origem não autorizada."}, status_code=403)
            if request.headers.get("x-mcoc-local") != "1":
                return JSONResponse({"detail": "Use o painel local para gravar."}, status_code=403)
        response = await call_next(request)
        if request.method not in {"GET", "HEAD", "OPTIONS"} and request.url.path != "/api/publish" and response.status_code < 400:
            with publish_lock:
                if publish_job["state"] == "running":
                    publish_job["queued"] = True
        response.headers["X-Content-Type-Options"] = "nosniff"
        # The local WebView must show freshly rebuilt frontend assets after a restart.
        response.headers["Cache-Control"] = "no-store"
        return response

    def account_exists(db, account_id):
        if not db.execute("SELECT 1 FROM accounts WHERE id=?", (account_id,)).fetchone():
            raise HTTPException(404, "Conta não encontrada.")

    def find_existing(db, account_id, hero):
        return next((row for row in db.execute("SELECT name,stars FROM roster WHERE account_id=?", (account_id,)) if row["stars"] == hero.stars and normalize(row["name"]) == normalize(hero.name)), None)

    def update_differs(db, account_id, hero):
        existing = find_existing(db, account_id, hero)
        if not existing:
            return False
        roster = db.execute("SELECT data,class_id FROM roster WHERE account_id=? AND name=? AND stars=?", (account_id, existing["name"], hero.stars)).fetchone()
        rank = db.execute("SELECT data FROM ranks WHERE account_id=? AND name=? AND stars=?", (account_id, existing["name"], hero.stars)).fetchone()
        data = json.loads(roster["data"])
        ranks = json.loads(rank["data"]) if rank else {}
        current = {**ranks, "classId": roster["class_id"], "power": ranks.get("power") if ranks.get("power") is not None else data.get("power")}
        return any(getattr(hero, field) != current.get(field) for field in hero.model_fields_set - {"name", "stars"})

    def save_hero(db, account_id, hero, update=False, original=None):
        existing = find_existing(db, account_id, hero)
        if existing and not update:
            return False
        old_name, old_stars = original if original else (existing["name"], hero.stars) if existing else (None, None)
        renamed = old_name is not None and (normalize(old_name) != normalize(hero.name) or old_stars != hero.stars)
        if renamed and existing:
            raise HTTPException(409, "Esta variante e raridade já estão nesta conta.")
        name = existing["name"] if existing else next((r["name"] for r in db.execute("SELECT name FROM champions") if normalize(r["name"]) == normalize(hero.name)), hero.name)
        champion = db.execute("SELECT * FROM champions WHERE name=?", (name,)).fetchone()
        old = db.execute("SELECT data,class_id FROM roster WHERE account_id=? AND name=? AND stars=?", (account_id, old_name, old_stars)).fetchone() if old_name else None
        class_id = hero.classId if "classId" in hero.model_fields_set else champion["class_id"] if renamed and champion else old["class_id"] if old else champion["class_id"] if champion else "unknown"
        if not champion:
            db.execute("INSERT INTO champions VALUES (?,?,NULL)", (name, class_id))
        now = datetime.now(timezone.utc).isoformat()
        data = json.loads(old["data"]) if old else {"name": name, "stars": hero.stars, "power": None}
        if "power" in hero.model_fields_set and hero.power is not None:
            data["power"] = hero.power
        data.update(name=name, stars=hero.stars, classId=class_id, updatedAt=now)
        if not old or hero.power is not None:
            data["verification"] = "local"
        if (not old or renamed) and champion and champion["portrait"]:
            data["portrait"] = champion["portrait"]
        rank_row = db.execute("SELECT data FROM ranks WHERE account_id=? AND name=? AND stars=?", (account_id, old_name, old_stars)).fetchone() if old_name else None
        if renamed:
            db.execute("DELETE FROM ranks WHERE account_id=? AND name=? AND stars=?", (account_id, old_name, old_stars))
            db.execute("DELETE FROM roster WHERE account_id=? AND name=? AND stars=?", (account_id, old_name, old_stars))
        db.execute("INSERT INTO roster VALUES (?,?,?,?,?) ON CONFLICT(account_id,name,stars) DO UPDATE SET class_id=excluded.class_id,data=excluded.data", (account_id, name, hero.stars, class_id, json.dumps(data, ensure_ascii=False)))
        ranks = json.loads(rank_row["data"]) if rank_row else {}
        updates = hero.model_dump(include=hero.model_fields_set & EVOLUTION_FIELDS)
        if updates.get("power") is None:
            updates.pop("power", None)
        if "rank" in updates and "level" not in updates and updates["rank"] != ranks.get("rank"):
            updates["level"] = None
        ranks.update(updates)
        if ranks:
            ranks["updatedAt"] = now
            db.execute("INSERT INTO ranks VALUES (?,?,?,?) ON CONFLICT(account_id,name,stars) DO UPDATE SET data=excluded.data", (account_id, name, hero.stars, json.dumps(ranks, ensure_ascii=False)))
        return True

    @app.get("/api/status")
    def status():
        with connect(db_path) as db:
            return {"mode": "local", "accounts": db.execute("SELECT count(*) FROM accounts").fetchone()[0], "heroes": db.execute("SELECT count(*) FROM roster").fetchone()[0]}

    @app.get("/api/publish")
    def publishing_status():
        with publish_lock:
            return dict(publish_job) | {"messages": list(publish_job["messages"])}

    @app.post("/api/publish", status_code=202)
    def start_publish():
        with publish_lock:
            if publish_job["state"] == "running":
                publish_job["queued"] = True
                publish_job["messages"].append("Nova publicação colocada na fila.")
                return {"state": "running", "queued": True}
            publish_job.update(state="running", messages=["Preparando publicação do banco local…"], result=None, queued=False)

        def run_publish():
            from server.publish import publish

            def log(message):
                with publish_lock:
                    publish_job["messages"].append(str(message))

            while True:
                with publish_lock:
                    publish_job["queued"] = False
                try:
                    result = publish(db_path, log=log)
                except Exception as error:
                    log(f"Publicação interrompida: {error}")
                    with publish_lock:
                        publish_job["state"] = "error"
                    return
                with publish_lock:
                    publish_job["result"] = result
                    if not publish_job["queued"]:
                        publish_job["state"] = "success"
                        return
                    publish_job["messages"].append("Publicação anterior concluída. Enviando alterações que ficaram na fila…")

        threading.Thread(target=run_publish, daemon=True).start()
        return {"state": "running"}

    @app.get("/api/catalog")
    def catalog():
        with connect(db_path) as db:
            return {"classes": [dict(row) | {"icon": f'assets/classes/{row["id"]}.svg'} for row in db.execute("SELECT * FROM classes")], "champions": [dict(row) for row in db.execute("SELECT * FROM champions ORDER BY name")]}

    @app.put("/api/accounts/{account_id}/progression")
    def save_progression(account_id: str, data: ProgressionInput):
        if not data.title:
            raise HTTPException(422, "Informe o nome do título de progressão.")
        with connect(db_path) as db:
            account_exists(db, account_id)
            row = db.execute("SELECT data FROM accounts WHERE id=?", (account_id,)).fetchone()
            account = json.loads(row["data"])
            account["progression"] = data.model_dump()
            db.execute("UPDATE accounts SET data=? WHERE id=?", (json.dumps(account, ensure_ascii=False), account_id))
        return {"saved": True, "progression": data.model_dump()}

    @app.get("/rosters.js")
    def roster_script():
        with connect(db_path) as db:
            data = snapshot(db)["accounts"]
        return Response("const accounts = " + json.dumps(data, ensure_ascii=False) + ";", media_type="text/javascript")

    @app.get("/ranks.json")
    def rank_data():
        with connect(db_path) as db:
            return snapshot(db)["ranks"]

    @app.post("/api/accounts/{account_id}/heroes")
    def add_hero(account_id: str, hero: HeroInput):
        with connect(db_path) as db:
            account_exists(db, account_id)
            if not save_hero(db, account_id, hero):
                raise HTTPException(409, "Este campeão e raridade já estão nesta conta. Use a edição.")
        return {"saved": True}

    @app.put("/api/accounts/{account_id}/heroes")
    def edit_hero(account_id: str, hero: HeroInput):
        with connect(db_path) as db:
            account_exists(db, account_id)
            if not find_existing(db, account_id, hero):
                raise HTTPException(404, "Campeão não encontrado nesta conta.")
            save_hero(db, account_id, hero, update=True)
        return {"saved": True}

    @app.put("/api/accounts/{account_id}/heroes/{original_name}/{original_stars}")
    def rename_hero(account_id: str, original_name: str, original_stars: int, hero: HeroInput):
        with connect(db_path) as db:
            account_exists(db, account_id)
            if not db.execute("SELECT 1 FROM roster WHERE account_id=? AND name=? AND stars=?", (account_id, original_name, original_stars)).fetchone():
                raise HTTPException(404, "Campeão original não encontrado nesta conta.")
            save_hero(db, account_id, hero, update=True, original=(original_name, original_stars))
        return {"saved": True}

    @app.delete("/api/accounts/{account_id}/heroes/{name}/{stars}")
    def delete_hero(account_id: str, name: str, stars: int):
        if stars not in (6, 7):
            raise HTTPException(422, "Raridade inválida.")
        with connect(db_path) as db:
            account_exists(db, account_id)
            existing = db.execute("SELECT 1 FROM roster WHERE account_id=? AND name=? AND stars=?",
                                  (account_id, name, stars)).fetchone()
            if not existing:
                raise HTTPException(404, "Campeão não encontrado nesta conta e raridade.")
            db.execute("DELETE FROM ranks WHERE account_id=? AND name=? AND stars=?", (account_id, name, stars))
            db.execute("DELETE FROM roster WHERE account_id=? AND name=? AND stars=?", (account_id, name, stars))
        return {"deleted": True, "accountId": account_id, "name": name, "stars": stars}

    def review(db, account_id, data):
        account_exists(db, account_id)
        if data.accountId != account_id:
            raise HTTPException(422, "JSON de outra conta. Selecione a conta correta.")
        additions, existing, updates, unchanged_updates = [], [], [], []
        for hero in data.heroes:
            (existing if find_existing(db, account_id, hero) else additions).append(hero.model_dump(exclude_unset=True))
        for hero in data.updates:
            if not find_existing(db, account_id, hero):
                raise HTTPException(422, f"Atualização sem campeão cadastrado: {hero.name} {hero.stars}★.")
            (updates if update_differs(db, account_id, hero) else unchanged_updates).append(hero.model_dump(exclude_unset=True))
        return {"additions": additions, "existing": existing, "updates": updates, "unchangedUpdates": unchanged_updates}

    @app.post("/api/accounts/{account_id}/import/preview")
    def preview_import(account_id: str, data: ImportInput):
        with connect(db_path) as db:
            return review(db, account_id, data)

    @app.post("/api/accounts/{account_id}/import")
    def import_heroes(account_id: str, data: ImportInput):
        with connect(db_path) as db:
            result = review(db, account_id, data)
            saved = sum(save_hero(db, account_id, hero) for hero in data.heroes)
            updated = sum(save_hero(db, account_id, hero, update=True) for hero in data.updates if update_differs(db, account_id, hero))
        response = {"saved": saved, "skipped": len(result["existing"]) + len(result["unchangedUpdates"])}
        if data.updates:
            response["updated"] = updated
        return response

    @app.get("/api/export")
    def export_json():
        with connect(db_path) as db:
            data = snapshot(db)
            data["catalog"] = [dict(row) for row in db.execute("SELECT * FROM champions")]
        return Response(json.dumps({"schemaVersion": 1, **data}, ensure_ascii=False, indent=2), media_type="application/json", headers={"Content-Disposition": 'attachment; filename="mcoc-backup.json"'})

    @app.get("/api/export/account/{account_id}")
    def export_account(account_id: str):
        with connect(db_path) as db:
            account_exists(db, account_id)
            data = snapshot(db)
        account = next(account for account in data["accounts"] if account["id"] == account_id)
        heroes = []
        for hero in account["heroes"]:
            item = {key: hero[key] for key in ("name", "stars", "classId")}
            saved = data["ranks"]["records"].get(f'{account_id}|{hero["name"]}|{hero["stars"]}', {})
            item.update({key: value for key, value in saved.items() if key in EVOLUTION_FIELDS})
            if "power" not in item:
                item["power"] = hero.get("observedPower", {}).get("value") or (hero.get("power") if hero.get("verification") in {"owner", "screenshot", "local"} else None)
            heroes.append(item)
        return Response(json.dumps({"schemaVersion": 1, "reviewed": True, "accountId": account_id, "heroes": heroes}, ensure_ascii=False, indent=2), media_type="application/json", headers={"Content-Disposition": f'attachment; filename="mcoc-{account_id}.json"'})

    @app.get("/api/export/site")
    def export_site():
        with connect(db_path) as db:
            data = snapshot(db)
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
            archive.writestr("rosters.js", "const accounts = " + json.dumps(data["accounts"], ensure_ascii=False, indent=2) + ";\n")
            archive.writestr("ranks.json", json.dumps(data["ranks"], ensure_ascii=False, indent=2) + "\n")
        return Response(buffer.getvalue(), media_type="application/zip", headers={"Content-Disposition": 'attachment; filename="mcoc-publicar.zip"'})

    # Only public site assets are served. The database, source, Git metadata and
    # backups never share a static-file mount with the public frontend.
    public_files = {p.name for p in ROOT.iterdir() if p.suffix in {".js", ".css"}}
    public_files.add("top-tier-catalog.json")

    @app.get("/")
    def index():
        return FileResponse(ROOT / "index.html")

    @app.get("/{filename}")
    def public_file(filename: str):
        if filename not in public_files:
            raise HTTPException(404)
        return FileResponse(ROOT / filename)

    @app.get("/assets/{asset_path:path}")
    def asset(asset_path: str):
        target = (ROOT / "assets" / asset_path).resolve()
        if not target.is_relative_to((ROOT / "assets").resolve()) or not target.is_file():
            raise HTTPException(404)
        return FileResponse(target)

    return app

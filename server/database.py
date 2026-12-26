"""Base local: catálogo, contas, posse por raridade e evolução independentes."""
import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(os.environ.get("MCOC_PROJECT_ROOT", Path(__file__).resolve().parents[1]))


def read_js_json(path, variable):
    source = path.read_text(encoding="utf-8")
    return json.loads(source.split(f"const {variable} =", 1)[1].strip().removesuffix(";"))


@contextmanager
def connect(path):
    connection = sqlite3.connect(path, timeout=15)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys=ON")
    try:
        with connection:
            yield connection
    finally:
        connection.close()


def sync_sidekick_catalog(db):
    catalog_path = ROOT / "sidekick-catalog.json"
    if not catalog_path.exists():
        return
    for hero in json.loads(catalog_path.read_text(encoding="utf-8"))["champions"]:
        db.execute("INSERT OR IGNORE INTO champions (name,class_id,portrait) VALUES (?,?,?)",
                   (hero["name"], hero["classId"], hero["portrait"]))
        db.execute("UPDATE champions SET portrait=? WHERE name=? AND portrait IS NULL",
                   (hero["portrait"], hero["name"]))


def normalize_rank_levels(db):
    for row in db.execute("SELECT account_id,name,stars,data FROM ranks").fetchall():
        data = json.loads(row["data"])
        rank = data.get("rank")
        stars = row["stars"]
        valid_rank = isinstance(rank, int) and not isinstance(rank, bool) and 1 <= rank <= (5 if stars == 6 else 6)
        level = [25, 35, 45, 55, 65, 75][rank - 1] if valid_rank else None
        if data.get("level") == level and (level is not None or "level" not in data):
            continue
        if level is None:
            data.pop("level", None)
        else:
            data["level"] = level
        db.execute("UPDATE ranks SET data=? WHERE account_id=? AND name=? AND stars=?",
                   (json.dumps(data, ensure_ascii=False), row["account_id"], row["name"], row["stars"]))


def initialize(path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with connect(path) as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS classes (id TEXT PRIMARY KEY, name TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS champions (
                name TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES classes(id), portrait TEXT);
            CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, data TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS roster (
                account_id TEXT NOT NULL REFERENCES accounts(id),
                name TEXT NOT NULL REFERENCES champions(name), stars INTEGER NOT NULL CHECK(stars IN (6,7)),
                class_id TEXT NOT NULL REFERENCES classes(id), data TEXT NOT NULL,
                PRIMARY KEY(account_id,name,stars));
            CREATE TABLE IF NOT EXISTS ranks (
                account_id TEXT NOT NULL, name TEXT NOT NULL, stars INTEGER NOT NULL, data TEXT NOT NULL,
                PRIMARY KEY(account_id,name,stars),
                FOREIGN KEY(account_id,name,stars) REFERENCES roster(account_id,name,stars));
        """)
        # Migration runs once. Restarting never overwrites local edits with the snapshot.
        if db.execute("SELECT 1 FROM metadata WHERE key='seed_version'").fetchone():
            sync_sidekick_catalog(db)
            normalize_rank_levels(db)
            return
        catalog = read_js_json(ROOT / "class-catalog.js", "championClassCatalog")
        portraits = read_js_json(ROOT / "portraits.js", "portraits")
        for item in catalog["classes"]:
            db.execute("INSERT INTO classes VALUES (?,?)", (item["id"], item["name"]))
        for name, class_id in catalog["champions"].items():
            db.execute("INSERT INTO champions VALUES (?,?,?)", (name, class_id, portraits.get(name)))
        for account in read_js_json(ROOT / "rosters.js", "accounts"):
            metadata = {k: v for k, v in account.items() if k != "heroes"}
            db.execute("INSERT INTO accounts VALUES (?,?)", (account["id"], json.dumps(metadata, ensure_ascii=False)))
            for hero in account["heroes"]:
                name = hero["name"]
                base_class = catalog["champions"].get(name, hero.get("classId", "unknown"))
                class_id = hero.get("classId") or catalog["portraits"].get(Path(hero.get("portrait", "")).stem, base_class)
                db.execute("INSERT OR IGNORE INTO champions VALUES (?,?,?)", (name, base_class, portraits.get(name)))
                db.execute("INSERT INTO roster VALUES (?,?,?,?,?)", (account["id"], name, hero["stars"], class_id, json.dumps(hero, ensure_ascii=False)))
        ranks = json.loads((ROOT / "ranks.json").read_text(encoding="utf-8"))
        for key, data in ranks["records"].items():
            account_id, name, stars = key.split("|")
            db.execute("INSERT INTO ranks VALUES (?,?,?,?)", (account_id, name, int(stars), json.dumps(data, ensure_ascii=False)))
        db.execute("INSERT INTO metadata VALUES ('seed_version','1')")
        sync_sidekick_catalog(db)
        normalize_rank_levels(db)


def snapshot(db):
    accounts = []
    for row in db.execute("SELECT id,data FROM accounts ORDER BY rowid"):
        account = json.loads(row["data"])
        account["heroes"] = []
        for hero in db.execute("SELECT data,class_id FROM roster WHERE account_id=? ORDER BY rowid", (row["id"],)):
            account["heroes"].append({**json.loads(hero["data"]), "classId": hero["class_id"]})
        seven = sum(hero["stars"] == 7 for hero in account["heroes"])
        six = sum(hero["stars"] == 6 for hero in account["heroes"])
        account["status"] = f"{seven} registros 7★ e {six} registros 6★. Dados do banco local."
        accounts.append(account)
    ranks = {f'{row["account_id"]}|{row["name"]}|{row["stars"]}': json.loads(row["data"]) for row in db.execute("SELECT * FROM ranks")}
    return {"accounts": accounts, "ranks": {"version": 1, "records": ranks}}

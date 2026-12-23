import io
import json
import uuid
import unittest
import zipfile
from pathlib import Path

from fastapi.testclient import TestClient
from server.app import create_app
from server.database import ROOT, connect, read_js_json, snapshot


class LocalDatabaseTests(unittest.TestCase):
    def setUp(self):
        test_root = ROOT / "local-data" / "tests"
        test_root.mkdir(parents=True, exist_ok=True)
        self.test_dir = test_root / uuid.uuid4().hex
        self.test_dir.mkdir()
        self.path = self.test_dir / "test.sqlite3"
        self.client = TestClient(create_app(self.path), headers={"X-MCOC-Local": "1"})

    def tearDown(self):
        self.client.close()
        for file in self.test_dir.iterdir():
            file.unlink()
        self.test_dir.rmdir()

    def test_migration_preserves_every_record_and_rank(self):
        source = read_js_json(ROOT / "rosters.js", "accounts")
        with connect(self.path) as db:
            result = snapshot(db)
        self.assertEqual(sum(len(a["heroes"]) for a in result["accounts"]), sum(len(a["heroes"]) for a in source))
        for old, new in zip(source, result["accounts"]):
            for old_hero, new_hero in zip(old["heroes"], new["heroes"]):
                self.assertEqual(old_hero, {k: new_hero[k] for k in old_hero})
        self.assertEqual(result["ranks"], json.loads((ROOT / "ranks.json").read_text(encoding="utf-8")))
        counts = {a["id"]: len(a["heroes"]) for a in result["accounts"]}
        self.assertEqual(counts["slimcrazy99"], 258)

    def test_add_edit_restart_and_rarity_are_independent(self):
        url = "/api/accounts/slimcrazy/heroes"
        hero = {"name": "Campeão de teste", "stars": 7, "classId": "mystic", "rank": 2, "level": 35, "power": 12345, "ascensionEligible": "yes", "ascensionLevel": 0}
        self.assertEqual(self.client.post(url, json=hero).status_code, 200)
        self.assertEqual(self.client.post(url, json=hero).status_code, 409)
        self.assertEqual(self.client.post(url, json={"name": hero["name"], "stars": 6, "classId": "mystic", "ascended": "yes"}).status_code, 200)
        self.assertEqual(self.client.put(url, json={"name": hero["name"], "stars": 7, "rank": 3}).status_code, 200)
        restarted = TestClient(create_app(self.path))
        records = restarted.get("/ranks.json").json()["records"]
        row = records["slimcrazy|Campeão de teste|7"]
        self.assertEqual(row["rank"], 3)
        self.assertIsNone(row["level"])
        self.assertEqual(row["power"], 12345)
        self.assertEqual(row["ascensionLevel"], 0)
        self.assertEqual(records["slimcrazy|Campeão de teste|6"]["ascended"], "yes")
        self.assertNotIn("slimcrazy99|Campeão de teste|7", records)
        restarted.close()

    def test_edit_during_publication_is_saved_and_queued(self):
        job = self.client.app.state.publish_job
        before = self.client.get("/api/status").json()["heroes"]
        job.update(state="running", queued=False)
        response = self.client.post("/api/accounts/slimcrazy/heroes", json={"name": "Campeão na fila", "stars": 7})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(self.client.get("/api/publish").json()["queued"])
        self.assertEqual(self.client.get("/api/status").json()["heroes"], before + 1)

    def test_variant_correction_moves_one_account_without_duplicate(self):
        url = "/api/accounts/slimcrazyx/heroes/Black%20Widow/7"
        with connect(self.path) as db:
            corrected = db.execute(
                "SELECT data FROM roster WHERE account_id=? AND name=? AND stars=?",
                ("slimcrazyx", "Black Widow (Deadly Origin)", 7),
            ).fetchone()
            self.assertIsNotNone(corrected)
            legacy = json.loads(corrected["data"])
            legacy["name"] = "Black Widow"
            legacy["portrait"] = db.execute(
                "SELECT portrait FROM champions WHERE name=?", ("Black Widow",)
            ).fetchone()["portrait"]
            db.execute(
                "DELETE FROM ranks WHERE account_id=? AND name=? AND stars=?",
                ("slimcrazyx", "Black Widow (Deadly Origin)", 7),
            )
            db.execute(
                "UPDATE roster SET name=?, data=? WHERE account_id=? AND name=? AND stars=?",
                (
                    "Black Widow",
                    json.dumps(legacy, ensure_ascii=False),
                    "slimcrazyx",
                    "Black Widow (Deadly Origin)",
                    7,
                ),
            )
            db.execute("INSERT INTO ranks VALUES (?,?,?,?)", ("slimcrazyx", "Black Widow", 7, json.dumps({"rank": 2, "awakened": "yes"})))
        before = self.client.get("/api/status").json()["heroes"]
        response = self.client.put(url, json={"name": "Black Widow (Deadly Origin)", "stars": 7, "classId": "skill", "power": 19060})
        self.assertEqual(response.status_code, 200)
        with connect(self.path) as db:
            rows = [dict(row) for row in db.execute("SELECT account_id,name,stars,data FROM roster WHERE name LIKE 'Black Widow%' ORDER BY account_id,name")]
        self.assertEqual(self.client.get("/api/status").json()["heroes"], before)
        self.assertFalse(any(row["account_id"] == "slimcrazyx" and row["name"] == "Black Widow" for row in rows))
        corrected = next(row for row in rows if row["account_id"] == "slimcrazyx" and row["name"] == "Black Widow (Deadly Origin)")
        self.assertEqual(json.loads(corrected["data"])["portrait"], "assets/catalog-portraits/black-widow-deadly-origin.png")
        self.assertTrue(any(row["account_id"] == "slimcrazy99" and row["name"] == "Black Widow" for row in rows))
        ranks = self.client.get("/ranks.json").json()["records"]
        self.assertNotIn("slimcrazyx|Black Widow|7", ranks)
        self.assertEqual(ranks["slimcrazyx|Black Widow (Deadly Origin)|7"]["rank"], 2)
        self.assertEqual(ranks["slimcrazyx|Black Widow (Deadly Origin)|7"]["awakened"], "yes")
        self.assertEqual(self.client.put("/api/accounts/slimcrazyx/heroes/Black%20Widow%20%28Deadly%20Origin%29/7", json={"name": "Black Panther (Civil War)", "stars": 7}).status_code, 409)

    def test_delete_one_account_rarity_and_its_evolution_only(self):
        account = "slimcrazyx"
        name = "Man-Thing"
        url = f"/api/accounts/{account}/heroes/{name}/7"
        before = self.client.get("/api/status").json()["heroes"]
        self.assertEqual(self.client.post(f"/api/accounts/{account}/heroes", json={"name": name, "stars": 6}).status_code, 200)
        self.assertEqual(self.client.put(f"/api/accounts/{account}/heroes", json={"name": name, "stars": 7, "rank": 2, "awakened": "yes"}).status_code, 200)
        self.assertEqual(self.client.delete(url).json(), {"deleted": True, "accountId": account, "name": name, "stars": 7})
        self.assertEqual(self.client.get("/api/status").json()["heroes"], before)
        with connect(self.path) as db:
            self.assertIsNone(db.execute("SELECT 1 FROM roster WHERE account_id=? AND name=? AND stars=7", (account, name)).fetchone())
            self.assertIsNone(db.execute("SELECT 1 FROM ranks WHERE account_id=? AND name=? AND stars=7", (account, name)).fetchone())
            self.assertIsNotNone(db.execute("SELECT 1 FROM roster WHERE account_id=? AND name=? AND stars=6", (account, name)).fetchone())
            self.assertIsNotNone(db.execute("SELECT 1 FROM champions WHERE name=?", (name,)).fetchone())
            self.assertIsNotNone(db.execute("SELECT 1 FROM roster WHERE account_id=? AND name=? AND stars=7", ("slimcrazy", name)).fetchone())
        self.assertEqual(self.client.delete(url).status_code, 404)
        self.assertEqual(self.client.delete(f"/api/accounts/slimcrazy/heroes/{name}/5").status_code, 422)

    def test_import_preview_idempotence_and_existing_preservation(self):
        payload = {"schemaVersion": 1, "reviewed": True, "accountId": "slimcrazy99", "heroes": [{"name": "Jean Grey", "stars": 6, "power": 1}, {"name": "Campeão novo", "stars": 7, "classId": "tech"}]}
        prefix = "/api/accounts/slimcrazy99/import"
        original = self.client.get("/ranks.json").json()
        review = self.client.post(prefix + "/preview", json=payload)
        self.assertEqual(review.status_code, 200)
        self.assertEqual(len(review.json()["additions"]), 1)
        self.assertEqual(self.client.get("/api/status").json()["heroes"], sum(len(a["heroes"]) for a in read_js_json(ROOT / "rosters.js", "accounts")))
        self.assertEqual(self.client.post(prefix, json=payload).json(), {"saved": 1, "skipped": 1})
        self.assertEqual(self.client.post(prefix, json=payload).json(), {"saved": 0, "skipped": 2})
        self.assertEqual(self.client.get("/ranks.json").json(), original)
        self.assertEqual(self.client.post("/api/accounts/slimcrazy/import", json=payload).status_code, 422)

    def test_reviewed_existing_update_is_field_scoped_and_idempotent(self):
        prefix = "/api/accounts/slimcrazyx/import"
        name = "Campeão temporário da atualização"
        self.assertEqual(self.client.post("/api/accounts/slimcrazyx/heroes", json={
            "name": name, "stars": 7, "power": 12345}).status_code, 200)
        payload = {"schemaVersion": 1, "reviewed": True, "accountId": "slimcrazyx", "heroes": [],
                   "updates": [{"name": name, "stars": 7, "rank": 1, "awakened": "yes"}]}
        with connect(self.path) as db:
            original = json.loads(db.execute("SELECT data FROM roster WHERE account_id=? AND name=? AND stars=7",
                                             ("slimcrazyx", name)).fetchone()[0])
        preview = self.client.post(prefix + "/preview", json=payload)
        self.assertEqual(preview.status_code, 200)
        self.assertEqual(len(preview.json()["updates"]), 1)
        self.assertEqual(self.client.post(prefix, json=payload).json(), {"saved": 0, "skipped": 0, "updated": 1})
        self.assertEqual(self.client.post(prefix, json=payload).json(), {"saved": 0, "skipped": 1, "updated": 0})
        with connect(self.path) as db:
            roster = json.loads(db.execute("SELECT data FROM roster WHERE account_id=? AND name=? AND stars=7",
                                           ("slimcrazyx", name)).fetchone()[0])
            rank = json.loads(db.execute("SELECT data FROM ranks WHERE account_id=? AND name=? AND stars=7",
                                         ("slimcrazyx", name)).fetchone()[0])
        self.assertEqual(roster["power"], original["power"])
        self.assertEqual(rank["rank"], 1)
        self.assertEqual(rank["awakened"], "yes")

    def test_invalid_batch_is_atomic_and_rejects_ambiguous_duplicates(self):
        payload = {"accountId": "slimcrazy", "heroes": [{"name": "Novo válido", "stars": 7}, {"name": "Inválido", "stars": 6, "rank": 6}]}
        self.assertEqual(self.client.post("/api/accounts/slimcrazy/import", json=payload).status_code, 422)
        self.assertEqual(self.client.get("/api/status").json()["heroes"], sum(len(a["heroes"]) for a in read_js_json(ROOT / "rosters.js", "accounts")))
        payload["heroes"] = [{"name": "Nova", "stars": 7}, {"name": "nóva", "stars": 7}]
        self.assertEqual(self.client.post("/api/accounts/slimcrazy/import", json=payload).status_code, 422)
        for invalid in [{"name": "Teste", "stars": 7, "ascended": "yes"}, {"name": "Teste", "stars": 7, "rank": 1, "level": 26}, {"name": "Teste", "stars": 7, "ascensionEligible": "no", "ascensionLevel": 1}, {"name": "<script>", "stars": 7}]:
            self.assertEqual(self.client.post("/api/accounts/slimcrazy/heroes", json=invalid).status_code, 422)

    def test_exports_and_database_is_not_public(self):
        response = self.client.get("/api/export/site")
        archive = zipfile.ZipFile(io.BytesIO(response.content))
        self.assertEqual(set(archive.namelist()), {"rosters.js", "ranks.json"})
        source = archive.read("rosters.js").decode()
        accounts = json.loads(source.removeprefix("const accounts = ").strip().removesuffix(";"))
        self.assertEqual(sum(len(a["heroes"]) for a in accounts), sum(len(a["heroes"]) for a in read_js_json(ROOT / "rosters.js", "accounts")))
        backup = self.client.get("/api/export").json()
        self.assertEqual(len(backup["accounts"]), 5)
        account_export = self.client.get("/api/export/account/slimcrazy99").json()
        review = self.client.post("/api/accounts/slimcrazy99/import/preview", json=account_export)
        self.assertEqual(review.status_code, 200)
        self.assertEqual(len(review.json()["existing"]), 258)
        for path in ["/local-data/rosters.sqlite3", "/server/app.py", "/.git/config"]:
            self.assertEqual(self.client.get(path).status_code, 404)
        self.assertEqual(self.client.get("/assets/classes/science.svg").status_code, 200)
        self.assertEqual(self.client.get("/assets/catalog-portraits/abomination.png").status_code, 200)
        self.assertEqual(self.client.post("/api/accounts/slimcrazy/heroes", json={"name": "Teste", "stars": 7}, headers={"Origin": "https://evil.example"}).status_code, 403)
        with TestClient(create_app(self.path)) as unauthenticated:
            self.assertEqual(unauthenticated.post("/api/accounts/slimcrazy/heroes", json={"name": "Teste", "stars": 7}).status_code, 403)

    def test_sidekick_catalog_does_not_add_owned_heroes(self):
        catalog = self.client.get("/api/catalog").json()["champions"]
        source = json.loads((ROOT / "sidekick-catalog.json").read_text(encoding="utf-8"))["champions"]
        self.assertEqual(len(source), 340)
        self.assertTrue(all(any(row["name"] == hero["name"] and row["portrait"] for row in catalog) for hero in source))
        with connect(self.path) as db:
            owned = sum(len(account["heroes"]) for account in snapshot(db)["accounts"])
        original = sum(len(account["heroes"]) for account in read_js_json(ROOT / "rosters.js", "accounts"))
        self.assertEqual(owned, original)


if __name__ == "__main__":
    unittest.main()

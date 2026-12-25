import copy
import json
import shutil
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

from server import publish as module
from server.database import ROOT, initialize, connect, snapshot


class MergeTests(unittest.TestCase):
    def setUp(self):
        self.base = {"accounts": [{"id": "a", "name": "Conta", "heroes": [{"name": "Jean Grey", "stars": 7, "power": 100}, {"name": "Jean Grey", "stars": 6, "power": 200}]}], "ranks": {"version": 1, "records": {"a|Jean Grey|7": {"rank": 1, "power": 100, "updatedAt": "2026-01"}}}}

    def test_different_fields_merge_and_star_variants_stay_separate(self):
        local, remote = copy.deepcopy(self.base), copy.deepcopy(self.base)
        local["ranks"]["records"]["a|Jean Grey|7"].update(rank=2, updatedAt="2026-03")
        remote["ranks"]["records"]["a|Jean Grey|7"].update(power=250, updatedAt="2026-02")
        remote["accounts"][0]["heroes"][1]["power"] = 300
        local["accounts"][0]["heroes"][0]["classId"] = "mutant"
        result = module.merge_snapshots(self.base, local, remote)
        row = result["ranks"]["records"]["a|Jean Grey|7"]
        self.assertEqual((row["rank"], row["power"], row["updatedAt"]), (2, 250, "2026-03"))
        self.assertEqual([h["stars"] for h in result["accounts"][0]["heroes"]], [7, 6])
        self.assertEqual(result["accounts"][0]["heroes"][1]["power"], 300)

    def test_same_field_conflict_is_explicit(self):
        local, remote = copy.deepcopy(self.base), copy.deepcopy(self.base)
        local["ranks"]["records"]["a|Jean Grey|7"]["rank"] = 2
        remote["ranks"]["records"]["a|Jean Grey|7"]["rank"] = 3
        with self.assertRaisesRegex(RuntimeError, "Conflito.*rank"):
            module.merge_snapshots(self.base, local, remote)

    def test_duplicate_addition_and_unchanged_snapshot_are_idempotent(self):
        result = module.merge_snapshots(self.base, self.base, self.base)
        self.assertEqual(module.keyed(result), module.keyed(self.base))
        local, remote = copy.deepcopy(self.base), copy.deepcopy(self.base)
        hero = {"name": "Novo", "stars": 7}
        local["accounts"][0]["heroes"].append(hero)
        remote["accounts"][0]["heroes"].append(hero)
        self.assertEqual(len(module.merge_snapshots(self.base, local, remote)["accounts"][0]["heroes"]), 3)

    def test_live_edit_is_preserved_after_upload(self):
        live, published = copy.deepcopy(self.base), copy.deepcopy(self.base)
        live["ranks"]["records"]["a|Jean Grey|7"]["rank"] = 3
        live["accounts"][0]["heroes"].append({"name": "Novo", "stars": 7, "power": 123})
        published["ranks"]["records"]["a|Jean Grey|7"]["power"] = 250
        result = module.merge_live_changes(self.base, live, published)
        self.assertEqual(result["ranks"]["records"]["a|Jean Grey|7"]["rank"], 3)
        self.assertEqual(result["ranks"]["records"]["a|Jean Grey|7"]["power"], 250)
        self.assertEqual(len(result["accounts"][0]["heroes"]), 3)


class PublishingTests(unittest.TestCase):
    def setUp(self):
        self.path = ROOT / "local-data" / "publish-tests" / uuid.uuid4().hex
        self.path.mkdir(parents=True)
        self.db = self.path / "test.sqlite3"
        initialize(self.db)
        self.calls = []
        self.baseline = module.git_snapshot("HEAD")

    def tearDown(self):
        # Every file here was created by this test; exact resolved directory is checked.
        self.assertTrue(self.path.resolve().is_relative_to((ROOT / "local-data" / "publish-tests").resolve()))
        shutil.rmtree(self.path)

    def fake_command(self, *args, **kwargs):
        self.calls.append(args)
        if args[:3] == ("git", "branch", "--show-current"):
            return "main"
        if args[:4] == ("git", "remote", "get-url", "origin"):
            return "https://github.com/FernandoRS99/MCOC-Rosters.git"
        return ""

    def test_dry_run_never_exports_commits_pushes_or_changes_database(self):
        with patch.object(module, "command", side_effect=self.fake_command), patch.object(module, "git_snapshot", return_value=self.baseline):
            result = module.publish(self.db, dry_run=True, log=lambda _: None)
        self.assertTrue(result["dryRun"])
        self.assertFalse(any(args[:2] in [("git", "commit"), ("git", "push"), ("git", "add")] for args in self.calls))
        with connect(self.db) as db:
            self.assertIsNone(db.execute("SELECT 1 FROM metadata WHERE key='publish_base'").fetchone())

    def test_unknown_code_change_blocks_publication(self):
        def command(*args, **kwargs):
            if args[:3] == ("git", "diff", "--name-only"):
                return "server/unknown.py"
            return self.fake_command(*args, **kwargs)
        with patch.object(module, "command", side_effect=command):
            with self.assertRaisesRegex(RuntimeError, "fora dos arquivos do site"):
                module.publish(self.db, log=lambda _: None)

    def test_roster_import_tool_changes_are_local_only(self):
        allowed = {
            "README.md",
            "tools/roster_import/README.md",
            "tools/roster_import/iniciar.pyw",
            "tools/roster_import/parse_roster.py",
            "tools/roster_import/review.html",
        }
        dirty = [*allowed, "BANCO-LOCAL.md"]
        blocked = [
            path
            for path in dirty
            if path in module.DATA_FILES
            or (not module.is_publishable_frontend(path) and path not in module.LOCAL_ONLY_FILES and path not in module.VERSIONED_CODE_FILES)
        ]
        self.assertEqual(blocked, [])


if __name__ == "__main__":
    unittest.main()

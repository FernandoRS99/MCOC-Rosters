"""Migrate owned champions to the downloaded English catalog, atomically.

Run --check first. The apply step requires the application to be stopped.
"""
import argparse
import json
import sqlite3
import unicodedata
from collections import Counter
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATABASE = ROOT / "local-data/rosters.sqlite3"
PENDING = {
    ("kakashi-slim", "Homem-Formiga"): "Ant-Man (variant unknown)",
    ("tensa-slim", "Homem-Formiga"): "Ant-Man (variant unknown)",
    ("kakashi-slim", "Homem-Aranha"): "Spider-Man (variant unknown)",
    ("kakashi-slim", "Visão"): "Vision (variant unknown)",
}
SPECIFIC = {
    ("slimcrazy99", "Homem-Formiga", 6): "Ant-Man (Future)",
    ("slimcrazy", "Homem-Aranha", 7): "Spider-Man (Classic)",
}


def norm(value):
    value = unicodedata.normalize("NFKD", value).casefold()
    return "".join(char for char in value if char.isalnum() and not unicodedata.combining(char))


def load_plan(db):
    catalog = json.loads((ROOT / "sidekick-catalog.json").read_text(encoding="utf-8"))["champions"]
    manual = json.loads((ROOT / "tools/english-name-mapping.json").read_text(encoding="utf-8"))
    by_name = {norm(item["name"]): item for item in catalog}
    by_slug = {norm(Path(item["portrait"]).stem): item for item in catalog}
    old_catalog = {row["name"]: row for row in db.execute("SELECT * FROM champions")}
    plan = []
    for row in db.execute("SELECT account_id,name,stars,class_id,data FROM roster ORDER BY account_id,name,stars"):
        old = old_catalog[row["name"]]
        hero = json.loads(row["data"])
        name = row["name"]
        key = (row["account_id"], name, row["stars"])
        pending = PENDING.get(key[:2]) or (name if name in PENDING.values() else None)
        if pending:
            target, portrait, target_class = pending, None, row["class_id"]
        else:
            image = hero.get("portrait") or old["portrait"] or ""
            slug = norm(Path(image).stem)
            target_name = SPECIFIC.get(key) or manual.get(name)
            source = by_name.get(norm(target_name)) if target_name else by_name.get(norm(name)) or by_slug.get(slug)
            if not source:
                raise ValueError(f"No catalog match: {key}")
            target, portrait = source["name"], source["portrait"]
            target_class = "mutant" if name == "Cristal" else row["class_id"]
            if target_class not in (source["classId"], "unknown"):
                raise ValueError(f"Class mismatch: {key}: {target_class} != {source['classId']}")
            if not (ROOT / portrait).is_file():
                raise ValueError(f"Missing portrait: {portrait}")
        plan.append({"account": row["account_id"], "old": name, "name": target,
                     "stars": row["stars"], "classId": target_class, "portrait": portrait,
                     "data": hero, "oldClassId": row["class_id"]})
    keys = [(p["account"], p["name"], p["stars"]) for p in plan]
    duplicates = [key for key, count in Counter(keys).items() if count > 1]
    if duplicates:
        raise ValueError(f"Target duplicates: {duplicates}")
    return plan, catalog


def apply(db, plan, catalog):
    before = {tuple(row[:3]): (row[3], json.loads(row[4])) for row in
              db.execute("SELECT account_id,name,stars,class_id,data FROM roster")}
    ranks_before = {tuple(row[:3]): row[3] for row in db.execute("SELECT account_id,name,stars,data FROM ranks")}
    source_names = {item["name"] for item in catalog}
    for item in catalog:
        db.execute("INSERT OR IGNORE INTO champions VALUES (?,?,?)",
                   (item["name"], item["classId"], item["portrait"]))
        db.execute("UPDATE champions SET class_id=?,portrait=? WHERE name=?",
                   (item["classId"], item["portrait"], item["name"]))
    for item in plan:
        if item["name"] not in source_names:
            db.execute("INSERT OR IGNORE INTO champions VALUES (?,?,NULL)",
                       (item["name"], item["classId"]))
    for item in plan:
        old_key = (item["account"], item["old"], item["stars"])
        new_key = (item["account"], item["name"], item["stars"])
        data = dict(item["data"])
        data["name"] = item["name"]
        if item["portrait"] is None:
            data.pop("portrait", None)
        else:
            data["portrait"] = item["portrait"]
        encoded = json.dumps(data, ensure_ascii=False)
        if old_key == new_key:
            db.execute("UPDATE roster SET class_id=?,data=? WHERE account_id=? AND name=? AND stars=?",
                       (item["classId"], encoded, *old_key))
        else:
            db.execute("INSERT INTO roster VALUES (?,?,?,?,?)", (*new_key, item["classId"], encoded))
            if old_key in ranks_before:
                db.execute("INSERT INTO ranks VALUES (?,?,?,?)", (*new_key, ranks_before[old_key]))
                db.execute("DELETE FROM ranks WHERE account_id=? AND name=? AND stars=?", old_key)
            db.execute("DELETE FROM roster WHERE account_id=? AND name=? AND stars=?", old_key)
    for row in db.execute("SELECT id,data FROM accounts"):
        data = json.loads(row["data"])
        leader = data.get("profile", {}).get("currentLeader")
        if leader:
            match = [p for p in plan if p["account"] == row["id"] and p["old"] == leader["name"] and p["stars"] == leader["stars"]]
            if len(match) != 1:
                raise ValueError(f"Leader not mapped: {row['id']}")
            leader["name"] = match[0]["name"]
            db.execute("UPDATE accounts SET data=? WHERE id=?", (json.dumps(data, ensure_ascii=False), row["id"]))
    keep = source_names | {p["name"] for p in plan}
    for row in db.execute("SELECT name FROM champions"):
        if row["name"] not in keep:
            db.execute("DELETE FROM champions WHERE name=?", (row["name"],))
    after = {tuple(row[:3]): (row[3], json.loads(row[4])) for row in
             db.execute("SELECT account_id,name,stars,class_id,data FROM roster")}
    ranks_after = {tuple(row[:3]): row[3] for row in db.execute("SELECT account_id,name,stars,data FROM ranks")}
    assert len(after) == len(before) == len(plan)
    assert len(ranks_after) == len(ranks_before)
    for item in plan:
        old_key = (item["account"], item["old"], item["stars"])
        new_key = (item["account"], item["name"], item["stars"])
        original = dict(before[old_key][1])
        migrated = dict(after[new_key][1])
        for data in (original, migrated):
            data.pop("name", None)
            data.pop("portrait", None)
        assert original == migrated, old_key
        assert ranks_before.get(old_key) == ranks_after.get(new_key), old_key
        assert after[new_key][0] == item["classId"]
    assert db.execute("PRAGMA foreign_key_check").fetchall() == []
    assert db.execute("SELECT COUNT(*) FROM champions").fetchone()[0] == len(keep)


def write_aliases(plan):
    aliases = {}
    for item in plan:
        aliases.setdefault(item["account"], {})[item["old"]] = item["name"]
    output = "// Historical Portuguese keys used by editorial recommendations and guides.\n"
    output += "const rosterNameAliases = " + json.dumps(aliases, ensure_ascii=False, indent=2) + ";\n"
    output += """
const canonicalRosterName = (name, accountId) => {
  const specific = rosterNameAliases[accountId]?.[name];
  if (specific) return specific;
  const targets = [...new Set(Object.values(rosterNameAliases).map(names => names[name]).filter(Boolean))];
  return targets.length === 1 ? targets[0] : name;
};
for (const [accountId, picks] of Object.entries(recommendations))
  for (const pick of picks) pick.name = rosterNameAliases[accountId]?.[pick.name] || pick.name;
for (const [accountId, picks] of Object.entries(recommendationReserves))
  for (const pick of picks) pick.name = rosterNameAliases[accountId]?.[pick.name] || pick.name;
for (const [accountId, keys] of Object.entries(recommendationRosterSnapshot))
  recommendationRosterSnapshot[accountId] = keys.map(key => {
    const divider = key.lastIndexOf('|');
    return (rosterNameAliases[accountId]?.[key.slice(0, divider)] || key.slice(0, divider)) + key.slice(divider);
  });
for (const collection of [championGuides, questTiers, ascensionAvailability])
  for (const [name, value] of Object.entries(collection)) {
    const targets = [...new Set(Object.values(rosterNameAliases).map(names => names[name]).filter(Boolean))];
    if (targets.length === 1) collection[targets[0]] = value;
  }
"""
    (ROOT / "roster-name-aliases.js").write_text(output, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--write-aliases", action="store_true")
    args = parser.parse_args()
    db = sqlite3.connect(DATABASE, timeout=15)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    plan, catalog = load_plan(db)
    changes = sum(p["old"] != p["name"] for p in plan)
    pending = sum(p["portrait"] is None for p in plan)
    print(f"Plan: {len(plan)} heroes, {changes} renamed, {pending} images pending; {len(catalog)} source champions")
    if args.write_aliases and changes == 0:
        raise ValueError("Aliases already generated; keep the original historical mapping")
    if args.write_aliases:
        write_aliases(plan)
    if not args.apply:
        db.close()
        return
    backup_dir = ROOT / "local-data/backups"
    backup_dir.mkdir(exist_ok=True)
    backup_path = backup_dir / f"rosters-before-english-{datetime.now():%Y%m%d-%H%M%S}.sqlite3"
    with sqlite3.connect(backup_path) as backup:
        db.backup(backup)
    print(f"Backup: {backup_path}")
    try:
        with db:
            apply(db, plan, catalog)
    finally:
        db.close()
    print("Migration complete")


if __name__ == "__main__":
    main()

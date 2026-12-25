"""Inspect old roster names against the downloaded English catalog."""
import json
import sqlite3
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def norm(value):
    value = unicodedata.normalize("NFKD", value).casefold()
    return "".join(ch for ch in value if ch.isalnum() and not unicodedata.combining(ch))


catalog = json.loads((ROOT / "sidekick-catalog.json").read_text(encoding="utf-8"))["champions"]
by_name = {norm(row["name"]): row for row in catalog}
by_slug = {norm(Path(row["portrait"]).stem): row for row in catalog}
with sqlite3.connect(ROOT / "local-data/rosters.sqlite3") as db:
    owned = list(db.execute("SELECT c.name,c.class_id,c.portrait,count(r.name) FROM champions c JOIN roster r ON r.name=c.name GROUP BY c.name ORDER BY c.name"))
    rows = list(db.execute("SELECT account_id,name,stars,data FROM roster"))
report = []
for name, class_id, portrait, count in owned:
    stem = norm(Path(portrait or "").stem)
    name_match = by_name.get(norm(name))
    image_match = by_slug.get(stem)
    report.append({"old": name, "classId": class_id, "portrait": portrait, "owned": count,
                   "nameMatch": name_match["name"] if name_match else None,
                   "imageMatch": image_match["name"] if image_match else None})
(ROOT / "local-data" / "catalog-migration-audit.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
print("owned_names", len(owned), "records", len(rows))
print("name_matches", sum(bool(x["nameMatch"]) for x in report), "image_matches", sum(bool(x["imageMatch"]) for x in report))
print("unmatched:")
for row in report:
    if not row["nameMatch"] and not row["imageMatch"]:
        print(row["old"], "|", row["classId"], "|", Path(row["portrait"] or "").stem)
print("conflicting_matches:")
for row in report:
    if row["nameMatch"] and row["imageMatch"] and row["nameMatch"] != row["imageMatch"]:
        print(row["old"], "|", row["nameMatch"], "|", row["imageMatch"])
print("class_mismatch:")
for row in report:
    match = by_name.get(norm(row["nameMatch"])) if row["nameMatch"] else by_name.get(norm(row["imageMatch"])) if row["imageMatch"] else None
    if match and row["classId"] not in ("unknown", match["classId"]):
        print(row["old"], "|", row["classId"], "|", match["name"], match["classId"])
print("ambiguous_rows:")
ambiguous = {"Cristal", "Homem-Aranha", "Homem-Formiga", "Visão", "Ciclope", "Ciclope (Equipe Azul)", "Daredevil", "Daredevil (clássico)", "Massacre", "Feiticeira Escarlate"}
for account, name, stars, data in rows:
    if name in ambiguous:
        hero = json.loads(data)
        print(account, name, stars, "|", hero.get("portrait"), "|", hero.get("imageNote"))
manual = json.loads((ROOT / "tools" / "english-name-mapping.json").read_text(encoding="utf-8"))
special = {"Cristal", "Homem-Aranha", "Homem-Formiga", "Visão", "Ciclope", "Feiticeira Escarlate"}
resolved = []
unresolved = []
for account, name, stars, data in rows:
    hero = json.loads(data)
    image = hero.get("portrait") or next((x["portrait"] for x in report if x["old"] == name), None)
    slug = norm(Path(image or "").stem)
    target = manual.get(name) or (by_name.get(norm(name)) or by_slug.get(slug) or {}).get("name")
    if name == "Homem-Formiga" and account == "slimcrazy99" and stars == 6:
        target = "Ant-Man (Future)"
    if name == "Ciclope" and account == "slimcrazy" and stars == 6 and Path(image or "").stem == "cyclops_90s":
        target = "Cyclops (Blue Team)"
    if name in special and not (name == "Homem-Formiga" and account == "slimcrazy99") and not (name == "Ciclope" and account == "slimcrazy"):
        target = None
    if not target or norm(target) not in by_name:
        unresolved.append((account, name, stars, target))
    else:
        resolved.append((account, name, stars, target))
collisions = {}
for account, name, stars, target in resolved:
    collisions.setdefault((account, target, stars), []).append(name)
print("resolved", len(resolved), "unresolved", len(unresolved))
print("unresolved_records:")
for entry in unresolved:
    print(*entry, sep=" | ")
print("collisions:")
for key, originals in collisions.items():
    if len(originals) > 1:
        print(key, originals)

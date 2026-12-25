"""Exporta o SQLite, faz commit/push e acompanha o deployment do Pages."""
import argparse
import copy
import json
import os
import re
import sqlite3
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from server.database import ROOT, connect, snapshot

MISSING = object()
REPOSITORY = "FernandoRS99/MCOC-Rosters"
SITE = "https://fernandors99.github.io/MCOC-Rosters/"
DATA_FILES = {"rosters.js", "ranks.json"}
LOCAL_ONLY_FILES = {
    "README.md",
    "BANCO-LOCAL.md",
    "SlimRosters.spec",
    "assets/progression/cavalier.svg",
    "tools/catalog_migration_audit.py",
    "tools/roster_import/README.md",
    "tools/roster_import/iniciar.pyw",
    "tools/roster_import/parse_roster.py",
    "tools/roster_import/review.html",
}
VERSIONED_CODE_FILES = {"slim_rosters.py", "server/app.py", "server/database.py", "server/publish.py", "server/test_app.py", "server/test_publish.py", "sidekick-catalog.json", "tools/update_sidekick_catalog.py", "tools/migrate_english_roster.py", "tools/english-name-mapping.json", "RECOMMENDATIONS.md", "IMAGE-SOURCES.md", ".github/scripts/test_roster_filters.cjs", "tools/test_top_tier_catalog.cjs", "tools/test_top5_db_simulation.py"}


def is_publishable_frontend(path):
    path = Path(path)
    return path.as_posix() in {"index.html", "top-tier-catalog.json"} or (path.parent == Path(".") and path.suffix in {".js", ".css"}) or path.parts[0] == "assets"


def command(*args, capture=True):
    result = subprocess.run(args, cwd=ROOT, text=True, encoding="utf-8", errors="replace", stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=120, creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0)
    if result.returncode:
        raise RuntimeError(f"{' '.join(args[:3])}: {(result.stderr or result.stdout).strip()}")
    return result.stdout.strip()


def git_snapshot(ref):
    source = command("git", "show", f"{ref}:rosters.js")
    accounts = json.loads(re.sub(r"^\s*const accounts\s*=\s*", "", source).strip().removesuffix(";"))
    return {"accounts": accounts, "ranks": json.loads(command("git", "show", f"{ref}:ranks.json"))}


def merge_value(base, local, remote, path=""):
    if local == base:
        return remote
    if remote == base or local == remote:
        return local
    if isinstance(local, dict) and isinstance(remote, dict) and (isinstance(base, dict) or base is MISSING):
        original = {} if base is MISSING else base
        result = {}
        for key in dict.fromkeys([*remote, *local, *original]):
            if key == "updatedAt":
                values = [data[key] for data in (original, local, remote) if data.get(key)]
                if values:
                    result[key] = max(values)
                continue
            value = merge_value(original.get(key, MISSING), local.get(key, MISSING), remote.get(key, MISSING), f"{path}/{key}")
            if value is not MISSING:
                result[key] = value
        return result
    raise RuntimeError(f"Conflito em {path}: o mesmo campo mudou no banco e no GitHub. Nada foi sobrescrito. Confira os valores antes de publicar.")


def keyed(data):
    result = copy.deepcopy(data)
    accounts = {}
    for account in result["accounts"]:
        account.pop("status", None)  # Derived from roster counts in both modes.
        account["heroes"] = {f'{h["name"]}|{h["stars"]}': h for h in account["heroes"]}
        accounts[account["id"]] = account
    result["accounts"] = accounts
    return result


def merge_snapshots(base, local, remote):
    merged = merge_value(keyed(base), keyed(local), keyed(remote))
    accounts = []
    for account in merged["accounts"].values():
        account["heroes"] = list(account["heroes"].values())
        seven = sum(h["stars"] == 7 for h in account["heroes"])
        six = sum(h["stars"] == 6 for h in account["heroes"])
        account["status"] = f"{seven} registros 7★ e {six} registros 6★."
        accounts.append(account)
    merged["accounts"] = accounts
    return merged


def merge_live_changes(published_input, live, published):
    """Keep edits made during the upload while applying remote-only changes."""
    def combine(before, current, uploaded):
        if current is MISSING and uploaded is MISSING:
            return MISSING
        if current == before:
            return MISSING if uploaded is MISSING else copy.deepcopy(uploaded)
        if uploaded == before or current == uploaded:
            return MISSING if current is MISSING else copy.deepcopy(current)
        if isinstance(current, dict) and isinstance(uploaded, dict) and (isinstance(before, dict) or before is MISSING):
            original = {} if before is MISSING else before
            result = {}
            for key in dict.fromkeys([*uploaded, *current, *original]):
                value = combine(original.get(key, MISSING), current.get(key, MISSING), uploaded.get(key, MISSING))
                if value is not MISSING:
                    result[key] = value
            return result
        return MISSING if current is MISSING else copy.deepcopy(current)

    combined = combine(keyed(published_input), keyed(live), keyed(published))
    accounts = []
    for account in combined["accounts"].values():
        account["heroes"] = list(account["heroes"].values())
        accounts.append(account)
    combined["accounts"] = accounts
    return combined


def save_database_snapshot(db, data):
    """Merge result back into the local database; never discard local-only rows."""
    for account in data["accounts"]:
        metadata = {key: value for key, value in account.items() if key != "heroes"}
        db.execute("INSERT INTO accounts VALUES (?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data", (account["id"], json.dumps(metadata, ensure_ascii=False)))
        for hero in account["heroes"]:
            old = db.execute("SELECT class_id FROM roster WHERE account_id=? AND name=? AND stars=?", (account["id"], hero["name"], hero["stars"])).fetchone()
            catalog = db.execute("SELECT class_id FROM champions WHERE name=?", (hero["name"],)).fetchone()
            class_id = hero.get("classId") or (old["class_id"] if old else catalog["class_id"] if catalog else "unknown")
            db.execute("INSERT OR IGNORE INTO champions VALUES (?,?,?)", (hero["name"], class_id, hero.get("portrait")))
            db.execute("INSERT INTO roster VALUES (?,?,?,?,?) ON CONFLICT(account_id,name,stars) DO UPDATE SET class_id=excluded.class_id,data=excluded.data", (account["id"], hero["name"], hero["stars"], class_id, json.dumps(hero, ensure_ascii=False)))
    for key, value in data["ranks"]["records"].items():
        account, name, stars = key.split("|")
        db.execute("INSERT INTO ranks VALUES (?,?,?,?) ON CONFLICT(account_id,name,stars) DO UPDATE SET data=excluded.data", (account, name, int(stars), json.dumps(value, ensure_ascii=False)))


def wait_pages(sha, log):
    log("Push concluído. Aguardando o GitHub Pages…")
    deadline = time.monotonic() + 600
    while time.monotonic() < deadline:
        runs = json.loads(command("gh", "run", "list", "--repo", REPOSITORY, "--limit", "15", "--json", "headSha,name,status,conclusion,url"))
        matching = [run for run in runs if run["headSha"] == sha and run["name"] == "pages build and deployment"]
        if any(run["conclusion"] == "success" for run in matching):
            return next(run["url"] for run in matching if run["conclusion"] == "success")
        if matching and all(run["status"] == "completed" for run in matching) and any(run["conclusion"] == "failure" for run in matching):
            raise RuntimeError(f"O commit foi enviado, mas o Pages falhou. Veja: {matching[0]['url']}")
        time.sleep(5)
    raise RuntimeError("O commit foi enviado, mas o Pages ainda não confirmou a publicação em 10 minutos. Confira Actions no GitHub; repetir o comando não duplica os dados.")


def publish(db_path=None, dry_run=False, log=print, wait=True):
    db_path = Path(db_path or ROOT / "local-data" / "rosters.sqlite3")
    if not db_path.is_file():
        raise RuntimeError("Banco local não encontrado. Abra iniciar-local.cmd primeiro.")
    if command("git", "branch", "--show-current") != "main":
        raise RuntimeError("A publicação requer a branch main.")
    remote_url = command("git", "remote", "get-url", "origin").rstrip("/").removesuffix(".git").lower()
    if not remote_url.endswith("github.com/fernandors99/mcoc-rosters") and not remote_url.endswith("github.com:fernandors99/mcoc-rosters"):
        raise RuntimeError("O origin não corresponde ao repositório MCOC-Rosters.")
    staged = command("git", "diff", "--cached", "--name-only", "HEAD").splitlines()
    if staged:
        raise RuntimeError("Há arquivos preparados no Git. Desfaça a preparação ou faça um commit antes de publicar.")
    dirty = [path for path in command("git", "diff", "--name-only").splitlines() if path]
    # New site files must travel with the same commit; unrelated private files stay local.
    untracked = command("git", "ls-files", "--others", "--exclude-standard").splitlines()
    dirty.extend(path for path in untracked if (is_publishable_frontend(path) and path not in LOCAL_ONLY_FILES) or path in VERSIONED_CODE_FILES)
    blocked = [path for path in dirty if path in DATA_FILES or (not is_publishable_frontend(path) and path not in LOCAL_ONLY_FILES and path not in VERSIONED_CODE_FILES)]
    if blocked:
        raise RuntimeError(f"Há alterações fora dos arquivos do site, que precisam ser revisadas antes de publicar: {', '.join(blocked)}. Arquivos particulares nunca são incluídos automaticamente.")
    frontend_changes = sorted(path for path in dirty if is_publishable_frontend(path))
    versioned_code_changes = sorted(path for path in dirty if path in VERSIONED_CODE_FILES)
    frontend_before = {path: (ROOT / path).read_bytes() for path in frontend_changes}
    # Keep a durable common ancestor even if a push fails and is retried.
    with connect(db_path) as db:
        baseline = db.execute("SELECT value FROM metadata WHERE key='publish_base'").fetchone()
        base = json.loads(baseline["value"]) if baseline else git_snapshot("HEAD")
        if not baseline and not dry_run:
            db.execute("INSERT INTO metadata VALUES ('publish_base',?)", (json.dumps(base, ensure_ascii=False),))
        local = snapshot(db)
    log("Conferindo alterações no GitHub…")
    command("git", "fetch", "origin", "main")
    remote = git_snapshot("origin/main")
    merged = merge_snapshots(base, local, remote)
    count = sum(len(account["heroes"]) for account in merged["accounts"])
    log(f"Conferência concluída: {len(merged['accounts'])} contas, {count} registros. Sem conflito de dados.")
    if dry_run:
        log("Simulação concluída. Nenhum arquivo exportado, commit ou push executado.")
        return {"dryRun": True, "heroes": count}
    command("gh", "auth", "status")
    command("git", "merge", "--ff-only", "origin/main")
    backup_dir = db_path.parent / "backups"
    backup_dir.mkdir(exist_ok=True)
    backup_path = backup_dir / f"antes-publicar-{datetime.now().strftime('%Y%m%d-%H%M%S-%f')}.sqlite3"
    with sqlite3.connect(db_path) as source, sqlite3.connect(backup_path) as destination:
        source.backup(destination)
    committed = False
    try:
        source = "const accounts = " + json.dumps(merged["accounts"], ensure_ascii=False, indent=2, allow_nan=False) + ";\n"
        ranks = json.dumps(merged["ranks"], ensure_ascii=False, indent=2, allow_nan=False) + "\n"
        (ROOT / "rosters.js").write_text(source, encoding="utf-8")
        (ROOT / "ranks.json").write_text(ranks, encoding="utf-8")
        changes = command("git", "diff", "--name-only", "--", "rosters.js", "ranks.json")
        changed_frontend = sorted(set(frontend_changes) | set(command("git", "diff", "--name-only", "HEAD").splitlines()))
        if changes or frontend_changes or versioned_code_changes:
            index = ROOT / "index.html"
            stamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
            index.write_text(re.sub(r"\?v=[A-Za-z0-9-]+", "?v=" + stamp, index.read_text(encoding="utf-8")), encoding="utf-8")
            publish_files = sorted(set(DATA_FILES) | {path for path in changed_frontend if is_publishable_frontend(path)} | set(versioned_code_changes) | {"index.html"})
            command("git", "add", "--", *publish_files)
            command("git", "commit", "-m", f"Atualiza elencos pelo banco local: {count} registros")
            committed = True
            log("Dados e arquivos locais do site preparados em commit.")
        else:
            log("Dados já exportados; nenhum commit duplicado.")
    except Exception:
        if not committed:
            restore_files = sorted(set(DATA_FILES) | {"index.html"})
            command("git", "restore", "--source=HEAD", "--staged", "--worktree", "--", *restore_files)
            if versioned_code_changes:
                command("git", "restore", "--source=HEAD", "--staged", "--", *versioned_code_changes)
            for path, contents in frontend_before.items():
                (ROOT / path).write_bytes(contents)
        raise
    sha = command("git", "rev-parse", "HEAD")
    command("git", "push", "origin", "main")
    with connect(db_path) as db:
        db.execute("BEGIN IMMEDIATE")
        updated = merge_live_changes(local, snapshot(db), merged)
        save_database_snapshot(db, updated)
        db.execute("INSERT INTO metadata VALUES ('publish_base',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (json.dumps(merged, ensure_ascii=False),))
    deployment = wait_pages(sha, log) if wait else None
    log(f"Publicação concluída: {SITE}")
    return {"sha": sha, "site": SITE, "deployment": deployment, "heroes": count}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--simular", action="store_true", help="Confere o banco e o GitHub sem exportar, fazer commit ou push.")
    args = parser.parse_args()
    try:
        publish(dry_run=args.simular)
    except (RuntimeError, OSError, sqlite3.Error, subprocess.TimeoutExpired) as error:
        print(f"Publicação interrompida: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

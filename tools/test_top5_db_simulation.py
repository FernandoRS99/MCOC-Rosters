"""Simula um cadastro no SQLite em memória, sem escrever no banco real."""
import json
import sqlite3
from pathlib import Path

from server.database import snapshot

path = Path('local-data/rosters.sqlite3').resolve()
source = sqlite3.connect('file:' + path.as_posix() + '?mode=ro', uri=True)
memory = sqlite3.connect(':memory:')
source.backup(memory)
source.close()
memory.row_factory = sqlite3.Row
before = next(a for a in snapshot(memory)['accounts'] if a['id'] == 'slimcrazy99')
name = 'Knull'
assert not any(h['name'] == name and h['stars'] == 7 for h in before['heroes'])
hero = {'name': name, 'stars': 7, 'classId': 'cosmic', 'power': None, 'verification': 'local'}
memory.execute('INSERT INTO roster VALUES (?,?,?,?,?)', ('slimcrazy99', name, 7, 'cosmic', json.dumps(hero)))
after = next(a for a in snapshot(memory)['accounts'] if a['id'] == 'slimcrazy99')
print(json.dumps({'before': before, 'after': after}, ensure_ascii=True))
memory.close()

"""Register owner-confirmed champions without overwriting existing roster or ranks."""
import base64
import copy
import datetime
import json
import os
import re
import time
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path


def identity(name):
    return ''.join(c for c in unicodedata.normalize('NFKD', name).casefold() if c.isalnum())


def register(payload, accounts):
    if not isinstance(payload, dict) or not {'accountId', 'heroes'} <= set(payload) or set(payload) - {'accountId', 'heroes', 'powerCorrections'}:
        raise ValueError('Campos de cadastro inválidos.')
    result = copy.deepcopy(accounts)
    account = next((a for a in result if a['id'] == payload['accountId']), None)
    if account is None:
        raise ValueError('Conta inválida.')
    heroes = payload['heroes']
    if not isinstance(heroes, list) or not 1 <= len(heroes) <= 30:
        raise ValueError('Informe de 1 a 30 campeões.')
    seen = set()
    added = 0
    for hero in heroes:
        if not isinstance(hero, dict) or set(hero) - {'name', 'stars', 'power'} or not {'name', 'stars'} <= set(hero):
            raise ValueError('Campos do campeão inválidos.')
        name, stars, power = hero['name'], hero['stars'], hero.get('power')
        if not isinstance(name, str) or name != name.strip() or not 2 <= len(name) <= 80 or any(unicodedata.category(c).startswith('C') for c in name) or any(c in name for c in '<>|') or not identity(name):
            raise ValueError('Nome do campeão inválido.')
        if type(stars) is not int or stars not in (6, 7):
            raise ValueError('Selecione 6 ou 7 estrelas.')
        if power is not None and (type(power) is not int or not 1 <= power <= 9999999):
            raise ValueError('PI inválido.')
        key = identity(name), stars
        if key in seen:
            raise ValueError('Campeão repetido no cadastro.')
        seen.add(key)
        # Replays are harmless, including when the existing hero has since evolved.
        if any(identity(h['name']) == key[0] and h['stars'] == stars for h in account['heroes']):
            continue
        account['heroes'].append({'name': name, 'stars': stars, 'power': power,
                                  'verification': 'owner',
                                  'registeredAt': datetime.datetime.now(datetime.timezone.utc).isoformat()})
        added += 1
    corrections = payload.get('powerCorrections', [])
    if not isinstance(corrections, list) or len(corrections) > 30:
        raise ValueError('Correções de PI inválidas.')
    correction_keys = set()
    for correction in corrections:
        if not isinstance(correction, dict) or not {'name', 'stars', 'power'} <= set(correction) or set(correction) - {'name', 'stars', 'power', 'portrait'}:
            raise ValueError('Campos da correção inválidos.')
        name, stars, power = correction['name'], correction['stars'], correction['power']
        if not isinstance(name, str) or type(stars) is not int or stars not in (6, 7) or type(power) is not int or not 1 <= power <= 9999999:
            raise ValueError('Correção de PI inválida.')
        key = name, stars
        if key in correction_keys:
            raise ValueError('Correção repetida.')
        correction_keys.add(key)
        # Only a pre-existing record can be corrected; do not treat a typo as a new hero.
        original = next((h for a in accounts if a['id'] == payload['accountId'] for h in a['heroes'] if h['name'] == name and h['stars'] == stars), None)
        if original is None:
            raise ValueError('Campeão da correção não existe nesta conta.')
        portrait = correction.get('portrait')
        if portrait is not None and (not isinstance(portrait, str) or not re.fullmatch(r'assets/portraits/[a-zA-Z0-9_]+\.png', portrait) or not (Path(__file__).resolve().parents[2]/portrait).is_file()):
            raise ValueError('Retrato da variante não existe no site.')
        target = next(h for h in account['heroes'] if h['name'] == name and h['stars'] == stars)
        if target.get('power') != power or (portrait is not None and target.get('portrait') != portrait):
            target['power'] = power
            target['verification'] = 'owner'
            if portrait is not None:
                target['portrait'] = portrait
            added += 1
    if added:
        seven = sum(h['stars'] == 7 for h in account['heroes'])
        six = sum(h['stars'] == 6 for h in account['heroes'])
        account['status'] = f'{seven} registros 7★ e {six} registros 6★. Inclui cadastros confirmados no GitHub.'
    return result, added


def main():
    repo = os.environ['GITHUB_REPOSITORY']
    owner = repo.split('/')[0]
    event = json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text(encoding='utf-8'))
    issue = event.get('issue')
    if os.environ['GITHUB_ACTOR'] != owner or not issue or issue['user']['login'] != owner or not issue['title'].startswith('[Cadastro MCOC]'):
        raise PermissionError('Somente uma issue confirmada pelo proprietário pode cadastrar campeões.')
    match = re.search(r'```json\s*(\{.*?\})\s*```', issue.get('body') or '', re.S)
    if not match:
        raise ValueError('JSON do cadastro não encontrado.')
    payload = json.loads(match.group(1))

    def api(path, method='GET', body=None):
        request = urllib.request.Request(f'https://api.github.com/repos/{repo}/{path}', method=method,
            data=None if body is None else json.dumps(body).encode(),
            headers={'Authorization': f"Bearer {os.environ['GH_TOKEN']}", 'Accept': 'application/vnd.github+json',
                     'Content-Type': 'application/json', 'User-Agent': 'mcoc-champion-registration'})
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)

    for attempt in range(5):
        saved = api('contents/rosters.js?ref=main')
        source = base64.b64decode(saved['content']).decode('utf-8')
        accounts = json.JSONDecoder().raw_decode(source.split('=', 1)[1].lstrip())[0]
        updated, added = register(payload, accounts)
        if not added:
            break
        content = 'const accounts = ' + json.dumps(updated, ensure_ascii=False, indent=2) + ';\n'
        try:
            api('contents/rosters.js', 'PUT', {'message': f"Cadastra {added} campeão(ões): {payload['accountId']}",
                'content': base64.b64encode(content.encode()).decode(), 'sha': saved['sha'], 'branch': 'main'})
            break
        except urllib.error.HTTPError as exc:
            if exc.code != 409 or attempt == 4:
                raise
            time.sleep(1 + attempt)
    # Check the destination before reporting success, including after an idempotent replay.
    verified = api('contents/rosters.js?ref=main')
    destination = json.JSONDecoder().raw_decode(base64.b64decode(verified['content']).decode('utf-8').split('=', 1)[1].lstrip())[0]
    _, missing = register(payload, destination)
    if missing:
        raise RuntimeError('Não foi possível confirmar o cadastro no destino.')
    api('pages/builds', 'POST', {})
    api(f"issues/{issue['number']}/comments", 'POST', {'body': 'Cadastro conferido em `rosters.js`. Volte ao site e clique em **Recarregar dados**. Rank, nível, despertar e ascensão podem ser informados pelo botão de edição do campeão.'})
    api(f"issues/{issue['number']}", 'PATCH', {'state': 'closed'})
    print('Cadastro permanente confirmado no destino.')


if __name__ == '__main__':
    main()

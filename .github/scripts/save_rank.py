"""Accept owner-authored rank forms, commit structured data, then request Pages rebuild."""
import base64
import datetime
import json
import os
import re
import time
import urllib.error
import urllib.request
from pathlib import Path


def validate(payload, accounts):
    required = {'accountId', 'name', 'stars', 'rank', 'awakened'}
    if not isinstance(payload, dict) or not required <= set(payload) or set(payload) - required - {'ascended', 'power', 'level', 'ascensionLevel', 'ascensionEligible', 'portraitVariant'}:
        raise ValueError('Campos inválidos no formulário.')
    account = next((a for a in accounts if a['id'] == payload['accountId']), None)
    if not account or not any(h['name'] == payload['name'] and h['stars'] == payload['stars'] for h in account['heroes']):
        raise ValueError('Campeão ou conta não corresponde ao roster.')
    rank = payload['rank']
    rank_cap = {6:5, 7:6}.get(payload['stars'], 10)
    if rank is not None and (type(rank) is not int or not 1 <= rank <= rank_cap):
        raise ValueError('Rank deve ser um inteiro positivo ou null para apagar.')
    if payload['awakened'] not in ('unknown', 'yes', 'no'):
        raise ValueError('Despertar inválido.')
    if payload.get('ascended', 'unknown') not in ('unknown', 'yes', 'no'):
        raise ValueError('Ascensão inválida.')
    if payload['stars'] != 6 and payload.get('ascended', 'unknown') != 'unknown':
        raise ValueError('Este formulário registra ascensão somente para 6 estrelas.')
    power = payload.get('power')
    if power is not None and (type(power) is not int or not 1 <= power <= 9999999):
        raise ValueError('PI deve ser um inteiro positivo.')
    caps = {6:[25,35,45,55,65], 7:[25,35,45,55,65,75]}.get(payload['stars'], [75])
    level = payload.get('level')
    level_cap = caps[rank-1] if rank is not None and rank <= len(caps) else max(caps)
    if level is not None and (type(level) is not int or not 1 <= level <= level_cap):
        raise ValueError('Nível atual ultrapassa o limite deste rank.')
    ascension_level = payload.get('ascensionLevel')
    if 'ascensionEligible' in payload and (payload['stars'] != 7 or payload['ascensionEligible'] not in ('yes', 'no', 'unknown')):
        raise ValueError('Capacidade de ascender inválida; pertence somente aos 7 estrelas.')
    if payload.get('ascensionEligible') in ('no', 'unknown') and ascension_level is not None:
        raise ValueError('Informe a capacidade de ascender antes do nível de Ascensão+.')
    if ascension_level is not None and (payload['stars'] != 7 or type(ascension_level) is not int or not 0 <= ascension_level <= 6):
        raise ValueError('Ascensão+ deve ser A0–A6 e pertence aos 7 estrelas; liberação depende do campeão.')
    if payload.get('portraitVariant', 'unknown') not in ('unknown', 'standard', 'firstAppearance'):
        raise ValueError('Tipo de retrato inválido.')
    return f"{payload['accountId']}|{payload['name']}|{payload['stars']}"


def merge_record(payload, existing):
    record = {'rank': payload['rank'], 'awakened': payload['awakened']}
    # Preserve optional fields from old forms; eligibility and current ascension are separate.
    for field in ('ascended', 'power', 'level', 'ascensionLevel', 'ascensionEligible', 'portraitVariant'):
        if field in payload:
            record[field] = payload[field]
        elif field in existing:
            record[field] = existing[field]
    if 'level' not in payload and existing.get('rank') != payload['rank'] and 'level' in existing:
        record['level'] = None
    if record.get('ascensionEligible') in ('no', 'unknown'):
        if payload.get('ascensionLevel') is not None:
            raise ValueError('Formulário antigo conflita com a capacidade de ascender salva. Reabra a edição no site.')
        record['ascensionLevel'] = None
    return record


def main():
    event = json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text(encoding='utf-8'))
    repo = os.environ['GITHUB_REPOSITORY']
    owner = repo.split('/')[0]
    if os.environ['GITHUB_ACTOR'] != owner:
        raise PermissionError('Somente o proprietário pode salvar ranks.')
    issue = event.get('issue')
    if issue:
        if issue['user']['login'] != owner:
            raise PermissionError('Autor da solicitação inválido.')
        match = re.search(r'```json\s*(\{.*?\})\s*```', issue.get('body') or '', re.S)
        if not match:
            raise ValueError('JSON do formulário não encontrado.')
        payload = json.loads(match.group(1))
    else:
        payload = json.loads(event['inputs']['payload'])

    def api(path, method='GET', body=None):
        request = urllib.request.Request(
            f'https://api.github.com/repos/{repo}/{path}', method=method,
            data=None if body is None else json.dumps(body).encode(),
            headers={'Authorization': f"Bearer {os.environ['GH_TOKEN']}",
                     'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json',
                     'User-Agent': 'mcoc-rank-editor'})
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)

    # Read the owning roster from the latest main, not a possibly stale workflow checkout.
    roster = api('contents/rosters.js?ref=main')
    roster_text = base64.b64decode(roster['content']).decode('utf-8')
    accounts = json.JSONDecoder().raw_decode(roster_text.split('=', 1)[1].lstrip())[0]
    key = validate(payload, accounts)
    for attempt in range(5):
        saved = api('contents/ranks.json?ref=main')
        data = json.loads(base64.b64decode(saved['content']))
        existing = data['records'].get(key, {})
        record = merge_record(payload, existing)
        if all(existing.get(k) == v for k, v in record.items()):
            print('Dados já gravados; reexecução idempotente.')
            break
        record['updatedAt'] = datetime.datetime.now(datetime.timezone.utc).isoformat()
        data['records'][key] = record
        content = json.dumps(data, ensure_ascii=False, indent=2) + '\n'
        try:
            api('contents/ranks.json', 'PUT', {
                'message': f"Atualiza rank: {payload['accountId']} / {payload['name']} {payload['stars']} estrelas",
                'content': base64.b64encode(content.encode()).decode(), 'sha': saved['sha'], 'branch': 'main'})
            break
        except urllib.error.HTTPError as exc:
            if exc.code != 409 or attempt == 4:
                raise
            time.sleep(1 + attempt)
    # GITHUB_TOKEN commits do not trigger Pages automatically; request the build explicitly.
    api('pages/builds', 'POST', {})
    if issue:
        api(f"issues/{issue['number']}/comments", 'POST', {
            'body': 'Dados de evolução gravados permanentemente em `ranks.json` (rank, despertar e ascensão quando informada). Volte ao site e clique em **Recarregar ranks**. A atualização da página também foi solicitada.'})
        api(f"issues/{issue['number']}", 'PATCH', {'state': 'closed'})
    print('Dados permanentes conferidos e publicação solicitada.')


if __name__ == '__main__':
    main()

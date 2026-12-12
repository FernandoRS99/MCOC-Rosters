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
    if not isinstance(payload, dict) or set(payload) != {'accountId', 'name', 'stars', 'rank', 'awakened'}:
        raise ValueError('Campos inválidos no formulário.')
    account = next((a for a in accounts if a['id'] == payload['accountId']), None)
    if not account or not any(h['name'] == payload['name'] and h['stars'] == payload['stars'] for h in account['heroes']):
        raise ValueError('Campeão ou conta não corresponde ao roster.')
    rank = payload['rank']
    if rank is not None and (type(rank) is not int or not 1 <= rank <= 10):
        raise ValueError('Rank deve ser um inteiro positivo ou null para apagar.')
    if payload['awakened'] not in ('unknown', 'yes', 'no'):
        raise ValueError('Despertar inválido.')
    return f"{payload['accountId']}|{payload['name']}|{payload['stars']}"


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
    record = {'rank': payload['rank'], 'awakened': payload['awakened']}
    for attempt in range(5):
        saved = api('contents/ranks.json?ref=main')
        data = json.loads(base64.b64decode(saved['content']))
        existing = data['records'].get(key, {})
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
            'body': 'Rank gravado permanentemente em `ranks.json`. Volte ao site e clique em **Recarregar ranks**. A atualização da página também foi solicitada.'})
        api(f"issues/{issue['number']}", 'PATCH', {'state': 'closed'})
    print('Dados permanentes conferidos e publicação solicitada.')


if __name__ == '__main__':
    main()

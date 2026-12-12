"""Exercise the form path without creating issues, commits, or network requests."""
import base64
import io
import json
import os
import unittest
from pathlib import Path
from unittest.mock import patch
import save_rank

ROOT = Path(__file__).resolve().parents[2]


class RankFormTest(unittest.TestCase):
    def exercise(self, existing=None, actor='FernandoRS99', author='FernandoRS99'):
        payload = {'accountId': 'slimcrazy99', 'name': 'Jean Grey', 'stars': 7, 'rank': 3, 'awakened': 'yes'}
        event = {'issue': {'number': 123, 'user': {'login': author}, 'body': '```json\n' + json.dumps(payload) + '\n```'}}
        calls = []

        def request(req, timeout):
            path = req.full_url.split('/MCOC-Rosters/')[1]
            body = json.loads(req.data) if req.data else None
            calls.append((req.method, path, body))
            if path.startswith('contents/rosters.js'):
                result = {'content': base64.b64encode((ROOT/'rosters.js').read_bytes()).decode()}
            elif req.method == 'GET' and path.startswith('contents/ranks.json'):
                result = {'sha': 'current-sha', 'content': base64.b64encode(json.dumps({'version':1, 'records':existing or {}}).encode()).decode()}
            else:
                result = {}
            return io.BytesIO(json.dumps(result).encode())

        original_read = Path.read_text

        def read_text(path, *args, **kwargs):
            if str(path) == 'mock-event.json':
                return json.dumps(event)
            return original_read(path, *args, **kwargs)

        with patch.dict(os.environ, {'GITHUB_EVENT_PATH':'mock-event.json', 'GITHUB_REPOSITORY':'FernandoRS99/MCOC-Rosters', 'GITHUB_ACTOR':actor, 'GH_TOKEN':'fake-test-only'}), patch('urllib.request.urlopen', request), patch.object(Path, 'read_text', read_text):
            save_rank.main()
        return calls

    def test_issue_form_commits_rank_and_confirms(self):
        calls = self.exercise()
        write = next(body for method,path,body in calls if method == 'PUT')
        saved = json.loads(base64.b64decode(write['content']))
        self.assertEqual(saved['records']['slimcrazy99|Jean Grey|7']['rank'], 3)
        self.assertEqual(write['sha'], 'current-sha')
        self.assertIn(('POST', 'pages/builds', {}), calls)
        self.assertEqual(calls[-1], ('PATCH', 'issues/123', {'state':'closed'}))

    def test_repeated_form_does_not_commit_again(self):
        calls = self.exercise({'slimcrazy99|Jean Grey|7':{'rank':3, 'awakened':'yes'}})
        self.assertFalse(any(method == 'PUT' for method,_,_ in calls))

    def test_another_actor_is_rejected(self):
        with self.assertRaises(PermissionError):
            self.exercise(actor='someone-else')

    def test_another_issue_author_is_rejected(self):
        with self.assertRaises(PermissionError):
            self.exercise(author='someone-else')


if __name__ == '__main__':
    unittest.main()

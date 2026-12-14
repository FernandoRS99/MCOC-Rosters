"""Exercise the form path without creating issues, commits, or network requests."""
import base64
import io
import json
import os
import unittest
from pathlib import Path
from unittest.mock import patch
import save_rank
from save_rank import merge_record, validate

ROOT = Path(__file__).resolve().parents[2]


class RankFormTest(unittest.TestCase):
    def exercise(self, existing=None, actor='FernandoRS99', author='FernandoRS99', payload=None):
        payload = payload or {'accountId': 'slimcrazy99', 'name': 'Jean Grey', 'stars': 7, 'rank': 3, 'awakened': 'yes'}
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

    def test_ascension_saved_separately_from_awakening(self):
        payload = {'accountId':'kakashi-slim', 'name':'Hulkling', 'stars':6, 'rank':5, 'awakened':'no', 'ascended':'yes'}
        calls = self.exercise(payload=payload)
        body = next(body for method,_,body in calls if method == 'PUT')
        record = json.loads(base64.b64decode(body['content']))['records']['kakashi-slim|Hulkling|6']
        self.assertEqual(record['awakened'], 'no')
        self.assertEqual(record['ascended'], 'yes')

    def test_old_form_preserves_existing_ascension(self):
        payload = {'accountId':'kakashi-slim', 'name':'Hulkling', 'stars':6, 'rank':5, 'awakened':'yes'}
        existing = {'kakashi-slim|Hulkling|6':{'rank':4, 'awakened':'no', 'ascended':'yes'}}
        calls = self.exercise(existing=existing, payload=payload)
        body = next(body for method,_,body in calls if method == 'PUT')
        record = json.loads(base64.b64decode(body['content']))['records']['kakashi-slim|Hulkling|6']
        self.assertEqual(record['ascended'], 'yes')

    def test_invalid_ascension_rejected(self):
        with self.assertRaises(ValueError):
            self.exercise(payload={'accountId':'kakashi-slim', 'name':'Hulkling', 'stars':6, 'rank':5, 'awakened':'yes', 'ascended':True})

    def test_power_and_ascension_saved_in_same_form(self):
        calls = self.exercise(payload={'accountId':'kakashi-slim', 'name':'Hulkling', 'stars':6, 'rank':5, 'awakened':'yes', 'ascended':'no', 'power':40700})
        body = next(body for method,_,body in calls if method == 'PUT')
        record = json.loads(base64.b64decode(body['content']))['records']['kakashi-slim|Hulkling|6']
        self.assertEqual(record['power'], 40700)
        self.assertEqual(record['ascended'], 'no')

    def test_legacy_form_preserves_power(self):
        existing = {'slimcrazy99|Jean Grey|7':{'rank':2, 'awakened':'yes', 'power':25000}}
        calls = self.exercise(existing=existing)
        body = next(body for method,_,body in calls if method == 'PUT')
        record = json.loads(base64.b64decode(body['content']))['records']['slimcrazy99|Jean Grey|7']
        self.assertEqual(record['power'], 25000)

    def test_invalid_power_rejected(self):
        with self.assertRaises(ValueError):
            self.exercise(payload={'accountId':'kakashi-slim', 'name':'Hulkling', 'stars':6, 'rank':5, 'awakened':'yes', 'power':-1})

    def test_seven_star_ascension_level_and_portrait_saved(self):
        payload = {'accountId':'kakashi-slim', 'name':'Peni Parker', 'stars':7, 'rank':3, 'level':45, 'awakened':'no', 'ascensionLevel':2, 'portraitVariant':'firstAppearance'}
        calls = self.exercise(payload=payload)
        body = next(body for method,_,body in calls if method == 'PUT')
        record = json.loads(base64.b64decode(body['content']))['records']['kakashi-slim|Peni Parker|7']
        self.assertEqual((record['ascensionLevel'], record['portraitVariant'], record['level']), (2,'firstAppearance',45))

    def test_level_above_rank_limit_rejected(self):
        with self.assertRaises(ValueError):
            self.exercise(payload={'accountId':'kakashi-slim', 'name':'Peni Parker', 'stars':7, 'rank':3, 'level':46, 'awakened':'yes'})

    def test_ascension_level_wrong_rarity_rejected(self):
        with self.assertRaises(ValueError):
            self.exercise(payload={'accountId':'kakashi-slim', 'name':'Hulkling', 'stars':6, 'rank':5, 'awakened':'yes', 'ascensionLevel':1})

    def test_legacy_rank_change_clears_old_level(self):
        existing = {'slimcrazy99|Jean Grey|7':{'rank':2, 'level':35, 'awakened':'yes', 'ascensionLevel':1, 'portraitVariant':'standard'}}
        calls = self.exercise(existing=existing)
        body = next(body for method,_,body in calls if method == 'PUT')
        record = json.loads(base64.b64decode(body['content']))['records']['slimcrazy99|Jean Grey|7']
        self.assertIsNone(record['level'])
        self.assertEqual(record['ascensionLevel'],1)


class AscensionEligibilityTests(unittest.TestCase):
    def setUp(self):
        self.accounts = [{'id': 'test', 'heroes': [{'name': 'Hero', 'stars': 7}, {'name': 'Hero', 'stars': 6}]}]
        self.payload = dict(accountId='test', name='Hero', stars=7, rank=2, awakened='no')

    def test_eligible_a0_and_a1_are_distinct_valid_states(self):
        for level in (0, 1, 6, None):
            with self.subTest(level=level):
                self.assertEqual(validate(dict(self.payload, ascensionEligible='yes', ascensionLevel=level), self.accounts), 'test|Hero|7')

    def test_normal_clears_old_ascension_and_preserves_other_fields(self):
        payload = dict(self.payload, ascensionEligible='no', ascensionLevel=None)
        validate(payload, self.accounts)
        record = merge_record(payload, dict(rank=2, power=25000, level=35, ascensionLevel=1, portraitVariant='firstAppearance'))
        self.assertIsNone(record['ascensionLevel'])
        self.assertEqual(record['ascensionEligible'], 'no')
        self.assertEqual(record['power'], 25000)
        self.assertEqual(record['level'], 35)
        self.assertEqual(record['portraitVariant'], 'firstAppearance')
        self.assertEqual(merge_record(payload, record), record)

    def test_invalid_eligibility_combinations_are_rejected(self):
        for extra in (dict(ascensionEligible=True), dict(ascensionEligible='bad'),
                      dict(ascensionEligible='no', ascensionLevel=0),
                      dict(ascensionEligible='unknown', ascensionLevel=1),
                      dict(stars=6, ascensionEligible='yes')):
            with self.subTest(extra=extra), self.assertRaises(ValueError):
                validate(dict(self.payload, **extra), self.accounts)

    def test_legacy_form_preserves_eligibility(self):
        existing = dict(rank=2, ascensionEligible='yes', ascensionLevel=1)
        self.assertEqual(merge_record(self.payload, existing)['ascensionLevel'], 1)
        self.assertEqual(merge_record(self.payload, existing)['ascensionEligible'], 'yes')
        self.assertIsNone(merge_record(self.payload, dict(rank=2, ascensionEligible='no', ascensionLevel=None))['ascensionLevel'])

    def test_old_form_cannot_restore_level_after_manual_normal_classification(self):
        with self.assertRaises(ValueError):
            merge_record(dict(self.payload, ascensionLevel=0), dict(rank=2, ascensionEligible='no'))

    def test_legacy_a0_does_not_create_eligibility(self):
        record = merge_record(self.payload, dict(rank=2, ascensionLevel=0))
        self.assertNotIn('ascensionEligible', record)

    def test_rank_change_still_invalidates_old_level(self):
        self.assertIsNone(merge_record(dict(self.payload, rank=3), dict(rank=2, level=35))['level'])


if __name__ == '__main__':
    unittest.main()

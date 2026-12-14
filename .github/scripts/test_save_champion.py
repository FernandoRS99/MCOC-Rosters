"""Registration checks use fake HTTP only; never create public issues or commits."""
import base64
import copy
import io
import json
import os
import unittest
from pathlib import Path
from unittest.mock import patch
import urllib.error
import save_champion

ROOT = Path(__file__).resolve().parents[2]
ACCOUNTS = json.JSONDecoder().raw_decode((ROOT/'rosters.js').read_text(encoding='utf-8').split('=', 1)[1].lstrip())[0]
PAYLOAD = {'accountId':'slimcrazy99', 'heroes':[{'name':'Hulk Imortal','stars':7,'power':18658}],
           'powerCorrections':[{'name':'Hulk','stars':7,'power':14920}]}


class RegistrationTest(unittest.TestCase):
    def test_account_rarity_variants_and_correction(self):
        original = copy.deepcopy(ACCOUNTS)
        result, changed = save_champion.register(PAYLOAD, ACCOUNTS)
        self.assertEqual(ACCOUNTS, original)
        self.assertEqual(changed, 2)
        account = next(a for a in result if a['id']=='slimcrazy99')
        self.assertEqual(next(h for h in account['heroes'] if h['name']=='Hulk Imortal')['power'],18658)
        self.assertEqual(next(h for h in account['heroes'] if h['name']=='Hulk' and h['stars']==7)['power'],14920)
        self.assertEqual([a for a in result if a['id']!='slimcrazy99'],[a for a in ACCOUNTS if a['id']!='slimcrazy99'])
        replay, changed = save_champion.register(PAYLOAD, result)
        self.assertEqual(changed, 0)
        self.assertEqual(replay, result)

    def test_same_hero_different_rarity_and_unknown_power(self):
        result, changed = save_champion.register({'accountId':'slimcrazy99','heroes':[{'name':'Korg','stars':7}]}, ACCOUNTS)
        account = next(a for a in result if a['id']=='slimcrazy99')
        self.assertEqual(changed,1)
        self.assertEqual(len([h for h in account['heroes'] if h['name']=='Korg']),2)
        self.assertIsNone(account['heroes'][-1]['power'])
        self.assertNotIn('observedRank',account['heroes'][-1])

    def test_all_observations_in_batches_match_game_counts(self):
        source=(ROOT/'champion-register.js').read_text(encoding='utf-8').split('const observedAdditions = ',1)[1]
        observations=json.JSONDecoder().raw_decode(source)[0]
        current=copy.deepcopy(ACCOUNTS)
        for stars in (7,6):
            heroes=[h for h in observations['heroes'] if h['stars']==stars]
            self.assertEqual(len(heroes),8 if stars==7 else 93)
            for offset in range(0,len(heroes),30):
                payload={'accountId':observations['accountId'],'heroes':heroes[offset:offset+30],
                         'powerCorrections':[h for h in observations['powerCorrections'] if h['stars']==stars]}
                current,_=save_champion.register(payload,current)
                replay,changed=save_champion.register(payload,current)
                self.assertEqual(changed,0)
                self.assertEqual(replay,current)
        account=next(a for a in current if a['id']=='slimcrazy99')
        self.assertEqual(sum(h['stars']==7 for h in account['heroes']),51)
        self.assertEqual(sum(h['stars']==6 for h in account['heroes']),207)
        self.assertEqual(len({(save_champion.identity(h['name']),h['stars']) for h in account['heroes']}),258)
        antman=next(h for h in account['heroes'] if h['name']=='Homem-Formiga' and h['stars']==6)
        self.assertEqual(antman['portrait'],'assets/portraits/antman_future.png')

    def test_replay_does_not_overwrite_evolved_hero(self):
        result, _ = save_champion.register(PAYLOAD,ACCOUNTS)
        account=next(a for a in result if a['id']=='slimcrazy99')
        next(h for h in account['heroes'] if h['name']=='Hulk Imortal')['power']=25000
        replay, changed=save_champion.register(PAYLOAD,result)
        self.assertEqual(changed,0)
        self.assertEqual(replay,result)

    def test_reject_invalid_payloads(self):
        cases = [
            {'accountId':'missing','heroes':PAYLOAD['heroes']},
            {'accountId':'slimcrazy99','heroes':[]},
            {'accountId':'slimcrazy99','heroes':[{'name':'Test','stars':True}]},
            {'accountId':'slimcrazy99','heroes':[{'name':'Test','stars':5}]},
            {'accountId':'slimcrazy99','heroes':[{'name':'<script>','stars':7}]},
            {'accountId':'slimcrazy99','heroes':[{'name':'Test\nabc','stars':7}]},
            {'accountId':'slimcrazy99','heroes':[{'name':'Test','stars':7,'power':0}]},
            {'accountId':'slimcrazy99','heroes':[{'name':'Test','stars':7,'power':True}]},
            {'accountId':'slimcrazy99','heroes':[{'name':'Test','stars':7,'portrait':'https://example.test'}]},
            {'accountId':'slimcrazy99','heroes':[{'name':'Test','stars':7}]*2},
            {**PAYLOAD,'powerCorrections':[{'name':'Missing','stars':7,'power':1}]},
        ]
        for payload in cases:
            with self.subTest(payload=payload), self.assertRaises(ValueError):
                save_champion.register(payload,ACCOUNTS)

    def exercise(self, actor='FernandoRS99',author='FernandoRS99',conflict=False,already=False):
        event={'issue':{'number':123,'title':'[Cadastro MCOC] test','user':{'login':author},'body':'```json\n'+json.dumps(PAYLOAD)+'\n```'}}
        current=copy.deepcopy(ACCOUNTS)
        if already:
            current,_=save_champion.register(PAYLOAD,current)
        calls=[]
        def request(req,timeout):
            nonlocal current,conflict
            path=req.full_url.split('/MCOC-Rosters/')[1]
            body=json.loads(req.data) if req.data else None
            calls.append((req.method,path,body))
            if req.method=='GET':
                result={'sha':'sha-latest','content':base64.b64encode(('const accounts = '+json.dumps(current)+';\n').encode()).decode()}
            elif req.method=='PUT':
                if conflict:
                    conflict=False
                    raise urllib.error.HTTPError(req.full_url,409,'conflict',None,None)
                current=json.JSONDecoder().raw_decode(base64.b64decode(body['content']).decode().split('=',1)[1].lstrip())[0]
                result={}
            else:
                result={}
            return io.BytesIO(json.dumps(result).encode())
        with patch.dict(os.environ,{'GITHUB_REPOSITORY':'FernandoRS99/MCOC-Rosters','GITHUB_ACTOR':actor,'GITHUB_EVENT_PATH':'fake.json','GH_TOKEN':'fake'}), patch.object(Path,'read_text',return_value=json.dumps(event)), patch('urllib.request.urlopen',request), patch('time.sleep'):
            save_champion.main()
        return calls

    def test_issue_flow_verifies_destination_and_never_writes_ranks(self):
        calls=self.exercise()
        self.assertEqual([path for method,path,_ in calls if method=='PUT'],['contents/rosters.js'])
        self.assertEqual(sum(method=='GET' for method,_,_ in calls),2)
        self.assertIn(('POST','pages/builds',{}),calls)
        self.assertEqual(calls[-1],('PATCH','issues/123',{'state':'closed'}))

    def test_idempotent_issue_recovery(self):
        self.assertFalse(any(method=='PUT' for method,_,_ in self.exercise(already=True)))

    def test_conflict_reloads_latest_roster(self):
        calls=self.exercise(conflict=True)
        self.assertEqual(sum(method=='PUT' for method,_,_ in calls),2)
        self.assertEqual(sum(method=='GET' for method,_,_ in calls),3)

    def test_reject_other_author_and_executor(self):
        with self.assertRaises(PermissionError):
            self.exercise(author='other')
        with self.assertRaises(PermissionError):
            self.exercise(actor='other')


if __name__ == '__main__':
    unittest.main()

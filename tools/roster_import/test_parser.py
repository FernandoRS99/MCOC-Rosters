import copy
import unittest
from parse_roster import parse_power, name_candidates, combine_names, deduplicate


def card(power, warning=None, stars=6, file='a.png'):
    return {'name':'Hulk', 'stars':stars, 'power':power, 'review':warning or [],
            'evidence':[{'file':file}], 'image':file}


class ParserTests(unittest.TestCase):
    def test_number_format_does_not_accept_partial_or_text(self):
        for text, expected in [('28.490',28490),('6,093',6093),('13250',13250),
                               ('6.30',None),('6.O93',None),('6.093 PI',None),
                               ('0',None),('10.000.000',None)]:
            self.assertEqual(parse_power(text), expected, text)

    def test_generic_name_keeps_variants_ambiguous(self):
        result = name_candidates('HOMEM DE FERRO', ['Homem de Ferro','Homem de Ferro (Guerra Infinita)','Hulk'])
        self.assertEqual([score for score, name in result[:2]], [1,1])
        self.assertGreaterEqual(dict((name,score) for score,name in name_candidates('Hulk',['Hulk','Hulk Imortal']))['Hulk Imortal'],.93)

    def test_merge_wrapped_name_without_merging_adjacent_card(self):
        lines = [dict(x=200,y=500,bottom=512,text='SENHOR DAS',score=.99),
                 dict(x=202,y=512,bottom=524,text='ESTRELAS',score=.98),
                 dict(x=360,y=500,bottom=512,text='HULK',score=.99)]
        result = combine_names(lines,1)
        self.assertEqual(len(result),2)
        self.assertEqual(result[0]['text'],'SENHOR DAS ESTRELAS')

    def test_overlap_is_one_hero_with_both_evidences(self):
        result=deduplicate([card(6000),card(6000,file='b.png')])
        self.assertEqual(len(result),1)
        self.assertEqual(len(result[0]['evidence']),2)

    def test_conflict_is_flagged_and_does_not_choose_higher_pi(self):
        result=deduplicate([card(6000),card(9000)])[0]
        self.assertEqual(result['power'],6000)
        self.assertEqual(result['conflictingPowers'],[6000,9000])
        self.assertIn('PIs diferentes entre prints',result['review'])

    def test_complete_card_can_replace_crop_without_pi(self):
        result=deduplicate([card(None,['PI ausente']),card(6000,file='b.png')])[0]
        self.assertEqual(result['power'],6000)
        self.assertEqual(result['review'],[])
        self.assertEqual(len(result['evidence']),2)

    def test_rarity_and_ambiguous_variant_are_not_deduplicated(self):
        self.assertEqual(len(deduplicate([card(6000),card(6000,stars=7)])),2)
        self.assertEqual(len(deduplicate([card(6000,['Variante ou nome ambíguo']),card(9000)])),2)


if __name__ == '__main__':
    unittest.main()

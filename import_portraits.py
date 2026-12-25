"""Copy explicitly identified portraits from the installed game; never modify it."""
import json
import shutil
from pathlib import Path

SOURCE = Path(r'F:\SteamLibrary\steamapps\common\Marvel Contest of Champions\Champions_Data\Resources\Data')
ROOT = Path(__file__).resolve().parent
# Generic names with multiple playable variants are deliberately left unmapped.
MAPPING = {
    'Peni Parker': 'peniparker', 'Cassandra Nova': 'cassandranova',
    'Conflito': 'stryfe', 'Guerreiro Civil': 'civilwarrior',
    'Hulkling': 'hulkling', 'Fóton': 'photon', 'Kushala': 'kushala',
    'Massacre': 'masacre', 'Yelena Belova': 'yelenabelova',
    'Jean Grey': 'jean_grey_current', 'Kindred': 'kindred', 'Fantasma': 'ghost',
    'Doutor Estranho': 'doctor_strange', 'Lady Deathstrike': 'ladydeathstrike',
    'América Chavez': 'americachavez', 'O Serpente': 'serpent', 'Sersi': 'sersi',
    'Hit-Monkey': 'hitmonkey', 'Adam Warlock': 'adamwarlock', 'Velho Logan': 'wolverine_oldman',
    'Sabre de Prata': 'silversable', 'Raio Negro': 'black_bolt', 'Vespa': 'wasp',
    'Jack O’Lantern': 'jackolantern', 'Marvel Azul': 'bluemarvel',
    'Senhor Cavaleiro': 'MisterKnight', 'Mulher-Aranha': 'spiderwoman',
    'Motoqueiro Fantasma Cósmico': 'ghost_rider_cosmic', 'Estrela Polar': 'northstar',
    'Próxima Midnight': 'proximamidnight', 'Nico Minoru': 'nicominoru',
    'Blade (Forjado)': 'blade_stellar', 'Aniquilador': 'Annihilus', 'Chee’ilth': 'cheeilth',
    'Goldpool': 'deadpool_gold', 'Bispo': 'bishop', 'Yondu': 'yondu', 'Terrax': 'terrax',
    'Gentil': 'gentle', 'Patriota': 'patriot', 'Viv Vision': 'vivvision',
    'Venom, o Pato': 'VenomTheDuck', 'Elsa Bloodstone': 'elsabloodstone', 'Sauron': 'sauron',
    'Howard, o Pato': 'howardmech',
    'Pantera Jabari': 'black_panther_realm', 'Homem-Absorvente': 'absorbingman',
    'Gata Negra': 'blackcat', 'Tigresa Branca': 'whitetiger', 'Dentes-de-Sabre': 'sabretooth',
    'Angela': 'angela', 'Coração de Ferro': 'ironheart', 'Morbius': 'morbius',
    'Psylocke': 'psylocke', 'Gamora': 'gamora', 'Nova': 'nova', 'Gladiador': 'gladiator',
    'Homem de Gelo': 'iceman', 'Titânia': 'titania', 'Omega Red': 'omegared',
    'Andarilho dos Céus': 'airwalker', 'Cull Obsidian': 'cullobsidian', 'Vácuo': 'void_current',
    'Samurai de Prata': 'SilverSamurai', 'Darkhawk': 'darkhawk', 'Hiperion': 'hyperion',
    'Toupeira': 'moleman', 'Soldado Invernal': 'winter_soldier', 'Groot': 'groot',
    'Purgatório': 'purgatory', 'Alto Evolucionário': 'high_evolutionary',
}

def main():
    dest = ROOT / 'assets' / 'portraits'
    dest.mkdir(parents=True, exist_ok=True)
    files = {p.stem.lower().removeprefix('portrait_'): p
             for p in SOURCE.glob('ui_portraits*/portraits/*.png') if p.stem.lower().startswith('portrait_')}
    complete_map = ROOT / 'portrait-map.json'
    if complete_map.exists():
        MAPPING.update(json.loads(complete_map.read_text(encoding='utf-8')))
    result = {}
    for name, key in MAPPING.items():
        source = files.get(key.lower())
        if source is None:
            raise FileNotFoundError(f'Retrato ausente: {name} ({key})')
        filename = key.lower() + '.png'
        shutil.copyfile(source, dest / filename)
        result[name] = f'assets/portraits/{filename}'
    result['Maga Suprema'] = 'assets/portraits/sorcerer_supreme.png'
    extra = json.loads((ROOT / 'slimcrazy_portraits.json').read_text(encoding='utf-8'))
    for key in set(extra.values()):
        source = files[key.lower()]
        shutil.copyfile(source, dest / (key.lower() + '.png'))
    (ROOT / 'portraits.js').write_text(
        'const portraits = ' + json.dumps(result, ensure_ascii=False, indent=2) + ';\n', encoding='utf-8')
    print(f'{len(result)} retratos copiados da instalação local.')

if __name__ == '__main__':
    main()

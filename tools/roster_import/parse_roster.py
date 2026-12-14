"""Local screenshot reader. Produces evidence for review; never writes game/site data."""
from __future__ import annotations

import argparse
import base64
import difflib
import hashlib
import html
import io
import json
import re
import sys
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = HERE.parents[1]
# Optional project-local installation, isolated from the system Python.
LOCAL_DEPS = SITE.parent / 'IMPORTADOR-PRINTS' / 'deps'
if LOCAL_DEPS.is_dir():
    sys.path.insert(0, str(LOCAL_DEPS))


def identity(value):
    return ''.join(c for c in unicodedata.normalize('NFKD', value).casefold()
                   if c.isascii() and c.isalnum())


def read_js(path):
    return json.JSONDecoder().raw_decode(path.read_text(encoding='utf-8').split('=', 1)[1].lstrip())[0]


def parse_power(text):
    text = text.strip()
    if not re.fullmatch(r'(?:[1-9]\d{0,2}(?:[.,]\d{3}){1,2}|[1-9]\d{0,6})', text):
        return None
    value = int(re.sub(r'[.,]', '', text))
    return value if 1 <= value <= 9999999 else None


def name_candidates(text, names):
    query = identity(text)
    ranked = []
    for name in names:
        # The game often omits the variant: do not silently prefer the classic.
        display = re.sub(r'\s*\([^)]*\)', '', name)
        score = max(difflib.SequenceMatcher(None, query, identity(form)).ratio()
                    for form in (name, display))
        if len(query) >= 4 and identity(name).startswith(query):
            # E.g. "Hulk" may be Hulk Imortal; the portrait/reviewer must decide.
            score = max(score, .96)
        ranked.append((score, name))
    return sorted(ranked, reverse=True)


def combine_names(lines, scale):
    words = [dict(line) for line in lines if any(c.isascii() and c.isalpha() for c in line['text'])]
    used, combined = set(), []
    for i, line in enumerate(words):
        if i in used:
            continue
        group = [line]
        for j, other in enumerate(words):
            if j == i or j in used:
                continue
            if abs(other['x'] - line['x']) < 14 * scale and 0 < other['y'] - line['y'] < 23 * scale:
                group.append(other)
                used.add(j)
        combined.append({**line, 'text': ' '.join(x['text'] for x in sorted(group, key=lambda x: x['y'])),
                         'bottom': max(x['bottom'] for x in group),
                         'score': min(x['score'] for x in group)})
    return combined


class Reader:
    def __init__(self, catalog):
        import cv2
        import numpy as np
        from rapidocr import RapidOCR, OCRVersion, ModelType
        self.cv, self.np = cv2, np
        # Explicit models avoid a future default change. Both are cached locally.
        self.engine = RapidOCR(params={
            'Det.ocr_version': OCRVersion.PPOCRV4, 'Det.model_type': ModelType.MOBILE,
            'Rec.ocr_version': OCRVersion.PPOCRV4, 'Rec.model_type': ModelType.MOBILE,
        })
        self.templates = {}
        for name, relative in catalog.items():
            path = SITE / relative
            if path.is_file():
                self.templates[name] = cv2.imdecode(np.fromfile(path, dtype=np.uint8), cv2.IMREAD_COLOR)

    def portrait_scores(self, image, x, y, width, names):
        cv, np = self.cv, self.np
        height, image_width = image.shape[:2]
        left, top = max(0, int(x-width*.09)), max(0, int(y-width*1.05))
        roi = image[top:max(top+1, int(y-width*.08)), left:min(image_width, int(x+width*1.09))]
        scores = []
        for name in names:
            if name not in self.templates:
                continue
            best = -1
            for factor in (.93, 1, 1.07):
                size = max(16, round(width*factor))
                portrait = cv.resize(self.templates[name], (size, size))
                patch = portrait[int(size*.1):int(size*.73), int(size*.18):int(size*.82)]
                if roi.shape[0] < patch.shape[0] or roi.shape[1] < patch.shape[1]:
                    continue
                score = cv.minMaxLoc(cv.matchTemplate(roi, patch, cv.TM_CCOEFF_NORMED))[1]
                if np.isfinite(score):
                    best = max(best, float(score))
            scores.append((best, name))
        return sorted(scores, reverse=True)

    def read(self, path, account, all_accounts, stars, cache_dir):
        from PIL import Image, ImageOps
        with Image.open(path) as raw:
            pil = ImageOps.exif_transpose(raw).convert('RGB')
        # Preserve a common working size while handling high-resolution prints.
        if pil.width > 1600:
            pil.thumbnail((1600, 1600))
        image = self.np.array(pil)[:, :, ::-1].copy()
        height, width = image.shape[:2]
        scale = width/1026
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        cache_file = cache_dir/f'{digest}-v4.json'
        if cache_file.exists():
            lines = json.loads(cache_file.read_text(encoding='utf-8'))
        else:
            result = self.engine(image)
            lines = [] if result.boxes is None else [
                {'x': float(box[:, 0].min()), 'y': float(box[:, 1].min()),
                 'right': float(box[:, 0].max()), 'bottom': float(box[:, 1].max()),
                 'text': text, 'score': float(score)}
                for box, text, score in zip(result.boxes, result.txts, result.scores)]
            cache_file.write_text(json.dumps(lines, ensure_ascii=False), encoding='utf-8')
        header = ' '.join(line['text'] for line in lines if line['y'] < height*.12)
        header_id = identity(header)
        # Check longer IDs first: slimcrazy is a substring of slimcrazy99.
        detected = next((a['id'] for a in sorted(all_accounts, key=lambda a: len(a['name']), reverse=True)
                         if identity(a['name']) in header_id), None)
        if detected and detected != account['id']:
            raise ValueError(f'{path.name}: conta do print ({detected}) difere de {account["id"]}.')
        # Only the champion grid, below navigation and above the settings bar.
        grid = [line for line in lines if height*.24 < line['y'] < height*.94]
        names = combine_names(grid, scale)
        records = []
        known = list(self.templates)
        for line in names:
            candidates = name_candidates(line['text'], known)
            if candidates[0][0] < .70:
                continue
            near = [name for score, name in candidates if score >= max(.70, candidates[0][0]-.07)]
            faces = self.portrait_scores(image, line['x'], line['y'], 120*scale, near)
            name_score, name = candidates[0]
            reasons = []
            if len(near) > 1:
                if faces and faces[0][0] >= .53 and (len(faces) < 2 or faces[0][0]-faces[1][0] >= .07):
                    name = faces[0][1]
                else:
                    reasons.append('Variante ou nome ambíguo')
            if name_score < .94 or line['score'] < .93:
                reasons.append('Conferir nome lido pelo OCR')
            numbers = [(other['y'], other) for other in grid
                       if abs(other['x']-line['x']) < 25*scale
                       and line['y']+10*scale <= other['y'] < line['bottom']+30*scale
                       and other['bottom'] > line['bottom']
                       and other['bottom']-other['y'] >= 12*scale
                       and other['bottom'] < height*.945
                       and parse_power(other['text']) is not None]
            power_line = min(numbers, default=(None, None), key=lambda item: item[0])[1]
            power = parse_power(power_line['text']) if power_line else None
            if power_line is None:
                reasons.append('PI ausente: cartão cortado, leitura falhou ou campeão não possuído')
            elif power_line['score'] < .97:
                reasons.append('Conferir dígitos do PI')
            if detected is None:
                reasons.append('Nick da conta não reconhecido no cabeçalho')
            existing = next((hero for hero in account['heroes']
                             if identity(hero['name']) == identity(name) and hero['stars'] == stars), None)
            left, top = max(0, int(line['x']-9*scale)), max(0, int(line['y']-125*scale))
            crop = pil.crop((left, top, min(width, left+140*scale), min(height, line['bottom']+36*scale)))
            buffer = io.BytesIO()
            crop.save(buffer, format='PNG')
            records.append({
                'name': name, 'stars': stars, 'power': power,
                'status': 'existing' if existing else 'new',
                'review': reasons, 'ocrName': line['text'],
                'nameScore': round(name_score, 3),
                'portraitScores': [{'name': n, 'score': round(s, 3)} for s, n in faces[:3]],
                'evidence': [{'file': str(path.resolve()), 'sha256': digest,
                              'box': [left, top, round(left+140*scale), round(line['bottom']+36*scale)]}],
                'image': 'data:image/png;base64,'+base64.b64encode(buffer.getvalue()).decode(),
            })
        return records


def deduplicate(records):
    merged = {}
    for record in records:
        key = identity(record['name']), record['stars']
        if key not in merged:
            merged[key] = record
            continue
        previous = merged[key]
        # Ambiguous matches may represent two variants. Keep their evidence separate.
        if 'Variante ou nome ambíguo' in previous['review'] or 'Variante ou nome ambíguo' in record['review']:
            merged[(key, len(merged))] = record
            continue
        evidence = previous['evidence'] + record['evidence']
        if previous['power'] is None and record['power'] is not None:
            merged[key] = record
            previous = record
        elif record['power'] is not None and previous['power'] is not None and record['power'] != previous['power']:
            previous['review'] = list(dict.fromkeys(previous['review']+['PIs diferentes entre prints']))
            previous['conflictingPowers'] = sorted(set(previous.get('conflictingPowers', [previous['power']])+[record['power']]))
        previous['evidence'] = evidence
    return list(merged.values())


def write_report(output, payload, account_name):
    # Escaping '<' prevents screenshot text from closing the JSON script element.
    data = json.dumps(payload, ensure_ascii=False).replace('<', '\\u003c').replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
    page = (HERE/'review.html').read_text(encoding='utf-8')
    page = page.replace('__ACCOUNT__', html.escape(account_name)).replace('__DATA__', data)
    (output/'revisao.html').write_text(page, encoding='utf-8')
    clean = {**payload, 'heroes': [{k:v for k,v in hero.items() if k != 'image'} for hero in payload['heroes']]}
    (output/'leitura.json').write_text(json.dumps(clean, ensure_ascii=False, indent=2), encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description='Lê prints do elenco localmente e cria uma revisão com recortes.')
    parser.add_argument('images', nargs='+', type=Path, help='Arquivos PNG/JPG ou pastas com prints de uma conta/raridade')
    parser.add_argument('--account', required=True)
    parser.add_argument('--stars', required=True, type=int, choices=(6, 7), help='Raridade selecionada no filtro do jogo')
    parser.add_argument('--output', required=True, type=Path)
    args = parser.parse_args()
    accounts = read_js(SITE/'rosters.js')
    account = next((a for a in accounts if a['id'] == args.account), None)
    if not account:
        parser.error('Conta desconhecida. Use: '+', '.join(a['id'] for a in accounts))
    files = []
    for path in args.images:
        files.extend(sorted(p for p in path.iterdir() if p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp'))
                     if path.is_dir() else [path])
    if not files:
        parser.error('Nenhum print encontrado.')
    args.output.mkdir(parents=True, exist_ok=True)
    cache = args.output/'ocr-cache'
    cache.mkdir(exist_ok=True)
    reader = Reader(read_js(SITE/'portraits.js'))
    records = []
    for path in dict.fromkeys(files):
        print('Lendo: '+path.name, flush=True)
        found = reader.read(path, account, accounts, args.stars, cache)
        if not found:
            raise ValueError(f'{path.name}: nenhum cartão reconhecido. Use prints completos da tela Meus campeões.')
        records.extend(found)
    heroes = deduplicate(records)
    payload = {'schemaVersion': 1, 'accountId': account['id'], 'reviewed': False,
               'championNames': sorted(reader.templates), 'heroes': heroes}
    write_report(args.output, payload, account['name'])
    print(f'{len(records)} cartões lidos; {len(heroes)} sugestões após cruzar os prints. Nada gravado no site.')
    print('Abra: '+str((args.output/'revisao.html').resolve()))


if __name__ == '__main__':
    main()

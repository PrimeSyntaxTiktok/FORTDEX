# -*- coding: utf-8 -*-
"""Génère app/data/esprits.json à partir de scripts/source.py et scripts/wiki_variants.json.
Option --images : télécharge les visuels manquants depuis le Fortnite Wiki (fortnite.weirdgloop.org)."""
import json, os, sys, time, io, urllib.parse, urllib.request
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import source as S
import leaks as LK

IMG_DIR = os.path.join(ROOT, 'app', 'img', 'sprites')
OUT = os.path.join(ROOT, 'app', 'data', 'esprits.json')

wiki = json.load(open(os.path.join(HERE, 'wiki_variants.json'), encoding='utf-8'))

def variants_for(sp):
    """Liste ordonnée (variante, fichier wiki) disponible pour cet esprit."""
    if not sp['wiki']:
        return [('base', None)]
    tabs = wiki.get(sp['wseason'], {})
    res, seen = [], set()
    if sp['wseason'] == 'Chapter 6':
        for e in tabs.get('ID', []):
            if e['name'] == sp['wiki']:
                return [('base', e['file'])]
        return [('base', None)]
    for tab, entries in tabs.items():
        vid = S.WIKI_VARIANT.get(tab)
        if not vid:
            continue
        for e in entries:
            name = 'Bush Sprite' if e['name'] == 'Bushranger Sprite' else e['name']
            if name == sp['wiki'] and vid not in seen:
                seen.add(vid); res.append((vid, e['file']))
    if not res:
        f = next((e['file'] for e in tabs.get('ID', []) if e['name'] == sp['wiki']), None)
        res = [('base', f)]
    return res

def fetch(file, dest):
    url = 'https://fortnite.weirdgloop.org/w/Special:FilePath/' + urllib.parse.quote(file.replace(' ', '_')) + '?width=256'
    req = urllib.request.Request(url, headers={'User-Agent': 'FortDexDataBuilder/1.0 (fan app; image cache)'})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    from PIL import Image
    im = Image.open(io.BytesIO(data)).convert('RGBA')
    im.thumbnail((256, 256))
    im.save(dest, 'WEBP', quality=86, method=6)

def main():
    want_images = '--images' in sys.argv
    os.makedirs(IMG_DIR, exist_ok=True)
    season_ids = [x['id'] for x in S.SEASONS]
    sprites, missing = [], []
    for n, sp in enumerate(S.SPRITES, 1):
        vs = variants_for(sp)
        variants = []
        for vid, file in vs:
            key = f"{sp['id']}--{vid}"
            path = os.path.join(IMG_DIR, key + '.webp')
            if want_images and file and not os.path.exists(path):
                try:
                    fetch(file, path); print('  ↓', key); time.sleep(0.25)
                except Exception as e:
                    print('  ✗', key, file, e)
            variants.append(dict(id=vid, img=key if os.path.exists(path) else None))
            if not os.path.exists(path):
                missing.append(key)
        img = sp['image'] or (variants[0]['img'])
        if sp['seasons']:
            seasons = sp['seasons']
        else:
            a = season_ids.index(sp['intro'])
            b = season_ids.index(sp['vaulted']) if sp['vaulted'] else len(season_ids)
            seasons = season_ids[a:b]
        sprites.append(dict(
            id=sp['id'], num=n, name=sp['name'], name_en=sp['name_en'], rarity=sp['rarity'], cost=sp['cost'],
            season=sp['intro'], seasons=seasons, date=sp['date'], vaulted=sp['vaulted'], effect=sp['effect'],
            obtain=sp['obtain'], tags=sp['tags'], related=sp['related'], img=img, variants=variants))
    data = dict(
        schema=1,
        dataVersion=datetime.now(timezone.utc).strftime('%Y%m%d%H%M'),
        updated=datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        current='is1',
        seasons=S.SEASONS, rarities=S.RARITIES,
        variants=[dict(id=k, **v) for k, v in S.VARIANTS.items()],
        guide=S.GUIDE, sprites=sprites, leaks=LK.LEAKS)
    ids = {x['id'] for x in sprites}
    for lk in LK.LEAKS:
        bad = [i for i in lk['sprites'] if i not in ids]
        if bad:
            raise SystemExit(f"leak {lk['id']}: esprits inconnus {bad}")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    total_forms = sum(len(x['variants']) for x in sprites)
    print(f'{len(sprites)} esprits, {total_forms} formes, {len(LK.LEAKS)} leaks, {len(missing)} visuels manquants -> {OUT}')
    if missing:
        print('manquants :', ', '.join(missing))

if __name__ == '__main__':
    main()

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

# Textes officiels du jeu en anglais (noms de chaque variante, descriptions, lieux, coûts),
# relevés sur fortnite.gg (données du jeu) : scripts/ref/fgg_list.json + fgg_details.json.
FGG_LIST = json.load(open(os.path.join(HERE, 'ref', 'fgg_list.json'), encoding='utf-8'))
FGG_DET = json.load(open(os.path.join(HERE, 'ref', 'fgg_details.json'), encoding='utf-8'))
FGG_SEASON = {'41': 'c7s3', '42': 'c7s4', '43': 'c7ms', '44': 'is1'}
FGG_VARIANT = {'base': 'base', 'gold': 'gold', 'candy': 'gummy', 'galaxy': 'galaxy', 'holofoil': 'holofoil', 'cube': 'cube', 'quack': 'quack', 'gem': 'gem',
               'cheatmaster': 'cheatmaster', 'hacker': 'loothacker', 'reaper': 'bountyhunter', 'tricktreat': 'trickortreat',
               'jeweled': 'fortune', 'cursed': 'cursed', 'i': 'infinite', 'specialevent': 'outoftime'}
FGG = {}
for r in FGG_LIST:
    d = FGG_DET[r['href']]
    FGG.setdefault((FGG_SEASON[r['season']], r['parentName']), {})[FGG_VARIANT[r['variant']]] = dict(
        name=d['name'] or r['name'], desc=d['desc'], bonus=' · '.join(x for x in d['special'] if x),
        location=(d['facts'].get('Location') or '').strip(), cost=int((d['facts'].get('Summon Cost') or '0').replace(',', '') or 0))

# Esprits sortis après le relevé fortnite.gg : textes EN du Fortnite Wiki / notes Epic, coûts selon la rareté (règle du wiki).
DUST = 'While in Infinite POIs, passively gain Sprite Dust every few seconds.'
for name, cost, icost, desc in [
    ('Pepp', 1250, 1500, ['When you sprint, gain Spicy for a few seconds.', 'Decreased cooldown with each Level Up!']),
    ('Chiri', 1500, 1800, ['You get revived and revive your allies faster.', 'Revive speed increases with each Level Up!']),
    ('Snowbud', 1750, 2100, ['Power up your sliding with ice, allowing you to slide faster.', 'Speed increases with each Level Up!']),
    ('Glitch', 2000, 2400, ["Upgrades a random item in the player's inventory with each Level Up!"])]:
    FGG.setdefault(('is1', name), {
        'base': dict(name=name, desc=desc, bonus='', location='', cost=cost),
        'infinite': dict(name='Infinite ' + name, desc=desc, bonus=DUST, location='', cost=icost)})

def official(sp):
    key = (sp['intro'], sp['name_en'].replace(' Sprite', '').strip())
    return FGG.get(key)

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
    unmatched = []
    code = 0  # numéro du Codex des esprits du jeu (commence avec la Saison 3 du Chapitre 7)
    for n, sp in enumerate(S.SPRITES, 1):
        cx = None
        if not sp['intro'].startswith('c6'):
            code += 1; cx = code
        vs = variants_for(sp)
        off = official(sp)
        if sp['intro'] in FGG_SEASON.values() and not off:
            unmatched.append(sp['id'])
        if off:  # le jeu fait foi : on ne garde que les variantes réellement obtenables
            vs = [(vid, f) for vid, f in vs if vid in off]
            missing_v = [vid for vid in off if vid not in [x[0] for x in vs]]
            if missing_v:
                print('  ! variantes du jeu absentes du wiki :', sp['id'], missing_v)
        variants = []
        for vid, file in vs:
            key = f"{sp['id']}--{vid}"
            path = os.path.join(IMG_DIR, key + '.webp')
            if want_images and file and not os.path.exists(path):
                try:
                    fetch(file, path); print('  ↓', key); time.sleep(0.25)
                except Exception as e:
                    print('  ✗', key, file, e)
            vd = dict(id=vid, img=key if os.path.exists(path) else None)
            if sp['vnames'].get(vid):
                vd['name'] = sp['vnames'][vid]
            if off and vid in off:
                o = off[vid]
                vd.update(name_en=o['name'], cost=o['cost'] or None)
                if o['bonus']:
                    vd['bonus_en'] = o['bonus']
            variants.append(vd)
            if not os.path.exists(path):
                missing.append(key)
        img = sp['image'] or (variants[0]['img'])
        if sp['seasons']:
            seasons = sp['seasons']
        else:
            a = season_ids.index(sp['intro'])
            b = season_ids.index(sp['vaulted']) if sp['vaulted'] else len(season_ids)
            seasons = season_ids[a:b]
        base = off.get('base') if off else None
        extra = {}
        if base:
            extra = dict(effect_en=' '.join(base['desc']), location_en=base['location'] or None)
        sprites.append(dict(
            id=sp['id'], num=n, code=cx, name=sp['name'], **({'ability': sp['ability']} if sp['ability'] else {}), name_en=base['name'] if base else sp['name_en'], rarity=sp['rarity'],
            cost=(base['cost'] if base and base['cost'] else sp['cost']), **extra,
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
    if unmatched:
        raise SystemExit(f'esprits sans correspondance dans les données officielles : {unmatched}')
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

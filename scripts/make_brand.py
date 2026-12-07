# -*- coding: utf-8 -*-
"""Prépare les logos FortDex : détourage du fond blanc, icônes Windows (.ico), Android (mipmaps) et web.
Usage : python scripts/make_brand.py <logo_complet> <icone_F1> <wordmark>"""
import os, sys
from collections import deque
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRAND = os.path.join(ROOT, 'app', 'img', 'brand')
BUILD = os.path.join(ROOT, 'build')
os.makedirs(BRAND, exist_ok=True); os.makedirs(BUILD, exist_ok=True)

def cutout(path):
    """Rend transparent le fond clair relié aux bords (l'intérieur blanc des lettres, entouré de noir, est conservé)."""
    im = Image.open(path).convert('RGBA')
    if im.getchannel('A').getextrema()[0] < 250:  # déjà détouré : on garde l'alpha d'origine
        return im.crop(im.getbbox())
    w, h = im.size
    px = im.load()
    def light(p):
        r, g, b, a = p
        return min(r, g, b) > 200
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))
    mask = Image.new('L', (w, h), 255)
    mp = mask.load()
    while q:
        x, y = q.popleft()
        i = y * w + x
        if seen[i]:
            continue
        seen[i] = 1
        if not light(px[x, y]):
            continue
        mp[x, y] = 0
        if x > 0: q.append((x - 1, y))
        if x < w - 1: q.append((x + 1, y))
        if y > 0: q.append((x, y - 1))
        if y < h - 1: q.append((x, y + 1))
    # adoucit le bord détouré
    mask = mask.filter(ImageFilter.GaussianBlur(0.8))
    im.putalpha(mask)
    return im.crop(im.getbbox())

def square(im, size, pad=0.08, bg=None):
    canvas = Image.new('RGBA', (size, size), bg or (0, 0, 0, 0))
    inner = int(size * (1 - 2 * pad))
    c = im.copy(); c.thumbnail((inner, inner), Image.LANCZOS)
    canvas.alpha_composite(c, ((size - c.width) // 2, (size - c.height) // 2))
    return canvas

def rounded_bg(size):
    """Fond bleu nuit dégradé, coins arrondis (icône Android legacy / web)."""
    bg = Image.new('RGBA', (size, size))
    d = ImageDraw.Draw(bg)
    for y in range(size):
        t = y / size
        d.line([(0, y), (size, y)], fill=(int(8 + 10 * t), int(16 + 20 * t), int(40 + 40 * t), 255))
    m = Image.new('L', (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.22), fill=255)
    bg.putalpha(m)
    return bg

full, icon, word = (cutout(p) for p in sys.argv[1:4])
full.save(os.path.join(BRAND, 'logo-full.png'), optimize=True)
icon.save(os.path.join(BRAND, 'icon.png'), optimize=True)
word.save(os.path.join(BRAND, 'wordmark.png'), optimize=True)
for name, im, maxw in (('logo-full', full, 900), ('wordmark', word, 900), ('icon', icon, 512)):
    c = im.copy(); c.thumbnail((maxw, maxw), Image.LANCZOS)
    c.save(os.path.join(BRAND, name + '.webp'), 'WEBP', quality=90, method=6)

# Windows
ico_src = square(icon, 256, pad=0.04)
ico_src.save(os.path.join(BUILD, 'icon.ico'), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
square(icon, 512, pad=0.04).save(os.path.join(BUILD, 'icon.png'))

# Web / favicon / icône "app"
app_icon = rounded_bg(512); app_icon.alpha_composite(square(icon, 512, pad=0.16))
app_icon.save(os.path.join(BRAND, 'app-icon.png'))
square(icon, 64, pad=0.02).save(os.path.join(BRAND, 'favicon.png'))

# Android (si le projet natif existe)
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
if os.path.isdir(RES):
    dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
    for d, k in dens.items():
        folder = os.path.join(RES, f'mipmap-{d}')
        os.makedirs(folder, exist_ok=True)
        s = int(48 * k)
        legacy = rounded_bg(s); legacy.alpha_composite(square(icon, s, pad=0.16))
        legacy.save(os.path.join(folder, 'ic_launcher.png'))
        rnd = Image.new('RGBA', (s, s), (0, 0, 0, 0))
        circle = Image.new('L', (s, s), 0); ImageDraw.Draw(circle).ellipse([0, 0, s - 1, s - 1], fill=255)
        base = rounded_bg(s); base.putalpha(circle); rnd.alpha_composite(base); rnd.alpha_composite(square(icon, s, pad=0.2))
        rnd.save(os.path.join(folder, 'ic_launcher_round.png'))
        fs = int(108 * k)  # adaptive : zone sûre = 66 % centrale
        square(icon, fs, pad=0.25).save(os.path.join(folder, 'ic_launcher_foreground.png'))
    # couleur de fond de l'icône adaptative
    values = os.path.join(RES, 'values')
    os.makedirs(values, exist_ok=True)
    with open(os.path.join(values, 'ic_launcher_background.xml'), 'w', encoding='utf-8') as f:
        f.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0B1430</color>\n</resources>\n')
    # écran de démarrage
    for folder in os.listdir(RES):
        p = os.path.join(RES, folder, 'splash.png')
        if os.path.exists(p):
            w, h = Image.open(p).size
            sp = Image.new('RGBA', (w, h), (7, 11, 26, 255))
            lg = full.copy(); lg.thumbnail((int(min(w, h) * 0.7), int(min(w, h) * 0.7)), Image.LANCZOS)
            sp.alpha_composite(lg, ((w - lg.width) // 2, (h - lg.height) // 2))
            sp.convert('RGB').save(p)
    print('icônes Android générées')
print('logos prêts')

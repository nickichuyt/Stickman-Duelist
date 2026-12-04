#!/usr/bin/env python3
"""Übernimmt gemalte Bilder (z. B. von Gemini) ins Spiel.

  import_art.py [QUELLORDNER]   (Standard: ~/Schreibtisch/Claude CODE/Zur Bearbeitung/gemini)

Erkannt werden Dateinamen (Endung egal):
  bg-<thema>     Arena-Hintergrund   → max. 1920 breit, 16:9 zugeschnitten
  tile-<thema>   Plattform-Textur    → 512×512, nahtlos gemacht
  obj-<name>     Objekt (z. B. Kiste) → 256×256
  card-<modus>, ui-<name>             → max. 1024 breit
  icons/icon-<waffe>.png (freigestellt, aus tools/sheet_split.py) → 256×256 mit Transparenz
Ergebnis: web/assets/art/*.webp und web/assets/art/manifest.js (Liste aller Bilder).
"""
import sys, os, re, glob
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'web', 'assets', 'art')
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/Schreibtisch/Claude CODE/Zur Bearbeitung/gemini')

def cover(im, w, h):
    return ImageOps.fit(im, (w, h), Image.LANCZOS, centering=(.5, .5))

def seamless(im):
    """Kanten überblenden: Bild um die halbe Größe versetzt und mit weicher Maske gemischt."""
    w, h = im.size
    shifted = Image.new(im.mode, (w, h))
    shifted.paste(im.crop((w // 2, h // 2, w, h)), (0, 0)); shifted.paste(im.crop((0, h // 2, w // 2, h)), (w - w // 2, 0))
    shifted.paste(im.crop((w // 2, 0, w, h // 2)), (0, h - h // 2)); shifted.paste(im.crop((0, 0, w // 2, h // 2)), (w - w // 2, h - h // 2))
    mask = Image.new('L', (w, h))
    px = mask.load()
    for y in range(h):
        for x in range(w):
            dx = min(x, w - 1 - x) / (w * .25); dy = min(y, h - 1 - y) / (h * .25)
            px[x, y] = int(255 * max(0, min(1, min(dx, dy))))
    return Image.composite(im, shifted, mask)

def save(im, name, alpha=False):
    p = os.path.join(OUT, name + '.webp')
    im.save(p, 'WEBP', quality=88 if alpha else 84, method=6)
    return os.path.basename(p)

def main():
    os.makedirs(OUT, exist_ok=True)
    files = []
    for f in sorted(glob.glob(os.path.join(SRC, '*'))) + sorted(glob.glob(os.path.join(SRC, 'icons', '*'))):
        if os.path.isdir(f): continue
        base = re.sub(r'\.[A-Za-z0-9]+$', '', os.path.basename(f))
        m = re.match(r'^(bg|tile|obj|card|ui|icon)-([a-z0-9]+)$', base)
        if not m: continue
        kind = m.group(1)
        im = Image.open(f)
        if kind == 'icon':
            im = im.convert('RGBA').resize((256, 256), Image.LANCZOS); files.append(save(im, base, True)); continue
        im = im.convert('RGB')
        if kind == 'bg':
            w = min(1920, im.width); im = cover(im, w, round(w * 9 / 16))
        elif kind == 'tile':
            im = seamless(cover(im, 512, 512))
        elif kind == 'obj':
            im = cover(im, 256, 256)
        else:
            if im.width > 1024: im = im.resize((1024, round(im.height * 1024 / im.width)), Image.LANCZOS)
        files.append(save(im, base))
    # alte Dateien entfernen, die es in der Quelle nicht mehr gibt
    for old in glob.glob(os.path.join(OUT, '*.webp')):
        if os.path.basename(old) not in files: os.remove(old)
    with open(os.path.join(OUT, 'manifest.js'), 'w') as fh:
        fh.write('/* Wird von tools/import_art.py erzeugt: Liste der vorhandenen Bilder (leer = alles prozedural) */\n')
        fh.write('window.ART_FILES = [\n' + ''.join(f"  '{n}',\n" for n in files) + '];\n')
    size = sum(os.path.getsize(os.path.join(OUT, n)) for n in files)
    print(f'{len(files)} Bilder übernommen, {size / 1e6:.1f} MB')

if __name__ == '__main__':
    main()

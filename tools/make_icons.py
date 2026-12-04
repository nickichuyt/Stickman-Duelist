#!/usr/bin/env python3
"""Ergänzt die von `tauri icon` erzeugten Icons:
- Android: adaptive Icons (Vordergrund in der sicheren Zone, dunkler Hintergrund),
  ic_launcher_round.xml, Legacy-Icons
- Linux: 256x256.png und 512x512.png (saubere hicolor-Größen)
Aufruf: python3 tools/make_icons.py src-tauri/app-icon.png src-tauri/icons
Benötigt Pillow.
"""
import os
import sys

from PIL import Image, ImageDraw

BG = (31, 25, 94, 255)  # Hintergrundfarbe aus dem Logo (Rand, dunkles Blauviolett)
DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def main(src, out):
    logo = Image.open(src).convert('RGBA')
    a = os.path.join(out, 'android')
    for d, f in DENS.items():
        md = os.path.join(a, f'mipmap-{d}')
        os.makedirs(md, exist_ok=True)
        full = round(108 * f)               # Adaptive-Icon-Fläche 108 dp
        inner = round(72 * f)               # sichtbarer Bereich nach Maske
        fg = Image.new('RGBA', (full, full), (0, 0, 0, 0))
        lg = logo.resize((inner, inner), Image.LANCZOS)
        fg.paste(lg, ((full - inner) // 2, (full - inner) // 2), lg)
        fg.save(os.path.join(md, 'ic_launcher_foreground.png'))
        legacy = round(48 * f)              # Legacy-Icon 48 dp (Android < 8)
        sq = logo.resize((legacy, legacy), Image.LANCZOS)
        sq.save(os.path.join(md, 'ic_launcher.png'))
        rnd = Image.new('RGBA', (legacy, legacy), (0, 0, 0, 0))
        mask = Image.new('L', (legacy * 4, legacy * 4), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, legacy * 4 - 1, legacy * 4 - 1), fill=255)
        mask = mask.resize((legacy, legacy), Image.LANCZOS)
        bgc = Image.new('RGBA', (legacy, legacy), BG)
        bgc.alpha_composite(sq)
        rnd.paste(bgc, (0, 0), mask)
        rnd.save(os.path.join(md, 'ic_launcher_round.png'))
    any26 = os.path.join(a, 'mipmap-anydpi-v26')
    os.makedirs(any26, exist_ok=True)
    xml = ('<?xml version="1.0" encoding="utf-8"?>\n'
           '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
           '  <background android:drawable="@color/ic_launcher_background"/>\n'
           '  <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
           '</adaptive-icon>\n')
    for n in ('ic_launcher.xml', 'ic_launcher_round.xml'):
        open(os.path.join(any26, n), 'w').write(xml)
    os.makedirs(os.path.join(a, 'values'), exist_ok=True)
    open(os.path.join(a, 'values', 'ic_launcher_background.xml'), 'w').write(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
        '  <color name="ic_launcher_background">#%02X%02X%02X</color>\n</resources>\n' % BG[:3])
    for s in (256, 512):
        logo.resize((s, s), Image.LANCZOS).save(os.path.join(out, f'{s}x{s}.png'))
    print('Icons ergänzt:', out)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])

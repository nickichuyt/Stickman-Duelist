#!/usr/bin/env python3
"""Zerlegt einen Gemini-Bogen mit mehreren Waffen auf Magenta in einzelne freigestellte Bilder.

  sheet_split.py BOGEN.jpg AUSGABEORDNER [--preview vorschau.png] [--names id1,id2,...]

Ohne --names entstehen nummerierte Teile (Vorschau mit Nummern zum Zuordnen),
mit --names werden die Teile in Lesereihenfolge benannt (icon-<id>.png); "-" überspringt ein Teil,
"id+" füllt eingeschlossene Flächen (z. B. Flüssigkeit in einer Flasche).
"""
import sys, argparse, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

def bg_mask(a):
    rgb = a[..., :3].astype(np.float32) / 255
    mx, mn = rgb.max(-1), rgb.min(-1)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    # Magenta/Pink: Rot und Blau hoch, Grün deutlich niedriger, Rot ~ Blau
    return (r > .7) & (b > .7) & (g < np.minimum(r, b) - .2) & (np.abs(r - b) < .15) & (sat > .25)

def split(path, fill=()):
    im = Image.open(path).convert('RGB'); a = np.asarray(im)
    bg = bg_mask(a)
    fg = ~bg
    fg = ndi.binary_opening(fg, iterations=2)
    grow = ndi.binary_dilation(fg, iterations=7)
    lab, n = ndi.label(grow)
    parts = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        if sl is None: continue
        m = (lab[sl] == i) & fg[sl]
        if m.sum() < 1500: continue
        parts.append((sl, m))
    # Lesereihenfolge: Zeilen nach Mittelpunkt-y gruppieren
    def cy(p): return (p[0][0].start + p[0][0].stop) / 2
    def cx(p): return (p[0][1].start + p[0][1].stop) / 2
    parts.sort(key=cy); rows = []
    for p in parts:
        if rows and abs(cy(p) - np.mean([cy(q) for q in rows[-1]])) < 90: rows[-1].append(p)
        else: rows.append([p])
    ordered = [p for r in rows for p in sorted(r, key=cx)]
    out = []
    for k, (sl, m) in enumerate(ordered):
        crop = a[sl]
        alpha = ndi.binary_fill_holes(m) if k in fill else (ndi.binary_fill_holes(m) & ~bg[sl] | m)
        al = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8))
        rgba = Image.fromarray(crop).convert('RGBA'); rgba.putalpha(al)
        # Magenta-Saum entfärben
        px = np.asarray(rgba).copy(); edge = (px[..., 3] > 0) & (px[..., 3] < 250)
        px[edge, 0] = np.minimum(px[edge, 0], px[edge, 1] + 40); px[edge, 2] = np.minimum(px[edge, 2], px[edge, 1] + 40)
        out.append((sl, Image.fromarray(px)))
    return im, out

def square(img, size=256, pad=.06):
    w, h = img.size; s = max(w, h) * (1 + 2 * pad)
    c = Image.new('RGBA', (int(s), int(s)), (0, 0, 0, 0)); c.paste(img, (int((s - w) / 2), int((s - h) / 2)))
    return c.resize((size, size), Image.LANCZOS)

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('sheet'); ap.add_argument('out'); ap.add_argument('--preview'); ap.add_argument('--names')
    o = ap.parse_args()
    names = o.names.split(',') if o.names else None
    fill = {k for k, n in enumerate(names or []) if n.endswith('+')}   # "id+" = Innenflächen ganz füllen (z. B. Flasche)
    if names: names = [n.rstrip('+') for n in names]
    im, parts = split(o.sheet, fill)
    import os; os.makedirs(o.out, exist_ok=True)
    if names and len(names) != len(parts): print(f'WARNUNG: {len(parts)} Teile, {len(names)} Namen')
    for k, (sl, p) in enumerate(parts):
        nm = names[k] if names and k < len(names) else f'part{k:02d}'
        if nm == '-': continue
        square(p).save(os.path.join(o.out, (f'icon-{nm}' if names else nm) + '.png'))
    if o.preview:
        pv = im.copy(); d = ImageDraw.Draw(pv)
        for k, (sl, p) in enumerate(parts):
            d.rectangle([sl[1].start, sl[0].start, sl[1].stop, sl[0].stop], outline=(0, 255, 0), width=3)
            d.text((sl[1].start + 4, sl[0].start + 2), str(k), fill=(255, 255, 0), font_size=36, stroke_width=3, stroke_fill=(0, 0, 0))
        pv.save(o.preview)
    print(len(parts), 'Teile')

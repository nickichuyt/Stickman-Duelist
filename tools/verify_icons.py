#!/usr/bin/env python3
"""Prüft, ob das App-Logo in fertigen Paketen korrekt steckt (und kein Standard-Icon).

Aufruf: python3 tools/verify_icons.py <referenz.png> <datei.apk|.ipa|.deb|.AppImage> ...
Für .apk wird aapt2 benötigt (ANDROID_HOME/build-tools/* oder AAPT2=Pfad).
Benötigt Pillow. Exit-Code 1, sobald irgendetwas fehlt oder falsch ist.
"""
import glob
import io
import os
import plistlib
import re
import shutil
import struct
import subprocess
import sys
import tarfile
import tempfile
import zipfile
import zlib

from PIL import Image

LIMIT = 22.0          # mittlere Pixelabweichung (0–255), ab der ein Bild als „anderes Icon“ gilt
errors, oks = [], []


def ok(msg):
    oks.append(msg); print('  OK   ' + msg)


def bad(msg):
    errors.append(msg); print('  FEHLER ' + msg)


def cgbi_to_png(data):
    """Wandelt Apples CgBI-PNG (iOS-optimiert) in ein normales PNG um."""
    if b'CgBI' not in data[:40]:
        return data
    i, ihdr, idat = 8, None, b''
    while i < len(data):
        n, = struct.unpack('>I', data[i:i + 4]); t = data[i + 4:i + 8]; c = data[i + 8:i + 8 + n]; i += 12 + n
        if t == b'IHDR': ihdr = c
        elif t == b'IDAT': idat += c
    w, h = struct.unpack('>II', ihdr[:8])
    raw = zlib.decompress(idat, -15); out = bytearray(); st = w * 4; p = 0
    for _ in range(h):
        out.append(raw[p]); row = bytearray(raw[p + 1:p + 1 + st]); p += 1 + st
        for x in range(0, st, 4): row[x], row[x + 2] = row[x + 2], row[x]
        out += row

    def ch(t, c): return struct.pack('>I', len(c)) + t + c + struct.pack('>I', zlib.crc32(t + c) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', ihdr) + ch(b'IDAT', zlib.compress(bytes(out))) + ch(b'IEND', b'')


def norm(img, crop=None):
    img = img.convert('RGBA')
    if crop:
        w, h = img.size; m = (1 - crop) / 2
        img = img.crop((round(w * m), round(h * m), round(w * (1 - m)), round(h * (1 - m))))
    bg = Image.new('RGBA', img.size, (29, 33, 46, 255)); bg.alpha_composite(img)
    return bg.convert('RGB').resize((48, 48), Image.LANCZOS)


def diff(a, b):
    pa, pb = a.getdata(), b.getdata()
    return sum(abs(x - y) for p, q in zip(pa, pb) for x, y in zip(p, q)) / (len(pa) * 3)


def check(ref, data, label, crop=None, round_mask=False):
    try:
        img = Image.open(io.BytesIO(cgbi_to_png(data)))
    except Exception as e:
        return bad(f'{label}: kein lesbares Bild ({e})')
    a, r = norm(img, crop), norm(ref)
    if round_mask:   # runde Icons: nur die Mitte vergleichen
        a, r = a.crop((10, 10, 38, 38)), r.crop((10, 10, 38, 38))
    d = diff(a, r)
    (ok if d <= LIMIT else bad)(f'{label} ({img.size[0]}x{img.size[1]}, Abweichung {d:.1f})')


def aapt2():
    if os.environ.get('AAPT2'): return os.environ['AAPT2']
    for base in (os.environ.get('ANDROID_HOME'), os.environ.get('ANDROID_SDK_ROOT')):
        if base:
            c = sorted(glob.glob(os.path.join(base, 'build-tools', '*', 'aapt2')))
            if c: return c[-1]
    return shutil.which('aapt2')


def verify_apk(ref, path):
    tool = aapt2()
    if not tool: return bad('aapt2 nicht gefunden – APK kann nicht geprüft werden')
    z = zipfile.ZipFile(path)
    res = subprocess.run([tool, 'dump', 'resources', path], capture_output=True, text=True).stdout
    found = {}
    cur = None
    for line in res.splitlines():
        m = re.search(r'resource 0x[0-9a-f]+ mipmap/(ic_launcher(?:_round|_foreground)?)\b', line)
        if m: cur = m.group(1); continue
        if line.strip().startswith('resource '): cur = None; continue
        if cur:
            m = re.search(r'\((\w[\w-]*)\) \(file\) (\S+) type=(\w+)', line)
            if m: found.setdefault(cur, []).append((m.group(1), m.group(2), m.group(3)))
    for name in ('ic_launcher', 'ic_launcher_round', 'ic_launcher_foreground'):
        if name not in found: bad(f'APK: mipmap/{name} fehlt'); continue
        dens = {d.split('-')[0] for d, _, _ in found[name]}
        for need in ('mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'):
            if need not in dens: bad(f'APK: mipmap-{need}/{name} fehlt')
        for d, f, t in found[name]:
            if t == 'PNG':
                crop = 72 / 108 if name == 'ic_launcher_foreground' else None
                check(ref, z.read(f), f'APK mipmap-{d}/{name}.png', crop=crop, round_mask=name == 'ic_launcher_round')
            elif t == 'XML' and d.startswith('anydpi'):
                ok(f'APK mipmap-{d}/{name}.xml (adaptives Icon) vorhanden')
    man = subprocess.run([tool, 'dump', 'xmltree', path, '--file', 'AndroidManifest.xml'], capture_output=True, text=True).stdout
    app = man.split('E: application', 1)[1].split('E: ', 1)[0] if 'E: application' in man else ''
    for attr in ('icon', 'roundIcon'):
        (ok if re.search(rf'android:{attr}\(0x[0-9a-f]+\)=@0x', app) else bad)(f'AndroidManifest: android:{attr} gesetzt')


def verify_ipa(ref, path):
    z = zipfile.ZipFile(path)
    apps = sorted({n.split('/')[1] for n in z.namelist() if n.startswith('Payload/') and n.count('/') >= 2 and n.split('/')[1].endswith('.app')})
    if not apps: return bad('IPA: keine .app in Payload/')
    app = 'Payload/' + apps[0] + '/'
    pl = plistlib.loads(z.read(app + 'Info.plist'))
    icons = pl.get('CFBundleIcons', {}).get('CFBundlePrimaryIcon', {})
    (ok if icons.get('CFBundleIconName') == 'AppIcon' or icons.get('CFBundleIconFiles') else bad)('Info.plist: CFBundleIcons → AppIcon')
    (ok if app + 'Assets.car' in z.namelist() else bad)('IPA: Assets.car (kompilierter AppIcon-Katalog) vorhanden')
    pngs = [n for n in z.namelist() if n.startswith(app) and os.path.basename(n).startswith('AppIcon') and n.endswith('.png')]
    if not pngs: bad('IPA: keine AppIcon-PNGs im Bundle')
    for n in pngs: check(ref, z.read(n), 'IPA ' + os.path.basename(n))


def verify_linux_tree(ref, root, label, desktop_glob):
    desks = glob.glob(os.path.join(root, desktop_glob))
    if not desks: return bad(f'{label}: keine .desktop-Datei')
    icon_name = None
    for line in open(desks[0], encoding='utf-8'):
        if line.startswith('Icon='): icon_name = line.strip()[5:]
    if not icon_name: return bad(f'{label}: Icon= fehlt in der .desktop-Datei')
    ok(f'{label}: .desktop Icon={icon_name}')
    hic = glob.glob(os.path.join(root, 'usr/share/icons/hicolor/*/apps/' + icon_name + '.png'))
    if not hic: bad(f'{label}: keine hicolor-Icons für „{icon_name}“')
    sizes = set()
    for p in sorted(hic):
        d = p.split('/hicolor/')[1].split('/')[0]
        if not re.fullmatch(r'\d+x\d+', d): bad(f'{label}: ungültiger hicolor-Ordner „{d}“'); continue
        w = int(d.split('x')[0]); sizes.add(w)
        im = Image.open(p)
        (ok if im.size == (w, w) else bad)(f'{label}: hicolor/{d} hat {im.size[0]}x{im.size[1]} px')
        check(ref, open(p, 'rb').read(), f'{label} hicolor/{d}')
    for need in (32, 128, 256):
        if need not in sizes: bad(f'{label}: hicolor {need}x{need} fehlt')
    return icon_name


def verify_deb(ref, path):
    tmp = tempfile.mkdtemp()
    subprocess.run(['ar', 'x', os.path.abspath(path)], cwd=tmp, check=True)
    data = glob.glob(os.path.join(tmp, 'data.tar*'))[0]
    with tarfile.open(data) as t: t.extractall(tmp, filter='data') if hasattr(tarfile, 'data_filter') else t.extractall(tmp)
    name = verify_linux_tree(ref, tmp, 'DEB', 'usr/share/applications/*.desktop')
    pix = glob.glob(os.path.join(tmp, 'usr/share/pixmaps/*.png'))
    if not pix: bad('DEB: kein Icon in usr/share/pixmaps')
    for p in pix: check(ref, open(p, 'rb').read(), 'DEB pixmaps/' + os.path.basename(p))
    shutil.rmtree(tmp, ignore_errors=True)


def verify_appimage(ref, path):
    tmp = tempfile.mkdtemp()
    env = dict(os.environ, APPIMAGELAUNCHER_DISABLE='1', APPIMAGE_EXTRACT_AND_RUN='1')
    os.chmod(path, 0o755)
    subprocess.run([os.path.abspath(path), '--appimage-extract'], cwd=tmp, env=env, capture_output=True)
    root = os.path.join(tmp, 'squashfs-root')
    if not os.path.isdir(root): return bad('AppImage: konnte nicht entpackt werden')
    name = verify_linux_tree(ref, root, 'AppImage', '*.desktop')
    di = os.path.join(root, '.DirIcon')
    (check(ref, open(di, 'rb').read(), 'AppImage .DirIcon') if os.path.exists(di) else bad('AppImage: .DirIcon fehlt'))
    if name:
        rp = [p for p in glob.glob(os.path.join(root, name + '.*')) if p.endswith(('.png', '.svg'))]
        (check(ref, open(rp[0], 'rb').read(), 'AppImage Wurzel-Icon ' + os.path.basename(rp[0])) if rp else bad(f'AppImage: Wurzel-Icon {name}.png fehlt'))
    shutil.rmtree(tmp, ignore_errors=True)


def main():
    if len(sys.argv) < 3:
        print(__doc__); sys.exit(2)
    ref = Image.open(sys.argv[1])
    for f in sys.argv[2:]:
        print(f'== {os.path.basename(f)}')
        low = f.lower()
        if low.endswith('.apk'): verify_apk(ref, f)
        elif low.endswith('.ipa'): verify_ipa(ref, f)
        elif low.endswith('.deb'): verify_deb(ref, f)
        elif low.endswith('.appimage'): verify_appimage(ref, f)
        else: bad(f'Unbekanntes Format: {f}')
    print(f'\n{len(oks)} Prüfungen ok, {len(errors)} Fehler')
    sys.exit(1 if errors else 0)


if __name__ == '__main__':
    main()

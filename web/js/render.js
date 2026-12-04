'use strict';
/* ===== Darstellung ===== */
const R = { cv: null, ctx: null, dpr: 1, sc: 1, ox: 0, oy: 0, camX: 0 };
function initRender() {
  R.cv = $('#game'); R.ctx = R.cv.getContext('2d');
  Art.init(); initMouse(R.cv);
  addEventListener('resize', resizeCv); resizeCv(); initTouch(R.cv);
}
function resizeCv() {
  R.dpr = Math.min(2, devicePixelRatio || 1);
  R.cv.width = innerWidth * R.dpr; R.cv.height = innerHeight * R.dpr;
  R.cv.style.width = innerWidth + 'px'; R.cv.style.height = innerHeight + 'px';
}
function camera() {
  const m = G.map, cw = R.cv.width, ch = R.cv.height;
  if (Editor.active) {   // Editor: freie Kamera (Zoom + Verschieben)
    const z = Editor.cam; R.sc = Math.min(cw / 1700, ch / 1000) * z.z;
    R.ox = cw / 2 - z.x * R.sc; R.oy = ch / 2 - z.y * R.sc; return;
  }
  const vw = m.follow ? 1600 : m.w, vh = m.h;
  R.sc = Math.min(cw / vw, ch / vh) * (m.follow ? 1 : .97);
  if (m.follow) {
    const xs = G.fighters.filter(f => f.alive || f.finished).map(f => f.x);
    const tx = xs.length ? clamp(Math.max(...xs) - 1000, 0, m.w - 1600) : 0;
    R.camX = lerp(R.camX, tx, .1);
  } else R.camX = 0;
  R.ox = (cw - vw * R.sc) / 2 - R.camX * R.sc; R.oy = (ch - vh * R.sc) / 2;
  if (G.shake > 0) { R.ox += rand(-G.shake, G.shake) * R.sc; R.oy += rand(-G.shake, G.shake) * R.sc; }
}
function render() {
  if (!G.map) return R.ctx;
  // iOS/iPadOS: Spielbild nativ (Swift/Metal) zeichnen lassen – sonst wie gewohnt auf die Canvas
  const c = NativeRender.begin(R.ctx, R.dpr) || R.ctx;
  camera();
  c.setTransform(1, 0, 0, 1, 0, 0);
  const th = G.theme || THEMES.sky;
  const gr = c.createLinearGradient(0, 0, 0, R.cv.height);
  if (Editor.active) { gr.addColorStop(0, '#a9dcff'); gr.addColorStop(1, '#d6efff'); } else { gr.addColorStop(0, th.sky[0]); gr.addColorStop(1, th.sky[1]); }
  c.fillStyle = gr; c.fillRect(0, 0, R.cv.width, R.cv.height);
  const painted = !Editor.active && drawBackdrop(c, th);
  c.setTransform(R.sc, 0, 0, R.sc, R.ox, R.oy);
  if (!Editor.active) { if (!painted) drawScenery(c, th); drawDeco(c, th, painted); }
  drawLiquids(c, true);
  drawBlocks(c, th);
  if (G.mode && G.mode.drawWorld) G.mode.drawWorld(c);
  if (G.base) drawBase(c, G.base);
  for (const s of G.summons) drawSummon(c, s);
  for (const f of G.fighters) if (!f.alive) drawFighter(c, f);
  for (const f of G.fighters) if (f.alive) drawFighter(c, f);
  if (G.ball) drawBall(c, G.ball);
  for (const p of G.projs) drawProj(c, p);
  drawOcto(c);
  drawLiquids(c, false);
  for (const b of G.beams) {
    c.strokeStyle = b.c; c.lineWidth = b.w * (b.t / .18 + .3); c.lineCap = 'round'; c.shadowColor = b.c; c.shadowBlur = 15;
    c.beginPath(); c.moveTo(b.x1, b.y1);
    if (b.zig) { for (let i = 1; i < 8; i++) c.lineTo(lerp(b.x1, b.x2, i / 8) + rand(-15, 15), lerp(b.y1, b.y2, i / 8)); }
    c.lineTo(b.x2, b.y2); c.stroke(); c.shadowBlur = 0;
  }
  for (const p of G.parts) {
    const a = clamp(p.life / p.max, 0, 1); c.globalAlpha = a;
    if (p.ring) { c.strokeStyle = p.c; c.lineWidth = 5 * a + 1; c.beginPath(); c.arc(p.x, p.y, p.r * (1.15 - a * .5), 0, TAU); c.stroke(); }
    else if (p.vx != null && p.vx * p.vx + p.vy * p.vy > 40000) { c.strokeStyle = p.c; c.lineWidth = p.sz * .8; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .025, p.y - p.vy * .025); c.stroke(); }
    else { c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.sz * .6, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
  c.textAlign = 'center'; c.font = 'bold 20px sans-serif';
  for (const t of G.texts) { c.globalAlpha = clamp(t.life * 1.5, 0, 1); c.font = `900 ${t.sz}px sans-serif`; c.lineWidth = 4; c.strokeStyle = '#000a'; c.strokeText(t.txt, t.x, t.y); c.fillStyle = t.c; c.fillText(t.txt, t.x, t.y); }
  c.globalAlpha = 1;
  c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
  drawHUD(c);
  if (!R.keepOpen) NativeRender.end();
  return c;
}
/* #abc → #aabbcc, damit Alpha-Anhänge (+ 'aa') gültige Farben ergeben */
function hex6(c) { return /^#[0-9a-fA-F]{3}$/.test(c) ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c; }
const W2S = (x, y) => [(x * R.sc + R.ox) / R.dpr, (y * R.sc + R.oy) / R.dpr];

for (const k in THEMES) THEMES[k].key = k;
const hash1 = n => { const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };
function mixHex(a, b, t) {
  const A = parseInt(hex6(a).slice(1, 7), 16), B = parseInt(hex6(b).slice(1, 7), 16);
  const ch = sh => Math.round(((A >> sh) & 255) * (1 - t) + ((B >> sh) & 255) * t);
  return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
}
/* Gemalter Hintergrund (Bildschirmkoordinaten, bildschirmfüllend, leichte Parallaxe). false = kein Bild vorhanden */
function drawBackdrop(c, th) {
  const key = G.mode && G.mode.demo && Art.get('ui-menu') ? 'ui-menu' : 'bg-' + th.key, im = Art.get(key);
  if (!im) return false;
  const W = R.cv.width, H = R.cv.height, sc = Math.max(W / im.naturalWidth, H / im.naturalHeight) * 1.06;
  const dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
  let ox = (W - dw) / 2, oy = (H - dh) / 2;
  const fx = G.fighters && G.fighters.length ? G.fighters.reduce((a, f) => a + f.x, 0) / G.fighters.length : G.map.w / 2;
  if (G.map.follow) {   // lange Strecke: Bild langsam mitlaufen lassen und kacheln
    const off = (R.camX * R.sc * .06) % dw; for (let x = -off; x < W; x += dw) Art.rect(c, key, x, oy, dw + 1, dh);
  } else {
    ox += clamp((G.map.w / 2 - fx) / G.map.w, -.5, .5) * (dw - W) * .6;
    Art.rect(c, key, ox, oy, dw, dh);
  }
  // leicht abdunkeln (unten stärker), damit Plattformen und Kämpfer klar davor stehen
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#00000010'); g.addColorStop(1, '#00000059');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  return true;
}
/* Gezeichnete Landschaft, wenn es kein Bild gibt: zwei Silhouetten-Ebenen mit Luftperspektive */
function drawScenery(c, th) {
  const m = G.map, w = m.w, h = m.h, sky = th.sky[1], base = th.block;
  const kind = { sky: 'hills', sunset: 'mesa', night: 'peaks', lava: 'volcano', ocean: 'sea', ice: 'peaks', neon: 'city', forest: 'pines', desert: 'dunes',
    cave: 'stalactites', graveyard: 'graves', stadium: 'stands', sakura: 'hills', storm: 'city' }[th.key] || 'hills';
  // Sonne/Mond
  const sun = { sunset: ['#ffd27a', 1240, 520, 120], night: ['#e8ecff', 1250, 170, 55], graveyard: ['#d9e6d0', 1250, 160, 60], neon: ['#ff5fb8', 800, 420, 170], desert: ['#fff6d8', 1250, 150, 70], sky: ['#fffbe0', 260, 140, 60] }[th.key];
  if (sun) { c.fillStyle = sun[0] + '30'; c.beginPath(); c.arc(sun[1], sun[2], sun[3] * 1.6, 0, TAU); c.fill(); c.fillStyle = sun[0]; c.beginPath(); c.arc(sun[1], sun[2], sun[3], 0, TAU); c.fill(); }
  for (let layer = 0; layer < 2; layer++) {
    const col = mixHex(sky, base, layer ? .55 : .28), r = seeded(99 + layer * 7), y0 = h - (layer ? 260 : 380);
    c.fillStyle = col; c.beginPath(); c.moveTo(-300, h + 50);
    switch (kind) {
      case 'peaks': case 'volcano': for (let x = -300; x <= w + 300; x += 120 + r() * 100) { c.lineTo(x, y0 - 60 - r() * 160); c.lineTo(x + 60 + r() * 40, y0 + 20); } if (kind === 'volcano' && layer === 0) { c.lineTo(w * .62, y0); c.lineTo(w * .7, y0 - 280); c.lineTo(w * .76, y0 - 280); c.lineTo(w * .86, y0); } break;
      case 'city': case 'stands': for (let x = -300; x <= w + 300;) { const bw = 50 + r() * 90, bh = kind === 'stands' ? 120 + layer * 40 : 80 + r() * (layer ? 160 : 300); c.lineTo(x, y0 + 120 - bh); c.lineTo(x + bw, y0 + 120 - bh); x += bw; } break;
      case 'pines': for (let x = -300; x <= w + 300; x += 34 + r() * 30) { const th2 = 120 + r() * 170; c.lineTo(x, y0 + 80); c.lineTo(x + 22, y0 + 80 - th2); c.lineTo(x + 44, y0 + 80); } break;
      case 'stalactites': c.lineTo(-300, -50); for (let x = -300; x <= w + 300; x += 50 + r() * 60) { c.lineTo(x, -50); c.lineTo(x + 25, 60 + r() * (layer ? 120 : 220)); c.lineTo(x + 50, -50); } c.lineTo(w + 300, -50); break;
      case 'graves': for (let x = -300; x <= w + 300; x += 20) { const g = r(); if (g < .12) { c.lineTo(x, y0 + 90); c.lineTo(x, y0 + 40); c.arc(x + 18, y0 + 40, 18, Math.PI, 0); c.lineTo(x + 36, y0 + 90); x += 36; } else if (g < .17) { c.lineTo(x, y0 + 90); c.lineTo(x + 6, y0 - 150); c.lineTo(x + 12, y0 + 90); } else c.lineTo(x, y0 + 90 + Math.sin(x / 90) * 10); } break;
      case 'sea': for (let x = -300; x <= w + 300; x += 40) c.lineTo(x, y0 + 160 + Math.sin(x / 70 + G.time * (layer + 1)) * 6); break;
      case 'mesa': for (let x = -300; x <= w + 300;) { const mw = 150 + r() * 260, mh = 80 + r() * 160; c.lineTo(x, y0 + 60); c.lineTo(x + 30, y0 + 60 - mh); c.lineTo(x + mw - 30, y0 + 60 - mh); c.lineTo(x + mw, y0 + 60); x += mw + r() * 120; } break;
      case 'dunes': for (let x = -300; x <= w + 300; x += 30) c.lineTo(x, y0 + 40 - Math.sin(x / (260 + layer * 90) + layer) * 70 - Math.sin(x / 97) * 12); break;
      default: for (let x = -300; x <= w + 300; x += 30) c.lineTo(x, y0 - Math.sin(x / 230 + layer * 2) * 80 - Math.sin(x / 83) * 25);
    }
    c.lineTo(w + 300, h + 50); c.closePath(); c.fill();
  }
}
function drawDeco(c, th, painted) {
  const m = G.map, w = m.w, t = G.time || performance.now() / 1000;
  const r = seeded(42);
  c.save();
  switch (painted && !['embers', 'snow', 'petals', 'rain'].includes(th.deco) ? 'none' : th.deco) {
    case 'clouds': for (let i = 0; i < 7; i++) {
      const x = ((r() * w + t * (10 + i * 3)) % (w + 400)) - 200, y = 80 + r() * 250, k = .7 + r() * .6;
      for (const [col, dy] of [['#c9dcef', 8], ['#ffffffee', 0]]) { c.fillStyle = col; c.beginPath(); c.arc(x, y + dy, 40 * k, 0, TAU); c.arc(x + 40 * k, y - 15 * k + dy, 50 * k, 0, TAU); c.arc(x + 85 * k, y + dy, 38 * k, 0, TAU); c.fill(); }
    } break;
    case 'hills': break;
    case 'stars': case 'grid':
      c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { c.globalAlpha = .3 + .7 * Math.abs(Math.sin(t + i)); c.fillRect(r() * w, r() * m.h * .7, 2, 2); }
      c.globalAlpha = 1;
      if (th.deco === 'grid') { c.strokeStyle = '#ff2bd633'; c.lineWidth = 2; for (let x = -200; x < w + 200; x += 80) { c.beginPath(); c.moveTo(x, m.h); c.lineTo(w / 2 + (x - w / 2) * .3, m.h * .45); c.stroke(); } for (let i = 0; i < 8; i++) { const y = m.h * .45 + Math.pow(i / 8, 2) * m.h * .55; c.beginPath(); c.moveTo(-200, y); c.lineTo(w + 200, y); c.stroke(); } }
      break;
    case 'embers': for (let i = 0; i < 40; i++) { const x = r() * w, y = m.h - ((t * 40 * (0.5 + r()) + r() * m.h) % m.h); c.fillStyle = '#ff7a2a'; c.globalAlpha = .6; c.fillRect(x, y, 3, 3); } break;
    case 'snow': case 'petals': for (let i = 0; i < 60; i++) { const x = (r() * w + Math.sin(t + i) * 30), y = ((t * 30 * (0.5 + r()) + r() * m.h) % m.h); c.fillStyle = th.deco === 'snow' ? '#fff' : '#ff9cc2'; c.globalAlpha = .8; c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); } break;
    case 'rain': c.strokeStyle = '#aac4'; c.lineWidth = 2; for (let i = 0; i < 80; i++) { const x = r() * w, y = ((t * 600 + r() * m.h) % m.h); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y + 20); c.stroke(); } if (Math.sin(t * 1.3) > .995) { c.fillStyle = '#fff3'; c.fillRect(-500, -500, w + 1000, m.h + 1000); } break;
    case 'trees': break;
    case 'crowd': for (let i = 0; i < 160; i++) { c.fillStyle = `hsl(${r() * 360},50%,${40 + r() * 30}%)`; c.beginPath(); c.arc(r() * w, 60 + r() * 220 + Math.sin(t * 6 + i) * 3, 8, 0, TAU); c.fill(); } break;
  }
  c.restore();
}
function drawLiquids(c, back) {
  const t = G.time;
  for (const l of G.liquids) {
    const lava = l.t === 'lava';
    c.globalAlpha = back ? 1 : (lava ? .85 : .55);
    if (back && !lava) { c.fillStyle = '#0a3050'; c.fillRect(l.x, l.y + 20, l.w, l.h); continue; }
    if (back) continue;
    c.fillStyle = lava ? '#ff5a1f' : '#2f8be0';
    c.beginPath(); c.moveTo(l.x, l.y + l.h + 300);
    for (let x = l.x; x <= l.x + l.w; x += 20) c.lineTo(x, l.y + Math.sin(x / 40 + t * 3) * 5);
    c.lineTo(l.x + l.w, l.y + l.h + 300); c.fill();
    c.fillStyle = lava ? '#ffd34b' : '#bfe6ff'; c.globalAlpha = .6;
    for (let x = l.x; x < l.x + l.w; x += 20) c.fillRect(x, l.y + Math.sin(x / 40 + t * 3) * 5 - 2, 12, 4);
  }
  c.globalAlpha = 1;
}
function drawBlocks(c, th) {
  const t = G.time;
  for (const b of G.blocks) {
    if (b.dead) continue;
    switch (b.t) {
      case 'solid': case 'move': case 'relic': case 'falling':
        drawPlatform(c, b, th);
        if (b.t === 'move') { c.fillStyle = '#ffd34b'; for (let x = b.x + 8; x < b.x + b.w - 8; x += 24) c.fillRect(x, b.y + b.h - 5, 12, 3); }
        break;
      case 'ice':
        c.fillStyle = '#a5dcff'; c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = '#fff'; c.fillRect(b.x, b.y, b.w, 5);
        c.strokeStyle = '#ffffff88'; c.lineWidth = 2; for (let x = b.x + 20; x < b.x + b.w; x += 60) { c.beginPath(); c.moveTo(x, b.y + 8); c.lineTo(x + 15, b.y + Math.min(b.h, 22)); c.stroke(); }
        break;
      case 'jump':
        c.fillStyle = '#2d8a3d'; c.fillRect(b.x, b.y + b.h * .4, b.w, b.h * .6); c.fillStyle = '#5f5'; c.fillRect(b.x, b.y, b.w, 8);
        c.strokeStyle = '#cfc'; c.lineWidth = 3; c.beginPath(); for (let x = b.x + 10; x < b.x + b.w - 5; x += 14) { c.moveTo(x, b.y + 8); c.lineTo(x + 7, b.y + b.h * .4); } c.stroke();
        break;
      case 'lava': c.fillStyle = '#ff5a1f'; c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = '#ffd34b'; c.fillRect(b.x, b.y, b.w, 4 + Math.sin(t * 5) * 2); break;
      case 'spike':
        c.fillStyle = '#555'; c.fillRect(b.x, b.y + b.h * .6, b.w, b.h * .4); c.fillStyle = '#ddd';
        c.beginPath(); const up = b.y > 200 || b.h < 25; const n = Math.max(1, Math.round(b.w / 14));
        for (let i = 0; i < n; i++) { const x = b.x + i * b.w / n; if (up) { c.moveTo(x, b.y + b.h); c.lineTo(x + b.w / n / 2, b.y); c.lineTo(x + b.w / n, b.y + b.h); } else { c.moveTo(x, b.y); c.lineTo(x + b.w / n / 2, b.y + b.h); c.lineTo(x + b.w / n, b.y); } }
        c.fill(); break;
      case 'crate':
        if (Art.rect(c, 'obj-crate', b.x, b.y, b.w, b.h)) { if (b.hp < 40) { c.strokeStyle = '#1a0e05'; c.lineWidth = 3; c.beginPath(); c.moveTo(b.x + 10, b.y + 6); c.lineTo(b.x + 25, b.y + 30); c.lineTo(b.x + 18, b.y + 42); c.stroke(); } break; }
        c.fillStyle = '#b8864b'; c.fillRect(b.x, b.y, b.w, b.h); c.strokeStyle = '#6b4a22'; c.lineWidth = 4; c.strokeRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
        c.beginPath(); c.moveTo(b.x + 4, b.y + 4); c.lineTo(b.x + b.w - 4, b.y + b.h - 4); c.moveTo(b.x + b.w - 4, b.y + 4); c.lineTo(b.x + 4, b.y + b.h - 4); c.stroke();
        if (b.hp < 40) { c.strokeStyle = '#3218'; c.lineWidth = 2; c.beginPath(); c.moveTo(b.x + 10, b.y + 6); c.lineTo(b.x + 25, b.y + 30); c.stroke(); }
        break;
      case 'laser': {
        const vert = b.h > b.w; c.fillStyle = '#444';
        if (vert) { c.fillRect(b.x - 8, b.y - 14, b.w + 16, 14); c.fillRect(b.x - 8, b.y + b.h, b.w + 16, 14); } else { c.fillRect(b.x - 14, b.y - 8, 14, b.h + 16); c.fillRect(b.x + b.w, b.y - 8, 14, b.h + 16); }
        if (b.on) { c.fillStyle = '#ff2b4b'; c.shadowColor = '#f00'; c.shadowBlur = 20; c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = '#fff'; c.fillRect(b.x + (vert ? b.w / 3 : 0), b.y + (vert ? 0 : b.h / 3), vert ? b.w / 3 : b.w, vert ? b.h : b.h / 3); c.shadowBlur = 0; }
        else if (b.warn) { c.fillStyle = '#ff2b4b55'; c.fillRect(b.x + b.w / 3, b.y, Math.max(2, b.w / 3), b.h); }
        break;
      }
      case 'portal': {
        const col = ['#f80', '#38f', '#4d4', '#c5f', '#ff4'][(b.id || 0) % 5];
        c.save(); c.translate(b.x + b.w / 2, b.y + b.h / 2); c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 18;
        for (let i = 0; i < 3; i++) { c.lineWidth = 4 - i; c.beginPath(); c.ellipse(0, 0, b.w / 2 - i * 5, b.h / 2 - i * 6, 0, t * 3 + i, t * 3 + i + 5); c.stroke(); }
        c.restore(); break;
      }
      case 'arrow': {
        c.fillStyle = '#3b3'; c.fillRect(b.x, b.y, b.w, b.h); c.save(); c.translate(b.x + b.w / 2, b.y + b.h / 2); c.rotate(b.ang || 0);
        c.fillStyle = '#efe'; for (let i = -1; i <= 1; i++) { const o = i * 30 + ((t * 60) % 30); c.beginPath(); c.moveTo(o - 8, -6); c.lineTo(o + 4, 0); c.lineTo(o - 8, 6); c.fill(); }
        c.restore(); break;
      }
      case 'brake': c.fillStyle = '#c33'; c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = '#fff'; for (let x = b.x; x < b.x + b.w; x += 20) c.fillRect(x, b.y, 10, b.h); break;
      case 'finish': for (let y = b.y; y < b.y + b.h; y += 10) for (let i = 0; i < 2; i++) { c.fillStyle = ((y / 10 + i) % 2) ? '#000' : '#fff'; c.fillRect(b.x + i * 5, y, 5, 10); } break;
      case 'dot': if (Editor.active) { c.fillStyle = '#f22'; c.beginPath(); c.arc(b.x, b.y, 10, 0, TAU); c.fill(); } break;
    }
  }
}
const CAP = { sky: 'grass', forest: 'grass', sakura: 'petal', graveyard: 'moss', ice: 'snow', ocean: 'sand', desert: 'sand', neon: 'neon', lava: 'magma', stadium: 'line' };
function drawPlatform(c, b, th) {
  const relic = b.t === 'relic' || b.t === 'falling', body = relic ? (b.col || '#8a6') : th.block, top = relic ? '#ffffff55' : th.top;
  const r = Math.min(7, b.h / 2, b.w / 2), wall = b.wall || b.h > b.w * 2;
  c.fillStyle = '#00000033'; c.beginPath(); c.roundRect(b.x + 5, b.y + 7, b.w, b.h, r); c.fill();            // Schlagschatten
  const tiled = !relic && Art.tile(c, 'tile-' + th.key, b.x, b.y, b.w, b.h, 128);
  if (!tiled) {
    c.fillStyle = body; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, r); c.fill();
    const n = Math.min(40, Math.floor(b.w * b.h / 1500));                                                       // Steine/Maserung
    for (let i = 0; i < n; i++) {
      const hx = hash1(b.x * 7 + b.y * 13 + i * 31), hy = hash1(b.y * 3 + i * 17 + b.w), sw = 10 + hash1(i * 5 + b.x) * 22;
      c.fillStyle = i % 3 ? '#00000020' : '#ffffff14'; c.beginPath(); c.roundRect(b.x + 4 + hx * (b.w - sw - 8), b.y + 10 + hy * Math.max(0, b.h - 18), sw, 5, 2.5); c.fill();
    }
  }
  const g = c.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, '#00000000'); g.addColorStop(1, '#00000059');
  c.fillStyle = g; c.fillRect(b.x, b.y, b.w, b.h);                                                              // unten dunkler
  c.strokeStyle = '#0000005e'; c.lineWidth = 2; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, r); c.stroke();
  if (wall) return;
  const style = relic ? 'rock' : (CAP[th.key] || 'rock'), ch = Math.min(9, b.h * .45);
  c.fillStyle = top; c.beginPath(); c.roundRect(b.x - 2, b.y - 2, b.w + 4, ch + 2, 4); c.fill();               // Oberkante
  c.fillStyle = '#00000030'; c.fillRect(b.x, b.y + ch, b.w, 2);
  c.fillStyle = '#ffffff45'; c.fillRect(b.x + 3, b.y - 1, b.w - 6, 2);
  const seed = b.x * 3.1 + b.y;
  switch (style) {
    case 'grass': case 'moss': case 'petal':
      c.fillStyle = style === 'moss' ? mixHex(top, '#203018', .3) : top; c.beginPath();
      for (let x = b.x; x < b.x + b.w - 4; x += 6) { const hh = 2 + hash1(seed + x) * 5; c.moveTo(x, b.y); c.lineTo(x + 2.5, b.y - hh); c.lineTo(x + 5, b.y); }
      c.fill();
      if (style !== 'grass') { c.fillStyle = style === 'petal' ? '#ffd6e6' : '#4f6b3e'; for (let x = b.x + 8; x < b.x + b.w - 8; x += 22) { const o = hash1(seed + x * 2) * 14; c.beginPath(); c.arc(x + o, b.y + ch + 3, 2.6, 0, TAU); c.fill(); } }
      break;
    case 'snow':
      c.fillStyle = '#ffffff'; for (let x = b.x + 6; x < b.x + b.w - 6; x += 16) { const rr = 2.5 + hash1(seed + x) * 3.5; c.beginPath(); c.arc(x, b.y + ch, rr, 0, Math.PI); c.fill(); }
      break;
    case 'sand':
      c.fillStyle = '#ffffff40'; for (let x = b.x + 4; x < b.x + b.w - 4; x += 9) { if (hash1(seed + x) < .5) c.fillRect(x, b.y + 2 + hash1(x) * (ch - 3), 2, 2); }
      break;
    case 'neon':
      c.save(); c.shadowColor = top; c.shadowBlur = 14; c.fillStyle = top; c.fillRect(b.x, b.y, b.w, 3); c.fillRect(b.x, b.y + b.h - 2, b.w, 2); c.restore();
      break;
    case 'magma':
      if (tiled) break;   // Textur hat schon Glutrisse
      c.fillStyle = '#ff9a3a'; for (let x = b.x + 10; x < b.x + b.w - 10; x += 34) { const o = hash1(seed + x) * 20; c.fillRect(x + o, b.y + ch + 4, 10, 2); c.fillRect(x + o + 8, b.y + ch + 6, 2, Math.min(10, b.h - ch - 8)); }
      break;
    case 'line':
      c.fillStyle = '#ffffff'; c.fillRect(b.x, b.y + 1, b.w, 2);
      break;
  }
}
function drawBase(c, b) {
  c.save(); c.translate(b.x, b.y);
  c.fillStyle = '#556'; c.fillRect(-35, -12, 70, 12);
  c.fillStyle = b.hp > 0 ? '#6ef' : '#555'; c.shadowColor = '#6ef'; c.shadowBlur = b.hp > 0 ? 20 : 0;
  c.beginPath(); c.moveTo(0, -110 + Math.sin(G.time * 2) * 4); c.lineTo(22, -60); c.lineTo(0, -14); c.lineTo(-22, -60); c.closePath(); c.fill(); c.shadowBlur = 0;
  c.fillStyle = '#000a'; c.fillRect(-40, -135, 80, 9); c.fillStyle = '#6ef'; c.fillRect(-40, -135, 80 * Math.max(0, b.hp / b.max), 9);
  c.restore();
}
function drawBall(c, b) {
  c.save(); c.translate(b.x, b.y); c.rotate(b.spin || 0);
  c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, b.r, 0, TAU); c.fill();
  c.fillStyle = '#222'; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; c.beginPath(); c.arc(Math.cos(a) * b.r * .6, Math.sin(a) * b.r * .6, b.r * .22, 0, TAU); c.fill(); }
  if (b.spiky) { c.fillStyle = '#c33'; for (let i = 0; i < 10; i++) { const a = i * TAU / 10; c.beginPath(); c.moveTo(Math.cos(a - .15) * b.r, Math.sin(a - .15) * b.r); c.lineTo(Math.cos(a) * (b.r + 12), Math.sin(a) * (b.r + 12)); c.lineTo(Math.cos(a + .15) * b.r, Math.sin(a + .15) * b.r); c.fill(); } }
  c.restore();
}
function drawOcto(c) {
  const o = G.octo; if (!o || o.state === 'idle' || o.state === 'warn') return;
  const water = G.liquids.find(l => l.t === 'water'); if (!water) return;
  const h = o.h; c.save(); c.lineCap = 'round';
  const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push([o.x + Math.sin(k * 4 + G.time * 6) * 25 * k, water.y + 40 - h * k]); }
  for (let pass = 0; pass < 2; pass++) {
    c.strokeStyle = pass ? '#c068d8' : '#7a2f8f'; c.lineWidth = pass ? 26 : 34;
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke();
  }
  c.fillStyle = '#f5d0ff'; for (let i = 2; i < 12; i += 2) { c.beginPath(); c.arc(pts[i][0] + 9, pts[i][1], 5, 0, TAU); c.fill(); }
  c.restore();
}

/* ===== Stickman ===== */
function drawFighter(c, f) {
  const P = f.pts, s = f.s, st = f.st || {};
  c.save();
  if (!f.alive) c.globalAlpha = Math.max(0, .85 - (f.deadT || 0) * .12);
  else if (st.untouch > 0) c.globalAlpha = .4 + .2 * Math.sin(G.time * 30);
  const flash = f.alive && (f.flashT || 0) > 0;
  const col = flash ? '#ffffff' : st.freeze > 0 ? '#9df' : f.color;
  const master = f.mastery && f.mastery[0] && f.weapons[0];
  const OL = f.zombie ? '#141d0e' : '#14122a', ow = 3.4;
  if (f.alive) groundShadow(c, f);
  const limbs = () => { c.beginPath(); for (const [a, b] of BONES) { if (a === 0 || (a === 1 && b === 2)) continue; c.moveTo(P[a].x, P[a].y); c.lineTo(P[b].x, P[b].y); } c.moveTo(P[0].x, P[0].y); c.lineTo(P[1].x, P[1].y); };
  const torso = () => { c.beginPath(); c.moveTo(P[1].x, P[1].y); c.lineTo(P[2].x, P[2].y); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  // Umriss (mit Leuchten für Meister/Boss), dann Farbe
  if (master && f.alive) { c.shadowColor = f.weapons[0].color; c.shadowBlur = 14; }
  if (st.grow > 0 || f.isBoss) { c.shadowColor = f.isBoss ? '#f33' : '#ff0'; c.shadowBlur = 12; }
  c.strokeStyle = OL; c.lineWidth = 5.5 * s + ow; limbs(); c.stroke(); c.lineWidth = 7.5 * s + ow; torso(); c.stroke();
  c.fillStyle = OL; c.beginPath(); c.arc(P[0].x, P[0].y, 10.5 * s + ow / 2, 0, TAU); c.fill(); c.shadowBlur = 0;
  c.strokeStyle = col; c.lineWidth = 5.5 * s; limbs(); c.stroke(); c.lineWidth = 7.5 * s; torso(); c.stroke();
  if (f.zombie) drawRags(c, f, s);
  // Kopf
  const hx = P[0].x, hy = P[0].y, d = f.dir;
  c.fillStyle = flash ? '#fff' : st.freeze > 0 ? '#9df' : (f.color2 || col); c.beginPath(); c.arc(hx, hy, 10.5 * s, 0, TAU); c.fill();
  c.fillStyle = '#ffffff33'; c.beginPath(); c.arc(hx - 3.5 * s, hy - 4 * s, 4.2 * s, 0, TAU); c.fill();
  if (!f.alive) { c.strokeStyle = '#111'; c.lineWidth = 1.5 * s; const ex = hx + d * 4 * s, ey = hy - 2 * s; c.beginPath(); c.moveTo(ex - 2.5 * s, ey - 2.5 * s); c.lineTo(ex + 2.5 * s, ey + 2.5 * s); c.moveTo(ex + 2.5 * s, ey - 2.5 * s); c.lineTo(ex - 2.5 * s, ey + 2.5 * s); c.stroke(); }
  else if (f.zombie) {
    c.strokeStyle = '#2b3a20'; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(hx - 7 * s, hy - 6 * s); c.lineTo(hx + 2 * s, hy - 8.5 * s); for (let i = 0; i < 4; i++) { const sx = hx - 6 * s + i * 2.4 * s; c.moveTo(sx, hy - 8.5 * s); c.lineTo(sx + .6 * s, hy - 5.5 * s); } c.stroke();
    c.save(); c.shadowColor = '#ff3030'; c.shadowBlur = 10; c.fillStyle = '#ffe04a'; c.beginPath(); c.arc(hx + d * 4.5 * s, hy - 1.5 * s, 2.8 * s, 0, TAU); c.fill(); c.fillStyle = '#ff3030'; c.beginPath(); c.arc(hx + d * 4.8 * s, hy - 1.5 * s, 1.3 * s, 0, TAU); c.fill(); c.restore();
    c.fillStyle = '#1b1410'; c.beginPath(); c.arc(hx - d * 1 * s, hy - 1 * s, 1.8 * s, 0, TAU); c.fill();
    c.fillStyle = '#2a1414'; c.beginPath(); c.roundRect(hx + d * 1 * s - 3.5 * s, hy + 3.5 * s, 7 * s, 3.5 * s, 1.5 * s); c.fill();
    c.fillStyle = '#efe6c8'; c.fillRect(hx + d * 1 * s - 2.5 * s, hy + 3.5 * s, 1.6 * s, 1.6 * s); c.fillRect(hx + d * 1 * s + .8 * s, hy + 3.5 * s, 1.6 * s, 1.6 * s);
  } else {
    const ex = hx + d * 4.2 * s, ey = hy - 1.5 * s;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex, ey, 3.1 * s, 0, TAU); c.fill();
    c.fillStyle = '#111'; c.beginPath(); c.arc(ex + d * .9 * s, ey, 1.7 * s, 0, TAU); c.fill();
  }
  drawHat(c, f.hat, P[0].x, P[0].y, s, f.dir);
  if (f.alive) for (let i = 0; i < 2; i++) drawWeapon(c, f, i);
  if (f.alive && f.shielding) {
    const hits = f.shieldHits == null ? 3 : f.shieldHits;
    const sc = hex6(f.shieldFlash > 0 ? '#ffffff' : (master ? f.weapons[0].color : (hits >= 3 ? '#7fd8ff' : hits === 2 ? '#ffd34b' : '#ff6b6b'))), r = (26 + hits * 8) * s;
    const g = c.createRadialGradient(P[1].x, P[1].y, r * .3, P[1].x, P[1].y, r); g.addColorStop(0, sc + '00'); g.addColorStop(1, sc + 'aa');
    c.fillStyle = g; c.beginPath(); c.arc(P[1].x, P[1].y + 4 * s, r, 0, TAU); c.fill();
    c.strokeStyle = sc; c.lineWidth = 2; c.beginPath(); c.arc(P[1].x, P[1].y + 4 * s, r, 0, TAU); c.stroke();
    if (master) { c.save(); c.translate(P[1].x, P[1].y + 4 * s); c.rotate(G.time * 2); c.strokeStyle = '#fff'; c.setLineDash([6, 10]); c.beginPath(); c.arc(0, 0, r * .8, 0, TAU); c.stroke(); c.restore(); }
  }
  if (f.alive && f.bubble > 0) { c.strokeStyle = '#9ef'; c.lineWidth = 2 + f.bubble; c.globalAlpha = .6; c.beginPath(); c.arc(P[1].x, P[1].y, 46 * s, 0, TAU); c.stroke(); c.globalAlpha = 1; }
  if (f.alive && st.freeze > 0) { c.fillStyle = '#bdf6'; c.strokeStyle = '#fff'; c.lineWidth = 2; const bx = f.box(); c.fillRect(bx.l - 8, bx.t - 6, bx.r - bx.l + 16, bx.b - bx.t + 8); c.strokeRect(bx.l - 8, bx.t - 6, bx.r - bx.l + 16, bx.b - bx.t + 8); }
  if (f.alive && st.stun > 0) { c.fillStyle = '#ff4'; for (let i = 0; i < 3; i++) { const a = G.time * 6 + i * TAU / 3; c.beginPath(); c.arc(P[0].x + Math.cos(a) * 16 * s, P[0].y - 18 * s + Math.sin(a) * 5, 3.5 * s, 0, TAU); c.fill(); } }
  if (f.alive && st.float > 0 && st.stun > 0) { c.strokeStyle = '#bdf'; c.lineWidth = 3; c.beginPath(); c.arc(P[1].x, P[1].y, 55 * s, 0, TAU); c.stroke(); }
  if (f.alive && f.charging && f.charge > .1) { c.fillStyle = '#000a'; c.fillRect(f.x - 20, P[0].y - 38 * s, 40, 5); c.fillStyle = '#ffd34b'; c.fillRect(f.x - 20, P[0].y - 38 * s, 40 * f.charge, 5); }
  c.restore();
  if (f.alive) drawOverhead(c, f);
}
/* Schatten auf dem Boden unter dem Kämpfer (verblasst mit der Höhe) */
function groundShadow(c, f) {
  const foot = f.y + 36 * f.s; let gy = Infinity;
  for (const b of G.blocks) {
    if (b.dead || b.t === 'laser' || b.t === 'portal' || b.t === 'dot' || b.t === 'finish') continue;
    if (f.x >= b.x && f.x <= b.x + b.w && b.y >= foot - 6 && b.y < gy) gy = b.y;
  }
  const dist = gy - foot; if (!isFinite(gy) || dist > 420) return;
  const k = 1 - dist / 420; c.fillStyle = `rgba(0,0,0,${(.32 * k).toFixed(3)})`;
  c.beginPath(); c.ellipse(f.x, gy + 1, 20 * f.s * (.5 + .5 * k), 4.5 * f.s * (.5 + .5 * k), 0, 0, TAU); c.fill();
}
/* Zombie: zerrissenes Hemd und Hosenfetzen */
function drawRags(c, f, s) {
  const P = f.pts, a = P[1], b = P[2], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const w1 = 7.5 * s, w2 = 8 * s, ex = b.x + dx / L * 3 * s, ey = b.y + dy / L * 3 * s;
  c.fillStyle = '#5a4b66'; c.strokeStyle = '#1d1622'; c.lineWidth = 1.5 * s;
  c.beginPath(); c.moveTo(a.x + nx * w1, a.y + ny * w1); c.lineTo(a.x - nx * w1, a.y - ny * w1);
  for (let i = 0; i <= 4; i++) { const t = i / 4, j = i % 2 ? 4 * s : 0; c.lineTo(ex - nx * w2 + nx * 2 * w2 * t + dx / L * j, ey - ny * w2 + ny * 2 * w2 * t + dy / L * j - j); }
  c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#3d2f2a'; c.beginPath(); c.arc(a.x + nx * 2 * s + dx * .45, a.y + ny * 2 * s + dy * .45, 2 * s, 0, TAU); c.fill();   // Loch
  c.strokeStyle = '#4a3d55'; c.lineWidth = 6.5 * s;                                                                            // Hosenfetzen
  for (const [k, ft] of [[7, 8], [9, 10]]) { c.beginPath(); c.moveTo(P[2].x, P[2].y); c.lineTo(lerp(P[k].x, P[ft].x, .3), lerp(P[k].y, P[ft].y, .3)); c.stroke(); }
}
/* Über dem Kopf: Name (Spieler) und – nur nach einem Treffer – die HP */
function drawOverhead(c, f) {
  const P = f.pts, s = f.s; let ty = P[0].y - 24 * s - (f.hat !== 'none' ? 12 * s : 0);
  c.save(); c.textAlign = 'center';
  const showHp = (f.hpShowT || 0) > 0 && !(G.mode && G.mode.demo);
  if (showHp) {
    const a = Math.min(1, f.hpShowT * 2); c.globalAlpha = a;
    const w = f.isBoss ? 96 : 54, h = 9, x = f.x - w / 2, y = ty - 10;
    if (G.rules.noHP) {
      c.font = '900 17px Arial Black, sans-serif'; c.lineWidth = 4; c.strokeStyle = '#14122a';
      const txt = Math.round(f.dmgPct) + '%'; c.strokeText(txt, f.x, y + 9); c.fillStyle = f.dmgPct > 100 ? '#ff5b5b' : '#fff'; c.fillText(txt, f.x, y + 9);
    } else {
      const hp = clamp(f.hp / f.maxHp, 0, 1);
      c.fillStyle = '#14122a'; c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, h + 4, 5); c.fill();
      c.fillStyle = hp > .5 ? '#4bdc6a' : hp > .25 ? '#ffd34b' : '#ff4b4b'; c.beginPath(); c.roundRect(x, y, Math.max(2, w * hp), h, 3); c.fill();
      c.font = '900 12px Arial Black, sans-serif'; c.lineWidth = 3; c.strokeStyle = '#14122a'; c.textAlign = 'left';
      const txt = Math.max(0, Math.ceil(f.hp)) + ''; c.strokeText(txt, x + w + 5, y + 9); c.fillStyle = '#fff'; c.fillText(txt, x + w + 5, y + 9); c.textAlign = 'center';
    }
    c.globalAlpha = 1; ty -= 18;
  }
  if (f.human || f.lanId != null || f.mine) {
    c.font = '900 14px Arial Black, sans-serif'; c.lineWidth = 4; c.strokeStyle = '#14122a';
    const label = f.tag || f.name; c.strokeText(label, f.x, ty); c.fillStyle = TEAM_COLORS[f.team] || f.color; c.fillText(label, f.x, ty);
    c.beginPath(); c.moveTo(f.x - 6, ty + 4); c.lineTo(f.x + 6, ty + 4); c.lineTo(f.x, ty + 10); c.fill();
  }
  c.restore();
}
function drawWeapon(c, f, i) {
  const w = f.weapons[i]; if (!w) return;
  const h = f.pts[(f.hands || [6, 4])[i]], s = f.s, ang = f.wAng[i], melee = w.attack.t === 'melee';
  const L = melee ? w.attack.reach * s : 32 * s;
  const sw = f.swing && f.swing[i];
  if (sw && w.attack.arc >= 1) {
    c.save(); c.globalAlpha = .25; c.strokeStyle = (f.mastery && f.mastery[i]) ? w.color : '#fff'; c.lineWidth = 10 * s;
    const sd = sw.side * f.dir, a0 = f.aim - sd * w.attack.arc / 2;
    c.beginPath(); c.arc(h.x, h.y, L * .8, Math.min(a0, ang), Math.max(a0, ang)); c.stroke(); c.restore();
  }
  c.save(); c.translate(h.x, h.y); c.rotate(ang);
  if (Math.cos(ang) < 0) c.scale(1, -1);
  if (f.mastery && f.mastery[i]) { c.shadowColor = w.color; c.shadowBlur = 16; }
  drawLook(c, w.look, w.color, L, s);
  c.restore();
  if ((f.wLv && f.wLv[i] >= 5) && Math.random() < .3) burst(h.x + Math.cos(ang) * L, h.y + Math.sin(ang) * L, '#ff7a1a', 1, 50, 5, .4, -150);
}
function drawLook(c, look, col, L, s) {
  const lw = n => { c.lineWidth = n * s; };
  const line = (x1, y1, x2, y2, cl, wd) => { c.strokeStyle = cl; lw(wd); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  const circ = (x, y, r, cl) => { c.fillStyle = cl; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
  const poly = (cl, ...p) => { c.fillStyle = cl; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  const S = s, wood = '#6b4422', dark = '#333';
  c.lineCap = 'round';
  switch (look) {
    case 'blade': line(-6 * S, 0, 8 * S, 0, wood, 4); line(8 * S, -7 * S, 8 * S, 7 * S, '#c9a227', 3); poly(col, 8 * S, -3 * S, L - 9 * S, -3 * S, L, 0, L - 9 * S, 3 * S, 8 * S, 3 * S); break;
    case 'katana': line(-8 * S, 0, 8 * S, 0, '#222', 4); circ(8 * S, 0, 4 * S, '#c9a227'); c.strokeStyle = col; lw(3.5); c.beginPath(); c.moveTo(9 * S, 0); c.quadraticCurveTo(L * .6, -4 * S, L, -7 * S); c.stroke(); break;
    case 'dblade': line(-L * .5, 0, L * .5, 0, '#ccc', 3); c.shadowColor = col; c.shadowBlur = 12; line(6 * S, 0, L, 0, col, 4.5); line(-6 * S, 0, -L * .6, 0, col, 4.5); line(6 * S, 0, L, 0, '#fff', 1.5); c.shadowBlur = 0; break;
    case 'rapier': line(-6 * S, 0, 6 * S, 0, '#555', 3); c.strokeStyle = '#c9a227'; lw(2); c.beginPath(); c.arc(6 * S, 0, 6 * S, -1.5, 1.5); c.stroke(); line(6 * S, 0, L, 0, col, 2); break;
    case 'scythe': line(-14 * S, 0, L, 0, wood, 3.5); c.fillStyle = col; c.beginPath(); c.moveTo(L, 0); c.quadraticCurveTo(L - 10 * S, -30 * S, L - 42 * S, -30 * S); c.quadraticCurveTo(L - 18 * S, -18 * S, L - 4 * S, 0); c.fill(); break;
    case 'axe': case 'baxe': line(-8 * S, 0, L, 0, wood, 4); poly(col, L - 22 * S, -3 * S, L - 6 * S, -18 * S, L, -4 * S, L, 4 * S, L - 6 * S, 18 * S, L - 22 * S, 3 * S); if (look === 'baxe') poly(col, L - 22 * S, 0, L - 34 * S, -12 * S, L - 34 * S, 12 * S); break;
    case 'hammer': line(-6 * S, 0, L - 10 * S, 0, wood, 4); c.fillStyle = col; c.fillRect(L - 18 * S, -14 * S, 18 * S, 28 * S); c.fillStyle = '#666'; c.fillRect(L - 18 * S, -14 * S, 4 * S, 28 * S); break;
    case 'pick': line(-6 * S, 0, L, 0, wood, 4); c.strokeStyle = col; lw(5); c.beginPath(); c.moveTo(L - 4 * S, -22 * S); c.quadraticCurveTo(L + 6 * S, 0, L - 4 * S, 22 * S); c.stroke(); break;
    case 'spear': case 'lance': case 'trident': case 'flance':
      line(-20 * S, 0, L - 12 * S, 0, look === 'lance' ? '#99a' : wood, look === 'lance' ? 6 : 3.5);
      if (look === 'trident') { poly(col, L - 14 * S, -2 * S, L, 0, L - 14 * S, 2 * S); line(L - 14 * S, -9 * S, L - 14 * S, 9 * S, col, 3); line(L - 14 * S, -9 * S, L - 2 * S, -9 * S, col, 3); line(L - 14 * S, 9 * S, L - 2 * S, 9 * S, col, 3); }
      else if (look === 'lance') poly(col, L - 50 * S, -8 * S, L, 0, L - 50 * S, 8 * S);
      else if (look === 'flance') { c.shadowColor = '#f60'; c.shadowBlur = 18; poly('#ffb020', L - 40 * S, -8 * S, L, 0, L - 40 * S, 8 * S); poly('#f40', L - 30 * S, -4 * S, L - 4 * S, 0, L - 30 * S, 4 * S); c.shadowBlur = 0; }
      else poly(col, L - 16 * S, -6 * S, L + 2 * S, 0, L - 16 * S, 6 * S);
      break;
    case 'staff': line(-L * .4, 0, L, 0, col, 4); circ(L, 0, 4 * S, '#c9a227'); circ(-L * .4, 0, 4 * S, '#c9a227'); break;
    case 'dagger': line(-4 * S, 0, 5 * S, 0, '#333', 4); line(5 * S, -5 * S, 5 * S, 5 * S, '#999', 2); poly(col, 5 * S, -3 * S, L, 0, 5 * S, 3 * S); break;
    case 'nunchuck': line(0, 0, L * .45, 0, col, 4); line(L * .45, 0, L * .55, 6 * S, '#999', 1.5); line(L * .55, 6 * S, L, 6 * S + Math.sin(G.time * 20) * 8 * S, col, 4); break;
    case 'glove': circ(6 * S, 0, 10 * S, col); circ(9 * S, -5 * S, 5 * S, '#fff3'); c.fillStyle = '#fff'; c.fillRect(-4 * S, -6 * S, 4 * S, 12 * S); break;
    case 'gauntlet': c.fillStyle = col; c.fillRect(-6 * S, -8 * S, 18 * S, 16 * S); c.fillStyle = '#667'; c.fillRect(8 * S, -8 * S, 6 * S, 16 * S); break;
    case 'claw': for (const o of [-4, 0, 4]) line(0, o * S, 10 * S, o * 1.5 * S, col, 2.5); break;
    case 'shield': c.fillStyle = col; c.beginPath(); c.ellipse(6 * S, 0, 7 * S, 20 * S, 0, 0, TAU); c.fill(); c.strokeStyle = '#c9a227'; lw(3); c.stroke(); circ(6 * S, 0, 4 * S, '#c9a227'); break;
    case 'saw': line(0, 0, L - 14 * S, 0, '#666', 4); c.save(); c.translate(L - 14 * S, 0); c.rotate(G.time * 25); c.fillStyle = col; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, r = i % 2 ? 11 * S : 15 * S; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); circ(0, 0, 3 * S, '#333'); c.restore(); break;
    case 'flail': line(-6 * S, 0, 14 * S, 0, wood, 4); c.strokeStyle = '#999'; lw(1.5); c.beginPath(); c.moveTo(14 * S, 0); c.quadraticCurveTo(L * .6, 10 * S, L - 10 * S, 0); c.stroke(); circ(L - 10 * S, 0, 9 * S, col); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; line(L - 10 * S, 0, L - 10 * S + Math.cos(a) * 14 * S, Math.sin(a) * 14 * S, col, 2); } break;
    case 'lsword': line(-8 * S, 0, 6 * S, 0, '#888', 5); c.shadowColor = col; c.shadowBlur = 18; line(6 * S, 0, L, 0, col, 6); line(6 * S, 0, L, 0, '#fff', 2); c.shadowBlur = 0; break;
    case 'yoyo': c.strokeStyle = '#fff8'; lw(1); c.beginPath(); c.moveTo(0, 0); c.lineTo(L * .3, 0); c.stroke(); circ(L * .3, 0, 8 * S, col); circ(L * .3, 0, 3 * S, '#fff'); break;
    case 'boot': c.fillStyle = col; c.fillRect(-2 * S, -7 * S, 12 * S, 14 * S); c.fillRect(6 * S, -7 * S, 10 * S, 8 * S); c.fillStyle = '#222'; c.fillRect(-2 * S, 5 * S, 18 * S, 3 * S); break;
    case 'icecream': line(-4 * S, 0, 6 * S, 0, '#a77', 3); poly('#e0b070', 4 * S, -7 * S, 4 * S, 7 * S, 24 * S, 0); circ(28 * S, 0, 8 * S, col); circ(36 * S, -3 * S, 6 * S, '#8ef'); break;
    case 'lollipop': line(-4 * S, 0, L - 12 * S, 0, '#fff', 3); circ(L - 4 * S, 0, 12 * S, col); c.strokeStyle = '#fff'; lw(2); c.beginPath(); for (let a = 0; a < 12; a += .4) c.lineTo(L - 4 * S + Math.cos(a) * a * .9 * S, Math.sin(a) * a * .9 * S); c.stroke(); break;
    case 'bow': c.strokeStyle = col; lw(3); c.beginPath(); c.arc(-6 * S, 0, 20 * S, -1.2, 1.2); c.stroke(); line(Math.cos(1.2) * 20 * S - 6 * S, -Math.sin(1.2) * 20 * S, Math.cos(1.2) * 20 * S - 6 * S, Math.sin(1.2) * 20 * S, '#eee', 1); break;
    case 'crossbow': line(-8 * S, 0, 20 * S, 0, wood, 5); c.strokeStyle = col; lw(3); c.beginPath(); c.arc(4 * S, 0, 16 * S, -1.3, 1.3); c.stroke(); break;
    case 'rifle': c.fillStyle = col; c.fillRect(-10 * S, -3 * S, 46 * S, 6 * S); c.fillRect(-10 * S, 0, 8 * S, 9 * S); c.fillStyle = '#222'; c.fillRect(8 * S, -9 * S, 14 * S, 5 * S); break;
    case 'pistol': c.fillStyle = col; c.fillRect(0, -4 * S, 20 * S, 7 * S); c.fillRect(0, 0, 6 * S, 11 * S); break;
    case 'plasma': c.fillStyle = '#334'; c.fillRect(0, -5 * S, 22 * S, 10 * S); c.shadowColor = col; c.shadowBlur = 12; circ(22 * S, 0, 4 * S, col); c.shadowBlur = 0; c.fillRect(0, 0, 6 * S, 11 * S); break;
    case 'tube': c.fillStyle = col; c.fillRect(-16 * S, -7 * S, 50 * S, 14 * S); c.fillStyle = '#333'; c.fillRect(30 * S, -9 * S, 6 * S, 18 * S); c.fillRect(0, 5 * S, 6 * S, 9 * S); break;
    case 'cannon': c.fillStyle = col; c.beginPath(); c.roundRect(-6 * S, -9 * S, 34 * S, 18 * S, 6 * S); c.fill(); c.shadowColor = col; c.shadowBlur = 12; circ(28 * S, 0, 6 * S, '#fff'); c.shadowBlur = 0; break;
    case 'bomb': circ(8 * S, 0, 10 * S, col); line(8 * S, -10 * S, 12 * S, -15 * S, '#a85', 2); circ(12 * S, -16 * S, 2.5 * S, Math.random() < .5 ? '#ff0' : '#f80'); break;
    case 'boomerang': c.strokeStyle = col; lw(5); c.beginPath(); c.moveTo(0, -12 * S); c.lineTo(14 * S, 0); c.lineTo(0, 12 * S); c.stroke(); break;
    case 'star': drawStar(c, 8 * S, 0, 9 * S, col); break;
    case 'kunai': line(-4 * S, 0, 4 * S, 0, '#333', 3); circ(-6 * S, 0, 3 * S, '#555'); poly(col, 4 * S, -4 * S, 20 * S, 0, 4 * S, 4 * S); break;
    case 'blades': for (const o of [-5, 5]) poly(col, 0, o * S - 2 * S, 18 * S, o * S, 0, o * S + 2 * S); break;
    case 'cards': for (let i = 0; i < 3; i++) { c.save(); c.rotate((i - 1) * .3); c.fillStyle = '#fff'; c.fillRect(4 * S, -6 * S, 10 * S, 14 * S); c.fillStyle = i === 1 ? '#c22' : '#222'; c.fillRect(7 * S, -2 * S, 4 * S, 4 * S); c.restore(); } break;
    case 'slingshot': line(0, 0, 10 * S, 0, wood, 3); line(10 * S, 0, 18 * S, -8 * S, wood, 3); line(10 * S, 0, 18 * S, 8 * S, wood, 3); line(18 * S, -8 * S, 18 * S, 8 * S, '#c55', 1.5); break;
    case 'snowball': circ(8 * S, 0, 8 * S, col); break;
    case 'bolt': poly(col, 0, -3 * S, 14 * S, -8 * S, 10 * S, -1 * S, 24 * S, -4 * S, 6 * S, 8 * S, 9 * S, 1 * S); break;
    case 'fan': c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 22 * S, -.9, .9); c.closePath(); c.fill(); c.strokeStyle = '#0004'; lw(1); for (let a = -.9; a <= .9; a += .3) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 22 * S, Math.sin(a) * 22 * S); c.stroke(); } break;
    case 'torch': c.fillStyle = '#444'; c.fillRect(0, -4 * S, 18 * S, 8 * S); c.fillStyle = col; c.fillRect(18 * S, -6 * S, 4 * S, 12 * S); c.fillStyle = hex6(col) + '22'; c.beginPath(); c.moveTo(22 * S, -6 * S); c.lineTo(120 * S, -30 * S); c.lineTo(120 * S, 30 * S); c.lineTo(22 * S, 6 * S); c.fill(); break;
    case 'laptop': c.fillStyle = '#ccd'; c.fillRect(0, 4 * S, 22 * S, 3 * S); c.fillStyle = '#334'; c.fillRect(0, -14 * S, 22 * S, 18 * S); c.fillStyle = '#3f6'; c.font = `${8 * S}px monospace`; c.fillText('01', 4 * S, -3 * S); break;
    case 'shell': circ(10 * S, 0, 11 * S, col); c.strokeStyle = '#fff8'; lw(1.5); c.beginPath(); c.arc(10 * S, 0, 6 * S, 0, TAU); c.stroke(); break;
    case 'football': c.fillStyle = col; c.beginPath(); c.ellipse(10 * S, 0, 12 * S, 7 * S, 0, 0, TAU); c.fill(); line(4 * S, 0, 16 * S, 0, '#fff', 1.5); break;
    case 'bball': circ(10 * S, 0, 10 * S, col); c.strokeStyle = '#222'; lw(1.2); c.beginPath(); c.moveTo(0, 0); c.lineTo(20 * S, 0); c.moveTo(10 * S, -10 * S); c.lineTo(10 * S, 10 * S); c.stroke(); break;
    case 'portal': c.fillStyle = '#ddd'; c.fillRect(0, -5 * S, 24 * S, 10 * S); c.fillRect(0, 0, 6 * S, 11 * S); c.strokeStyle = col; lw(3); c.beginPath(); c.arc(26 * S, 0, 6 * S, 0, TAU); c.stroke(); break;
    case 'magnet': c.strokeStyle = col; lw(7); c.beginPath(); c.arc(14 * S, 0, 10 * S, -Math.PI / 2, Math.PI / 2, true); c.stroke(); c.fillStyle = '#ddd'; c.fillRect(14 * S, -13.5 * S, 7 * S, 7 * S); c.fillRect(14 * S, 6.5 * S, 7 * S, 7 * S); break;
    case 'hook': c.fillStyle = '#555'; c.fillRect(0, -5 * S, 20 * S, 10 * S); c.strokeStyle = col; lw(3); c.beginPath(); c.arc(26 * S, -4 * S, 6 * S, Math.PI * .5, Math.PI * 2); c.stroke(); break;
    case 'guitar': line(-6 * S, 0, L * .55, 0, wood, 3.5); c.fillStyle = col; c.beginPath(); c.ellipse(L * .65, 0, 14 * S, 11 * S, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(L * .9, 0, 11 * S, 9 * S, 0, 0, TAU); c.fill(); circ(L * .75, 0, 4 * S, '#222'); break;
    case 'harp': c.strokeStyle = col; lw(3); c.beginPath(); c.moveTo(0, 12 * S); c.quadraticCurveTo(10 * S, -20 * S, 26 * S, -14 * S); c.lineTo(26 * S, 12 * S); c.closePath(); c.stroke(); c.strokeStyle = '#fff8'; lw(.8); for (let x = 6; x < 26; x += 4) { c.beginPath(); c.moveTo(x * S, 10 * S); c.lineTo(x * S, -8 * S); c.stroke(); } break;
    case 'brush': line(-4 * S, 0, L - 14 * S, 0, wood, 3.5); c.fillStyle = '#bbb'; c.fillRect(L - 16 * S, -4 * S, 5 * S, 8 * S); poly(col, L - 11 * S, -5 * S, L, -2 * S, L + 2 * S, 0, L, 2 * S, L - 11 * S, 5 * S); break;
    case 'atom': circ(12 * S, 0, 4 * S, col); c.strokeStyle = col; lw(1.5); for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(12 * S, 0, 14 * S, 5 * S, i * Math.PI / 3 + G.time * 2, 0, TAU); c.stroke(); } break;
    case 'potion': c.fillStyle = '#ddf8'; c.beginPath(); c.arc(10 * S, 3 * S, 9 * S, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(10 * S, 5 * S, 7 * S, 0, Math.PI); c.fill(); c.fillStyle = '#a75'; c.fillRect(7 * S, -11 * S, 6 * S, 6 * S); break;
    case 'scepter': line(-6 * S, 0, 30 * S, 0, '#c9a227', 3.5); c.shadowColor = col; c.shadowBlur = 14; circ(34 * S, 0, 7 * S, col); c.shadowBlur = 0; break;
    case 'anchor': line(-4 * S, 0, L - 6 * S, 0, col, 5); c.strokeStyle = col; lw(5); c.beginPath(); c.arc(L - 18 * S, 0, 16 * S, -1.2, 1.2); c.stroke(); line(6 * S, -8 * S, 6 * S, 8 * S, col, 4); break;
    case 'board': c.fillStyle = col; c.beginPath(); c.roundRect(-4 * S, -4 * S, 44 * S, 8 * S, 4 * S); c.fill(); c.fillStyle = '#6ff'; c.fillRect(4 * S, 4 * S, 8 * S, 3 * S); c.fillRect(26 * S, 4 * S, 8 * S, 3 * S); break;
    case 'wheel': c.save(); c.translate(14 * S, 0); c.rotate(G.time * 10); c.shadowColor = col; c.shadowBlur = 14; c.strokeStyle = col; lw(4); c.beginPath(); c.arc(0, 0, 11 * S, 0, TAU); c.stroke(); line(-11 * S, 0, 11 * S, 0, col, 1.5); c.restore(); break;
    case 'lantern': line(0, 0, 10 * S, 0, '#555', 2); c.fillStyle = '#444'; c.fillRect(10 * S, -9 * S, 14 * S, 18 * S); c.shadowColor = col; c.shadowBlur = 20; circ(17 * S, 0, 5 * S, col); c.shadowBlur = 0; break;
    case 'flake': c.strokeStyle = col; lw(2); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(14 * S, 0); c.lineTo(14 * S + Math.cos(a) * 12 * S, Math.sin(a) * 12 * S); c.stroke(); } break;
    case 'soap': c.fillStyle = col; c.beginPath(); c.roundRect(2 * S, -7 * S, 20 * S, 14 * S, 5 * S); c.fill(); c.strokeStyle = '#fff'; lw(1); c.beginPath(); c.arc(26 * S, -10 * S, 4 * S, 0, TAU); c.stroke(); break;
    case 'spring': c.strokeStyle = col; lw(2.5); c.beginPath(); for (let x = 0; x <= L; x += 3) c.lineTo(x, Math.sin(x / 3) * 7 * S); c.stroke(); c.fillStyle = '#c33'; c.fillRect(L - 2 * S, -9 * S, 5 * S, 18 * S); break;
    case 'umbrella': line(-4 * S, 0, L, 0, '#333', 2.5); c.fillStyle = col; c.beginPath(); c.arc(L * .7, 0, 24 * S, Math.PI * 1.5, Math.PI * .5); c.closePath(); c.fill(); break;
    case 'wrench': line(-4 * S, 0, L - 10 * S, 0, col, 6); c.strokeStyle = col; lw(6); c.beginPath(); c.arc(L - 6 * S, 0, 8 * S, .9, TAU - .9); c.stroke(); break;
    case 'shovel': line(-4 * S, 0, L - 18 * S, 0, wood, 3.5); c.fillStyle = col; c.beginPath(); c.moveTo(L - 20 * S, -10 * S); c.lineTo(L - 4 * S, -10 * S); c.quadraticCurveTo(L + 6 * S, 0, L - 4 * S, 10 * S); c.lineTo(L - 20 * S, 10 * S); c.fill(); break;
    default: line(0, 0, L, 0, col, 4);
  }
}
function drawStar(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .35 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fill(); }
function drawHat(c, hat, x, y, s, d) {
  if (!hat || hat === 'none') return;
  const r = 10.5 * s; c.save(); c.translate(x, y); if (d < 0) c.scale(-1, 1);
  const P = (cl, ...p) => { c.fillStyle = cl; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  switch (hat) {
    case 'cap': c.fillStyle = '#e33'; c.beginPath(); c.arc(0, -r * .2, r * 1.02, Math.PI, 0); c.fill(); c.fillRect(0, -r * .35, r * 1.7, r * .3); break;
    case 'crown': P('#ffd34b', -r, -r * .6, -r, -r * 1.7, -r * .5, -r * 1.1, 0, -r * 1.9, r * .5, -r * 1.1, r, -r * 1.7, r, -r * .6); break;
    case 'tophat': c.fillStyle = '#222'; c.fillRect(-r * 1.3, -r * 1.05, r * 2.6, r * .3); c.fillRect(-r * .8, -r * 2.4, r * 1.6, r * 1.4); c.fillStyle = '#c33'; c.fillRect(-r * .8, -r * 1.3, r * 1.6, r * .25); break;
    case 'ninja': c.fillStyle = '#d22'; c.fillRect(-r * 1.05, -r * .55, r * 2.1, r * .4); P('#d22', -r, -r * .5, -r * 2.2, -r * .1 + Math.sin(G.time * 8) * 3, -r * 2.1, r * .2, -r, -r * .2); break;
    case 'horns': P('#eee', -r * .6, -r * .7, -r * 1.3, -r * 1.9, -r * .2, -r * .95); P('#eee', r * .6, -r * .7, r * 1.3, -r * 1.9, r * .2, -r * .95); break;
    case 'halo': c.strokeStyle = '#ffe66b'; c.lineWidth = 3 * s; c.shadowColor = '#ff0'; c.shadowBlur = 10; c.beginPath(); c.ellipse(0, -r * 1.7, r * .9, r * .3, 0, 0, TAU); c.stroke(); break;
    case 'helmet': c.fillStyle = '#889'; c.beginPath(); c.arc(0, -r * .1, r * 1.12, Math.PI, 0); c.fill(); c.fillRect(-r * 1.12, -r * .15, r * 2.24, r * .3); break;
    case 'cat': P('#333', -r * .9, -r * .5, -r * .7, -r * 1.6, -r * .1, -r * .9); P('#333', r * .9, -r * .5, r * .7, -r * 1.6, r * .1, -r * .9); P('#f9c', -r * .7, -r * .8, -r * .65, -r * 1.3, -r * .35, -r * .95); break;
    case 'visor': c.fillStyle = '#0ff'; c.globalAlpha = .85; c.fillRect(-r * .3, -r * .45, r * 1.4, r * .4); break;
    case 'pumpkin': c.fillStyle = '#f80'; c.beginPath(); c.ellipse(0, 0, r * 1.3, r * 1.15, 0, 0, TAU); c.fill(); c.fillStyle = '#4a2'; c.fillRect(-2 * s, -r * 1.5, 4 * s, r * .5); P('#300', r * .1, -r * .4, r * .6, -r * .4, r * .35, -r * .1); P('#300', -r * .5, r * .3, r * .9, r * .3, r * .2, r * .7); break;
    case 'wizard': P('#5a2db0', -r * 1.4, -r * .6, r * 1.4, -r * .6, r * .2, -r * 3); c.fillStyle = '#ffd34b'; c.fillRect(-r * .3, -r * 1.6, 3 * s, 3 * s); c.fillRect(r * .2, -r * 1.1, 3 * s, 3 * s); break;
    case 'phones': c.strokeStyle = '#333'; c.lineWidth = 3 * s; c.beginPath(); c.arc(0, 0, r * 1.2, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.fillStyle = '#e33'; c.fillRect(-r * 1.4, -r * .4, r * .5, r * .9); c.fillRect(r * .9, -r * .4, r * .5, r * .9); break;
    case 'mask': c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * 1.02, -Math.PI * .5, Math.PI * .5); c.fill(); c.fillStyle = '#111'; c.fillRect(r * .25, -r * .4, r * .35, r * .25); break;
    case 'antenna': c.strokeStyle = '#555'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * .3, -r * 2); c.stroke(); c.fillStyle = Math.sin(G.time * 6) > 0 ? '#f33' : '#faa'; c.beginPath(); c.arc(r * .3, -r * 2, 3 * s, 0, TAU); c.fill(); break;
    case 'viking': c.fillStyle = '#aa8'; c.beginPath(); c.arc(0, -r * .1, r * 1.1, Math.PI, 0); c.fill(); P('#eed', -r * .9, -r * .5, -r * 1.8, -r * 1.5, -r * 1.1, -r * .3); P('#eed', r * .9, -r * .5, r * 1.8, -r * 1.5, r * 1.1, -r * .3); break;
  }
  c.restore();
}
function drawProj(c, p) {
  c.save(); c.translate(p.x, p.y); c.rotate(p.ang || 0);
  const col = p.color, r = p.r;
  switch (p.shape) {
    case 'bullet': c.fillStyle = '#ffe680'; c.fillRect(-8, -1.5, 14, 3); break;
    case 'arrow': case 'bolt': case 'spear': {
      const L = p.shape === 'spear' ? 50 : 26; c.strokeStyle = p.shape === 'spear' ? '#a76' : '#ddb'; c.lineWidth = p.shape === 'bolt' ? 3 : 2.5;
      c.beginPath(); c.moveTo(-L, 0); c.lineTo(0, 0); c.stroke(); c.fillStyle = col; c.beginPath(); c.moveTo(6, 0); c.lineTo(-6, -4); c.lineTo(-6, 4); c.fill(); break;
    }
    case 'kunai': c.fillStyle = col; c.beginPath(); c.moveTo(10, 0); c.lineTo(-4, -4); c.lineTo(-4, 4); c.fill(); c.fillStyle = '#333'; c.fillRect(-12, -1.5, 8, 3); break;
    case 'plasma': case 'orb': case 'wisp': case 'fireball': case 'code': {
      c.shadowColor = col; c.shadowBlur = 16; c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * .45, 0, TAU); c.fill();
      if (p.shape === 'code') { c.shadowBlur = 0; c.fillStyle = '#0a0'; c.font = 'bold 10px monospace'; c.fillText('01', -7, 4); }
      break;
    }
    case 'missile': case 'banana':
      c.fillStyle = p.shape === 'banana' ? '#ffe135' : '#677'; c.beginPath(); c.ellipse(0, 0, 14, p.shape === 'banana' ? 6 : 5, 0, 0, TAU); c.fill();
      c.fillStyle = '#f80'; c.beginPath(); c.moveTo(-14, 0); c.lineTo(-22 - Math.random() * 8, -4); c.lineTo(-22 - Math.random() * 8, 4); c.fill(); break;
    case 'bomb': c.rotate(-(p.ang || 0)); c.fillStyle = '#222'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = (p.t * 10 | 0) % 2 ? '#f33' : '#ff0'; c.beginPath(); c.arc(r * .5, -r, 3, 0, TAU); c.fill(); break;
    case 'star': case 'blade': drawStar(c, 0, 0, r + 2, col); break;
    case 'saw': c.fillStyle = col; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16, rr = i % 2 ? r * .75 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.fill(); break;
    case 'card': c.fillStyle = '#fff'; c.fillRect(-6, -8, 12, 16); c.fillStyle = '#c22'; c.fillRect(-2, -2, 4, 4); break;
    case 'rock': c.fillStyle = '#887'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); break;
    case 'snow': case 'ice': case 'scoop': c.fillStyle = p.shape === 'scoop' ? '#fbd' : '#eef'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = '#9cf'; c.lineWidth = 1.5; c.stroke(); break;
    case 'lightning': c.strokeStyle = col; c.lineWidth = 3; c.shadowColor = col; c.shadowBlur = 12; c.beginPath(); c.moveTo(-22, 0); c.lineTo(-12, -6); c.lineTo(-4, 5); c.lineTo(6, -5); c.lineTo(12, 0); c.stroke(); break;
    case 'wind': case 'wave': c.strokeStyle = col; c.globalAlpha = .7; c.lineWidth = 4; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-i * 8, 0, r - i * 3, -1, 1); c.stroke(); } break;
    case 'shell': case 'football': case 'bball': case 'ring': case 'bubble': case 'potion': case 'ball':
      if (p.shape === 'ring') { c.strokeStyle = col; c.lineWidth = 4; c.shadowColor = col; c.shadowBlur = 12; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
      else if (p.shape === 'bubble') { c.strokeStyle = '#fff'; c.lineWidth = 2; c.fillStyle = '#bdf4'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-r * .35, -r * .35, r * .2, 0, TAU); c.fill(); }
      else if (p.shape === 'football') { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, r * 1.4, r * .8, 0, 0, TAU); c.fill(); }
      else { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = '#0006'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke(); }
      break;
    case 'note': c.fillStyle = col; c.beginPath(); c.ellipse(0, 4, 6, 4.5, -.4, 0, TAU); c.fill(); c.fillRect(4, -12, 2.5, 16); break;
    case 'hook': { c.restore(); c.save(); c.strokeStyle = '#999'; c.lineWidth = 2; c.beginPath(); c.moveTo(p.hx || p.x, p.hy || p.y); c.lineTo(p.x, p.y); c.stroke(); c.translate(p.x, p.y); c.rotate(p.ang); c.strokeStyle = '#ccc'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 7, -1.5, 1.5); c.stroke(); break; }
    case 'anchor': c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(-14, 0); c.lineTo(10, 0); c.stroke(); c.beginPath(); c.arc(-2, 0, 12, -1.2, 1.2); c.stroke(); break;
    case 'fist': c.fillStyle = col; c.fillRect(-10, -8, 18, 16); c.fillStyle = '#f80'; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-24, -5); c.lineTo(-24, 5); c.fill(); break;
    case 'disc': c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = '#c9a227'; c.lineWidth = 3; c.stroke(); break;
    case 'lsaber': c.shadowColor = col; c.shadowBlur = 15; c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.moveTo(-24, 0); c.lineTo(24, 0); c.stroke(); break;
    case 'boomerang': c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(-10, -10); c.lineTo(6, 0); c.lineTo(-10, 10); c.stroke(); break;
    case 'axe': c.fillStyle = '#6b4422'; c.fillRect(-14, -2, 28, 4); c.fillStyle = col; c.beginPath(); c.moveTo(8, -2); c.lineTo(16, -12); c.lineTo(18, 12); c.lineTo(8, 2); c.fill(); break;
    case 'wrench': c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(-12, 0); c.lineTo(10, 0); c.stroke(); break;
    default: c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  }
  c.restore();
}
function drawSummon(c, s) {
  c.save();
  switch (s.type) {
    case 'mine': c.fillStyle = '#333'; c.beginPath(); c.arc(s.x, s.y, 8, 0, TAU); c.fill(); c.fillStyle = (G.time * 4 | 0) % 2 ? '#f33' : '#600'; c.beginPath(); c.arc(s.x, s.y - 4, 3, 0, TAU); c.fill(); break;
    case 'minion': c.fillStyle = s.owner.color; c.beginPath(); c.arc(s.x, s.y, 10, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(s.x + 3, s.y - 3, 3, 0, TAU); c.fill(); c.strokeStyle = s.owner.color; c.lineWidth = 3; c.beginPath(); c.moveTo(s.x - 5, s.y + 8); c.lineTo(s.x - 7, s.y + 13 + Math.sin(G.time * 20) * 2); c.moveTo(s.x + 5, s.y + 8); c.lineTo(s.x + 7, s.y + 13 - Math.sin(G.time * 20) * 2); c.stroke(); break;
    case 'turret': c.fillStyle = '#556'; c.fillRect(s.x - 12, s.y - 6, 24, 18); c.save(); c.translate(s.x, s.y - 10); c.rotate(s.ang || 0); c.fillStyle = s.owner.color; c.fillRect(0, -3, 20, 6); c.restore(); c.fillStyle = s.owner.color; c.beginPath(); c.arc(s.x, s.y - 10, 8, 0, TAU); c.fill(); break;
    case 'spring': c.strokeStyle = '#ff0'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(s.x + (i % 2 ? 8 : -8), s.y + 10 - i * 4); c.stroke(); c.fillStyle = '#c33'; c.fillRect(s.x - 12, s.y - 14, 24, 4); break;
    case 'cloud': c.fillStyle = '#556'; c.globalAlpha = .9; c.beginPath(); c.arc(s.x - 30, s.y, 28, 0, TAU); c.arc(s.x, s.y - 14, 34, 0, TAU); c.arc(s.x + 32, s.y, 26, 0, TAU); c.fill(); break;
    case 'hole': { const g = c.createRadialGradient(s.x, s.y, 5, s.x, s.y, 70); g.addColorStop(0, '#000'); g.addColorStop(.5, '#309'); g.addColorStop(1, '#33009900'); c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, 70, 0, TAU); c.fill(); c.strokeStyle = '#c8f'; c.lineWidth = 2; c.beginPath(); c.arc(s.x, s.y, 30 + Math.sin(G.time * 10) * 5, 0, TAU); c.stroke(); break; }
    case 'portal': for (const [p, col] of [[s.a, '#f80'], [s.b, '#38f']]) { c.strokeStyle = col; c.lineWidth = 4; c.shadowColor = col; c.shadowBlur = 15; c.beginPath(); c.ellipse(p.x, p.y, 22, 38, 0, 0, TAU); c.stroke(); } break;
  }
  c.restore();
}

/* ===== HUD ===== */
const TEAM_COLORS = ['#3fa9ff', '#ffd34b', '#4bdc6a', '#c56bff', '#ff5b5b', '#ff9a3c'];
const TEAM_NAMES = ['Blau', 'Gelb', 'Grün', 'Lila', 'Rot', 'Orange'];
function drawHUD(c) {
  const vw = innerWidth, M = G.mode;
  if (M && M.demo) return;
  const list = (M && M.hudFighters) ? M.hudFighters() : G.fighters.filter(f => f.hud !== false && (f.human || f.lanId != null || f.mine || G.fighters.length <= 8 || f.isBoss)).slice(0, 32);
  const n = list.length, compact = n > 6, rowsN = compact ? Math.min(3, Math.ceil(n / 11)) || 1 : 1, perRow = Math.ceil(n / rowsN);
  const pw = compact ? Math.min(150, (vw - 70) / perRow - 6) : Math.min(210, (vw - 20) / Math.max(1, n) - 8), ph = compact ? 24 : 34;
  list.forEach((f, i) => {
    const row = Math.floor(i / perRow), col = i % perRow, cnt = Math.min(perRow, n - row * perRow);
    const x = (vw - cnt * (pw + 6)) / 2 + col * (pw + 6), y = 8 + row * (ph + 5);
    c.fillStyle = f.alive ? '#14122aE0' : '#14122a80'; c.strokeStyle = '#ffffff'; c.lineWidth = 2;
    c.beginPath(); c.roundRect(x, y, pw, ph, 9); c.fill(); c.stroke();
    c.fillStyle = TEAM_COLORS[f.team] || f.color; c.beginPath(); c.arc(x + 12, y + ph / 2, 6, 0, TAU); c.fill();
    c.fillStyle = f.alive ? '#fff' : '#888'; c.font = `900 ${compact ? 11 : 13}px Arial Black, sans-serif`; c.textAlign = 'left';
    c.fillText((f.name || '').slice(0, compact ? (pw < 90 ? 6 : 10) : 14), x + 23, y + ph / 2 + 5);
    if (f.kills) { c.fillStyle = '#ffd34b'; c.textAlign = 'right'; c.fillText('x' + f.kills, x + pw - 8, y + ph / 2 + 5); }
    if (!compact && f.alive) {
      let dx = x + pw - (f.kills ? 34 : 12);
      for (let wi = f.weapons.length - 1; wi >= 0; wi--) {
        const sk = f.weapons[wi].skills;
        for (let k = sk.length - 1; k >= 0; k--) {
          const cd = (f.skCd && f.skCd[wi] && f.skCd[wi][k]) || 0, ready = cd <= 0;
          c.globalAlpha = ready ? 1 : .3; c.fillStyle = sk[k].c; c.beginPath(); c.arc(dx, y + ph / 2, 5, 0, TAU); c.fill();
          if (!ready) { c.globalAlpha = 1; c.strokeStyle = sk[k].c; c.lineWidth = 2; c.beginPath(); c.arc(dx, y + ph / 2, 5, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - cd / sk[k].cd)); c.stroke(); }
          dx -= 13;
        }
      }
      c.globalAlpha = 1;
    }
  });
  const top = 8 + rowsN * (ph + 5) + 4;
  const info = M ? (M.hudText ? M.hudText() : '') : (G.hudText || '');
  if (info) {
    c.font = '900 15px Arial Black, sans-serif'; c.textAlign = 'center'; const tw = c.measureText(info).width + 30;
    c.fillStyle = '#14122aE0'; c.strokeStyle = '#ffd34b'; c.lineWidth = 2; c.beginPath(); c.roundRect(vw / 2 - tw / 2, top, tw, 28, 14); c.fill(); c.stroke();
    c.fillStyle = '#ffd34b'; c.fillText(info, vw / 2, top + 19);
  }
  const ban = M && M.banner;
  if (ban && ban.t > 0) { c.font = '900 60px Arial Black, sans-serif'; c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = '#14122a'; c.globalAlpha = Math.min(1, ban.t * 2); c.strokeText(ban.txt, vw / 2, innerHeight * .42); c.fillStyle = ban.c || '#fff'; c.fillText(ban.txt, vw / 2, innerHeight * .42); c.globalAlpha = 1; }
  if (M && M.countdown > 0) { const n2 = Math.ceil(M.countdown); c.font = '900 96px Arial Black, sans-serif'; c.textAlign = 'center'; c.lineWidth = 10; c.strokeStyle = '#14122a'; c.strokeText(n2, vw / 2, innerHeight * .56); c.fillStyle = '#ffd34b'; c.fillText(n2, vw / 2, innerHeight * .56); }
  drawTouchControls(c);
  c.textAlign = 'left';
}

/* Feste Touch-Bedienung in der Farbe des Sticks */
function nextSkillInfo(f) {
  const w = f && f.weapons && f.weapons[0]; if (!w || !w.skills.length) return null;
  let best = null;
  for (let k = 0; k < w.skills.length; k++) {
    const cd = (f.skCd && f.skCd[0] && f.skCd[0][k]) || 0;
    if (cd <= 0) return { c: w.skills[k].c, frac: 0 };
    const frac = cd / w.skills[k].cd; if (!best || frac < best.frac) best = { c: w.skills[k].c, frac };
  }
  return best;
}
function drawTouchControls(c) {
  if (!isTouch && !TouchUI.edit) return;
  const act = TouchUI.active(); if (!act.length) return;
  const ring = (x, y, r, w, col) => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
  for (const { zone, color, f } of act) {
    const L = TouchUI.layout(zone), z = TouchUI.z[zone], col = color || '#3fa9ff', base = TouchUI.edit ? .9 : .5;
    const j = L.joy;
    c.globalAlpha = base * .45; c.fillStyle = col; c.beginPath(); c.arc(j.x, j.y, j.r, 0, TAU); c.fill();
    c.globalAlpha = base + .2; ring(j.x, j.y, j.r, 5, '#14122a'); ring(j.x, j.y, j.r, 2.5, '#ffffff');
    const kx = j.x + z.joy.x * j.r * .72, ky = j.y + z.joy.y * j.r * .72;
    c.globalAlpha = Math.min(1, base + .4); c.fillStyle = col; c.beginPath(); c.arc(kx, ky, j.r * .44, 0, TAU); c.fill(); ring(kx, ky, j.r * .44, 3, '#ffffff');
    if (oneStick()) {
      if (TouchUI.edit) { c.globalAlpha = .9; c.setLineDash([6, 6]); ring(j.x, j.y, j.r * 1.4, 2, '#ffd34b'); c.setLineDash([]); continue; }
      // Ein-Stick: Skill-Bereitschaft als Ring um den Joystick, Sprungladung als gelber Bogen
      const ns = f ? nextSkillInfo(f) : null;
      if (ns) { c.globalAlpha = .95; c.lineWidth = 6; c.strokeStyle = ns.c; c.beginPath(); c.arc(j.x, j.y, j.r + 9, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - (ns.frac || 0))); c.stroke(); }
      if (f && f.charging && f.charge > 0) { c.lineWidth = 5; c.strokeStyle = '#ffd34b'; c.beginPath(); c.arc(j.x, j.y, j.r + 17, -Math.PI / 2, -Math.PI / 2 + TAU * f.charge); c.stroke(); }
      continue;
    }
    const btn = (b, pressed, glyph) => {
      c.globalAlpha = pressed ? .95 : base + .15; c.fillStyle = col; c.beginPath(); c.arc(b.x, b.y, b.r * (pressed ? .92 : 1), 0, TAU); c.fill();
      ring(b.x, b.y, b.r, 4, '#14122a'); ring(b.x, b.y, b.r, 2, '#ffffff');
      c.globalAlpha = 1; c.strokeStyle = '#ffffff'; c.fillStyle = '#ffffff'; c.lineCap = 'round'; c.lineJoin = 'round'; glyph(b.x, b.y, b.r);
    };
    btn(L.atk, z.btn.atk != null, (x, y, r) => { c.lineWidth = r * .14; c.beginPath(); c.moveTo(x - r * .38, y + r * .38); c.lineTo(x + r * .4, y - r * .4); c.stroke(); c.beginPath(); c.moveTo(x - r * .42, y + r * .08); c.lineTo(x - r * .08, y + r * .42); c.stroke(); });
    const ns = f ? nextSkillInfo(f) : null;
    btn(L.skl, z.btn.skl != null, (x, y, r) => {
      c.fillStyle = ns ? ns.c : '#ffffff'; c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .22 : r * .5; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      c.closePath(); c.fill(); c.lineWidth = 2; c.strokeStyle = '#14122a'; c.stroke();
      if (ns && ns.frac > 0) { c.globalAlpha = .9; c.lineWidth = 5; c.strokeStyle = ns.c; c.beginPath(); c.arc(x, y, r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - ns.frac)); c.stroke(); }
    });
    btn(L.jmp, z.btn.jmp != null, (x, y, r) => {
      c.lineWidth = r * .16; c.beginPath(); c.moveTo(x - r * .4, y + r * .18); c.lineTo(x, y - r * .26); c.lineTo(x + r * .4, y + r * .18); c.stroke();
      if (f && f.charging && f.charge > 0) { c.lineWidth = 5; c.strokeStyle = '#ffd34b'; c.beginPath(); c.arc(x, y, r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * f.charge); c.stroke(); }
    });
    if (TouchUI.edit) { c.globalAlpha = .9; c.setLineDash([6, 6]); for (const k in L) ring(L[k].x, L[k].y, L[k].r * 1.4, 2, '#ffd34b'); c.setLineDash([]); }
  }
  c.globalAlpha = 1;
  if (touchSplit) { c.strokeStyle = '#ffffff33'; c.lineWidth = 2; c.setLineDash([8, 8]); c.beginPath(); c.moveTo(innerWidth / 2, 60); c.lineTo(innerWidth / 2, innerHeight); c.stroke(); c.setLineDash([]); }
}

/* ===== Vorschaubilder ===== */
function mapThumb(m, w = 160, h = 90) {
  const cv = el('canvas', { width: w, height: h }), c = cv.getContext('2d'), th = THEMES[m.theme] || THEMES.sky;
  const sc = Math.min(w / (m.follow ? 1600 : m.w), h / m.h);
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.scale(sc, sc);
  const col = { solid: th.block, move: '#cc8', ice: '#a5dcff', jump: '#5f5', lava: '#f60', spike: '#ddd', crate: '#b8864b', laser: '#f24', portal: '#f80', arrow: '#3b3', brake: '#c33', finish: '#fff' };
  for (const l of m.liquids || []) { c.fillStyle = l.t === 'lava' ? '#ff5a1f' : '#2f8be0'; c.fillRect(l.x, l.y, l.w, l.h); }
  for (const b of m.blocks) { if (!col[b.t]) continue; c.fillStyle = col[b.t]; c.fillRect(b.x, b.y, Math.max(b.w, 8), Math.max(b.h, 8)); }
  c.fillStyle = '#f22'; for (const s of m.spawns || []) { c.beginPath(); c.arc(s[0], s[1] - 30, 18, 0, TAU); c.fill(); }
  return cv;
}
function weaponIcon(w, size = 60) {
  const cv = el('canvas', { width: size, height: size }), c = cv.getContext('2d');
  // gemaltes Waffenbild (falls vorhanden), sonst die gezeichnete Waffe
  if (w && Art.when('icon-' + w.id, im => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, size, size); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, size, size); })) return cv;
  c.translate(size * .2, size * .75); c.rotate(-Math.PI / 4);
  const s = size / 60, L = w.attack.t === 'melee' ? Math.min(60, w.attack.reach * .55) * s : 32 * s;
  drawLook(c, w.look, w.color, L, s * (w.attack.t === 'melee' ? 1 : 1.3));
  return cv;
}
function fighterPreview(prof, size = 120, wid = 'sword') {
  const cv = el('canvas', { width: size, height: size }), c = cv.getContext('2d');
  const oldR = G.rules; G.rules = G.rules || {};
  const f = new Fighter({ x: 0, y: 0, color: prof.color, color2: prof.color2, lefty: prof.lefty, hat: prof.hat, weapons: [WMAP[wid] ? wid : 'sword'], team: 0 });
  f.onGround = true; f.dir = 1; f.wAng[0] = -.9; f.pose(); for (const p of f.pts) { p.x = p.tx; p.y = p.ty; }
  c.translate(size / 2, size * .58); c.scale(size / 120, size / 120);
  drawFighter(c, f); G.rules = oldR;
  return cv;
}

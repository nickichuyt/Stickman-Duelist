'use strict';
/* ===== Natives Rendering (iOS/iPadOS, Swift + Metal) =====
   Ist die Swift-Seite vorhanden (window.webkit.messageHandlers.sdRender), zeichnet JavaScript das Spielbild
   nicht mehr selbst: Ein Aufzeichner (NativeRec) nimmt dieselben Canvas-Befehle entgegen, wandelt Pfade in
   einfache Primitive (Flächen, Linien, Kreise, Verläufe) in Bildschirm-Punkten um und schickt sie pro Bild an Swift.
   Texte gehen weiter auf die (transparente) Canvas-Ebene darüber – so bleiben Schrift und Übersetzungen erhalten.

   Befehlsformat (flaches Zahlen-Array):
     0, breite, höhe                         Bildanfang (CSS-Punkte)
     1, farbe, n, x1,y1 … xn,yn              gefülltes Polygon
     2, farbe, dicke, geschlossen, rund, n, x1,y1 …   Linienzug
     3, farbe, cx, cy, r                     gefüllter Kreis
     5, farbeOben, farbeUnten, x0,y0 … x3,y3 Viereck mit senkrechtem Verlauf
     6, textur, deckkraft, x0,y0,u0,v0 … x3,y3,u3,v3   Viereck mit Bild (Textur vorher per sdTex übergeben)
   Farbe = r·2^24 + g·2^16 + b·2^8 + a (je 0–255). */
const NativeRender = {
  available() { return !!(window.webkit && webkit.messageHandlers && webkit.messageHandlers.sdRender); },
  active() { return this.available() && !(Save.data && Save.data.settings.nativeRender === false); },
  rec: null, frames: 0,
  begin(real, dpr) {
    if (!this.active()) { document.documentElement.classList.remove('native'); return null; }
    document.documentElement.classList.add('native');
    if (!this.rec) this.rec = new NativeRec(real);
    real.setTransform(1, 0, 0, 1, 0, 0); real.clearRect(0, 0, real.canvas.width, real.canvas.height);
    this.rec.reset(dpr); this.rec.out.push(0, innerWidth, innerHeight);
    return this.rec;
  },
  end() {
    if (!this.rec || !this.active()) return;
    try { webkit.messageHandlers.sdRender.postMessage(this.rec.out); this.frames++; } catch (e) { console.error(e); }
  }
};
window.__sdNativeReady = () => { document.documentElement.classList.add('native'); };

/* --- Farben --- */
const _colCache = new Map(); let _colCtx = null;
function parseColor(s) {
  if (typeof s !== 'string') return [0, 0, 0, 255];
  let v = _colCache.get(s); if (v) return v;
  let m;
  if ((m = /^#([0-9a-f]{3,8})$/i.exec(s))) {
    let h = m[1]; if (h.length === 3 || h.length === 4) h = h.split('').map(x => x + x).join('');
    v = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), h.length === 8 ? parseInt(h.slice(6, 8), 16) : 255];
    if (v.some(isNaN)) v = null;
  }
  if (!v) {   // alles andere (hsl(), rgba(), Namen) über eine Mini-Canvas normalisieren
    if (!_colCtx) _colCtx = document.createElement('canvas').getContext('2d');
    _colCtx.fillStyle = '#000'; _colCtx.fillStyle = s; const n = _colCtx.fillStyle;
    if ((m = /^#([0-9a-f]{6})$/i.exec(n))) v = [parseInt(n.slice(1, 3), 16), parseInt(n.slice(3, 5), 16), parseInt(n.slice(5, 7), 16), 255];
    else if ((m = /rgba?\(([^)]+)\)/.exec(n))) { const p = m[1].split(',').map(Number); v = [p[0], p[1], p[2], Math.round((p[3] == null ? 1 : p[3]) * 255)]; }
    else v = [0, 0, 0, 255];
  }
  if (_colCache.size > 2000) _colCache.clear();
  _colCache.set(s, v); return v;
}
function packColor(rgba, alpha) { const a = Math.max(0, Math.min(255, Math.round(rgba[3] * alpha))); return rgba[0] * 16777216 + rgba[1] * 65536 + rgba[2] * 256 + a; }

class NativeGrad {
  constructor(kind, args) { this.kind = kind; this.args = args; this.stops = []; }
  addColorStop(o, c) { this.stops.push([o, c]); this.stops.sort((a, b) => a[0] - b[0]); }
  first() { return this.stops.length ? this.stops[0][1] : '#000'; }
  last() { return this.stops.length ? this.stops[this.stops.length - 1][1] : '#000'; }
  avg() {   // Näherung für Pfade mit Verlauf (z. B. Schild-Glanz): letzte Farbe mit halber Deckkraft
    const c = parseColor(this.last()); return [c[0], c[1], c[2], c[3] * .5];
  }
}

/* --- Aufzeichner mit der Canvas-API, die das Spiel benutzt --- */
class NativeRec {
  constructor(real) { this.real = real; this.canvas = real.canvas; this.reset(1); }
  reset(dpr) {
    this.k = 1 / (dpr || 1); this.m = [1, 0, 0, 1, 0, 0]; this.stack = []; this.out = []; this.subs = []; this.cur = null;
    this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.globalAlpha = 1; this.lineCap = 'butt'; this.lineJoin = 'miter';
    this.font = '10px sans-serif'; this.textAlign = 'start'; this.textBaseline = 'alphabetic'; this.shadowBlur = 0; this.shadowColor = 'transparent'; this.dash = [];
    this.globalCompositeOperation = 'source-over';
  }
  // Zustand
  save() { this.stack.push([this.m.slice(), this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha, this.lineCap, this.font, this.textAlign, this.textBaseline, this.dash, this.shadowBlur, this.shadowColor]); }
  restore() { const s = this.stack.pop(); if (!s) return; [this.m, this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha, this.lineCap, this.font, this.textAlign, this.textBaseline, this.dash, this.shadowBlur, this.shadowColor] = s; }
  setTransform(a, b, c, d, e, f) { if (typeof a === 'object') { const t = a; this.m = [t.a, t.b, t.c, t.d, t.e, t.f]; } else this.m = [a, b, c, d, e, f]; }
  resetTransform() { this.m = [1, 0, 0, 1, 0, 0]; }
  transform(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }
  translate(x, y) { this.transform(1, 0, 0, 1, x, y); }
  scale(x, y) { this.transform(x, 0, 0, y, 0, 0); }
  rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.transform(c, s, -s, c, 0, 0); }
  setLineDash(d) { this.dash = d || []; }
  getLineDash() { return this.dash; }
  createLinearGradient(...a) { return new NativeGrad('lin', a); }
  createRadialGradient(...a) { return new NativeGrad('rad', a); }
  createPattern() { return null; }
  clearRect() { }
  // Hilfen
  tp(x, y) { const m = this.m, k = this.k; return [(m[0] * x + m[2] * y + m[4]) * k, (m[1] * x + m[3] * y + m[5]) * k]; }
  sc() { const m = this.m; return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) * this.k; }
  col(style) {
    if (style instanceof NativeGrad) return packColor(style.avg(), this.globalAlpha);
    return packColor(parseColor(style), this.globalAlpha);
  }
  // Pfade
  beginPath() { this.subs = []; this.cur = null; }
  moveTo(x, y) { this.cur = { p: [...this.tp(x, y)], closed: false }; this.subs.push(this.cur); }
  lineTo(x, y) { if (!this.cur) return this.moveTo(x, y); this.cur.p.push(...this.tp(x, y)); this.cur.circle = null; }
  closePath() { if (this.cur) this.cur.closed = true; }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  arc(cx, cy, r, a0, a1, ccw) { this.ellipse(cx, cy, r, r, 0, a0, a1, ccw, true); }
  ellipse(cx, cy, rx, ry, rot, a0, a1, ccw, isCircle) {
    let sweep = a1 - a0;
    if (!ccw && sweep < 0) sweep = sweep % TAU + TAU; if (ccw && sweep > 0) sweep = sweep % TAU - TAU;
    if (Math.abs(a1 - a0) >= TAU - 1e-6) sweep = ccw ? -TAU : TAU;
    const rs = Math.max(rx, ry) * this.sc(), seg = Math.max(6, Math.min(64, Math.ceil(Math.abs(sweep) * Math.sqrt(Math.max(1, rs)) * 1.6)));
    const cr = Math.cos(rot || 0), sr = Math.sin(rot || 0), fresh = !this.cur || this.cur.p.length === 0;
    for (let i = 0; i <= seg; i++) {
      const a = a0 + sweep * i / seg, ex = Math.cos(a) * rx, ey = Math.sin(a) * ry;
      const x = cx + ex * cr - ey * sr, y = cy + ex * sr + ey * cr;
      if (i === 0 && (fresh || !this.cur)) this.moveTo(x, y); else this.lineTo(x, y);
    }
    if (isCircle && fresh && Math.abs(Math.abs(sweep) - TAU) < 1e-6 && Math.abs(this.m[0] * this.m[3] - this.m[1] * this.m[2]) > 0) {
      const c = this.tp(cx, cy); this.cur.circle = [c[0], c[1], rx * this.sc()];
    }
  }
  quadraticCurveTo(qx, qy, x, y) {
    if (!this.cur) this.moveTo(qx, qy);
    const m = this.m, k = this.k, last = this.cur.p, lx = last[last.length - 2], ly = last[last.length - 1];
    const inv = this.inv(); const p0 = [(inv[0] * (lx / k) + inv[2] * (ly / k) + inv[4]), (inv[1] * (lx / k) + inv[3] * (ly / k) + inv[5])];
    for (let i = 1; i <= 10; i++) { const t = i / 10, u = 1 - t; this.lineTo(u * u * p0[0] + 2 * u * t * qx + t * t * x, u * u * p0[1] + 2 * u * t * qy + t * t * y); }
  }
  inv() { const [a, b, c, d, e, f] = this.m, det = a * d - b * c || 1e-9; return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det]; }
  roundRect(x, y, w, h, r) {
    let rr = Array.isArray(r) ? r[0] : (r || 0); rr = Math.max(0, Math.min(rr, Math.abs(w) / 2, Math.abs(h) / 2));
    if (rr <= 0) return this.rect(x, y, w, h);
    this.moveTo(x + rr, y);
    this.ellipse(x + w - rr, y + rr, rr, rr, 0, -Math.PI / 2, 0); this.ellipse(x + w - rr, y + h - rr, rr, rr, 0, 0, Math.PI / 2);
    this.ellipse(x + rr, y + h - rr, rr, rr, 0, Math.PI / 2, Math.PI); this.ellipse(x + rr, y + rr, rr, rr, 0, Math.PI, Math.PI * 1.5);
    this.cur.circle = null; this.closePath();
  }
  fill() {
    const col = this.col(this.fillStyle);
    for (const s of this.subs) {
      if (s.circle) { this.out.push(3, col, s.circle[0], s.circle[1], s.circle[2]); continue; }
      const n = s.p.length / 2; if (n < 3) continue;
      this.out.push(1, col, n); for (const v of s.p) this.out.push(v);
    }
  }
  stroke() {
    const col = this.col(this.strokeStyle), w = this.lineWidth * this.sc(), round = this.lineCap === 'round' || this.lineJoin === 'round' ? 1 : 0;
    for (const s of this.subs) {
      let pts = s.p; if (pts.length < 4) continue;
      if (s.closed) pts = pts.concat([pts[0], pts[1]]);
      if (this.dash && this.dash.length) { for (const d of this.dashed(pts)) this.pushStroke(col, w, 0, round, d); }
      else this.pushStroke(col, w, s.closed ? 1 : 0, round, s.closed ? s.p : pts);
    }
  }
  pushStroke(col, w, closed, round, pts) { const n = pts.length / 2; if (n < 2) return; this.out.push(2, col, w, closed, round, n); for (const v of pts) this.out.push(v); }
  dashed(pts) {   // Linienzug in Striche zerlegen (Muster in Weltkoordinaten → Bildschirm)
    const pat = this.dash.map(d => d * this.sc()), res = []; let pi = 0, left = pat[0], on = true, cur = [pts[0], pts[1]];
    for (let i = 2; i < pts.length; i += 2) {
      let x0 = pts[i - 2], y0 = pts[i - 1]; const x1 = pts[i], y1 = pts[i + 1]; let segLen = Math.hypot(x1 - x0, y1 - y0);
      while (segLen > 1e-6) {
        const step = Math.min(left, segLen), t = step / segLen, nx = x0 + (x1 - x0) * t, ny = y0 + (y1 - y0) * t;
        if (on) cur.push(nx, ny);
        segLen -= step; left -= step; x0 = nx; y0 = ny;
        if (left <= 1e-6) { if (on && cur.length >= 4) res.push(cur); on = !on; pi = (pi + 1) % pat.length; left = pat[pi] || 1; cur = [x0, y0]; }
      }
    }
    if (on && cur.length >= 4) res.push(cur);
    return res;
  }
  fillRect(x, y, w, h) {
    if (this.fillStyle instanceof NativeGrad && this.fillStyle.kind === 'lin') {
      const a = this.tp(x, y), b = this.tp(x + w, y), c = this.tp(x + w, y + h), d = this.tp(x, y + h);
      this.out.push(5, packColor(parseColor(this.fillStyle.first()), this.globalAlpha), packColor(parseColor(this.fillStyle.last()), this.globalAlpha), ...a, ...b, ...c, ...d);
      return;
    }
    const subs = this.subs, cur = this.cur; this.beginPath(); this.rect(x, y, w, h); this.fill(); this.subs = subs; this.cur = cur;
  }
  strokeRect(x, y, w, h) { const subs = this.subs, cur = this.cur; this.beginPath(); this.rect(x, y, w, h); this.stroke(); this.subs = subs; this.cur = cur; }
  // Texte: auf die echte (transparente) Canvas
  syncText() {
    const r = this.real, m = this.m; r.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]);
    r.font = this.font; r.textAlign = this.textAlign; r.textBaseline = this.textBaseline; r.globalAlpha = this.globalAlpha; r.lineWidth = this.lineWidth;
    r.fillStyle = this.fillStyle instanceof NativeGrad ? this.fillStyle.last() : this.fillStyle;
    r.strokeStyle = this.strokeStyle instanceof NativeGrad ? this.strokeStyle.last() : this.strokeStyle;
    r.lineJoin = 'round'; r.shadowBlur = 0;
  }
  fillText(t, x, y, mw) { this.syncText(); mw == null ? this.real.fillText(t, x, y) : this.real.fillText(t, x, y, mw); }
  strokeText(t, x, y, mw) { this.syncText(); mw == null ? this.real.strokeText(t, x, y) : this.real.strokeText(t, x, y, mw); }
  measureText(t) { this.real.font = this.font; return this.real.measureText(t); }
  drawImage() { }
  texQuad(id, x, y, w, h, u0, v0, u1, v1) {
    if (!id) return;
    const a = this.tp(x, y), b = this.tp(x + w, y), c = this.tp(x + w, y + h), d = this.tp(x, y + h);
    this.out.push(6, id, this.globalAlpha, a[0], a[1], u0, v0, b[0], b[1], u1, v0, c[0], c[1], u1, v1, d[0], d[1], u0, v1);
  }
}

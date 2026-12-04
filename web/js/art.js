'use strict';
/* ===== Bilder (optional, z. B. von Gemini gemalt) =====
   Liegen unter web/assets/art/ und stehen in assets/art/manifest.js (erzeugt von tools/import_art.py).
   Schlüssel = Dateiname ohne Endung, z. B. "bg-sky", "tile-lava", "obj-crate".
   Fehlt ein Bild, zeichnet das Spiel alles selbst – das Spiel ist mit und ohne Bilder vollständig. */
const Art = {
  files: {}, ready: {}, wait: {}, texIds: {}, pats: {}, nextTex: 1, started: false,
  init() {
    if (this.started) return; this.started = true;
    for (const f of (window.ART_FILES || [])) {
      const key = f.replace(/\.[a-z0-9]+$/i, ''), im = new Image();
      this.files[key] = 'assets/art/' + f;
      im.onload = () => { this.ready[key] = im; for (const cb of this.wait[key] || []) cb(im); delete this.wait[key]; };
      im.onerror = () => console.warn('Bild fehlt:', f);
      im.src = this.files[key];
    }
  },
  has(key) { this.init(); return !!this.files[key]; },
  url(key) { this.init(); return this.files[key] || null; },
  get(key) { return this.ready[key] || null; },
  /* cb(img) sobald das Bild geladen ist (sofort, wenn schon da) */
  when(key, cb) { if (!this.has(key)) return false; const im = this.get(key); if (im) cb(im); else (this.wait[key] = this.wait[key] || []).push(cb); return true; },
  /* iOS (Swift/Metal): Bild einmalig als Textur übergeben, danach nur noch die Nummer */
  tex(key) {
    const im = this.get(key); if (!im) return 0;
    let id = this.texIds[key]; if (id) return id;
    id = this.texIds[key] = this.nextTex++;
    try {
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
      cv.getContext('2d').drawImage(im, 0, 0);
      webkit.messageHandlers.sdTex.postMessage({ id, data: cv.toDataURL(key.startsWith('obj-') ? 'image/png' : 'image/jpeg', .9) });
    } catch (e) { console.error(e); }
    return id;
  },
  /* Bildausschnitt (u/v 0–1) in ein Rechteck zeichnen */
  rect(c, key, x, y, w, h, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    const im = this.get(key); if (!im) return false;
    if (c instanceof NativeRec) return c.texQuad(this.tex(key), x, y, w, h, u0, v0, u1, v1), true;
    const W = im.naturalWidth, H = im.naturalHeight;
    c.drawImage(im, u0 * W, v0 * H, (u1 - u0) * W, (v1 - v0) * H, x, y, w, h); return true;
  },
  /* Rechteck mit gekacheltem Bild füllen (Kachelgröße in Weltkoordinaten, am Weltraster ausgerichtet) */
  tile(c, key, x, y, w, h, size) {
    const im = this.get(key); if (!im) return false;
    if (c instanceof NativeRec) return c.texQuad(this.tex(key), x, y, w, h, x / size, y / size, (x + w) / size, (y + h) / size), true;
    let p = this.pats[key];
    if (!p) { p = this.pats[key] = c.createPattern(im, 'repeat'); }
    p.setTransform(new DOMMatrix([size / im.naturalWidth, 0, 0, size / im.naturalHeight, 0, 0]));
    c.fillStyle = p; c.fillRect(x, y, w, h); return true;
  }
};

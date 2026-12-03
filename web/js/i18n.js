'use strict';
/* ===== Sprachen: Deutsch (Quelle), English, Русский, Español, 中文 =====
   Alle sichtbaren Texte laufen durch tr(): beim Erzeugen von Bedienelementen (el) und beim Zeichnen auf dem Canvas.
   Schlüssel ist der deutsche Text; {0}, {1} … sind Platzhalter für Zahlen/Namen (werden selbst wieder übersetzt). */
const LANGS = [['de', 'Deutsch'], ['en', 'English'], ['ru', 'Русский'], ['es', 'Español'], ['zh', '中文']];
const I18N = { en: {}, ru: {}, es: {}, zh: {} };     // wird von i18n-data.js befüllt
const I18N_MISSING = new Set();                        // für Tests: Texte ohne Übersetzung
let _lang = 'de', _cache = new Map(), _patterns = null;

function detectLang() {
  const n = (navigator.language || 'de').slice(0, 2).toLowerCase();
  return LANGS.some(l => l[0] === n) ? n : 'en';
}
function curLang() { return _lang; }
function setLang(l) {
  _lang = LANGS.some(x => x[0] === l) ? l : 'de'; _cache = new Map(); _patterns = null;
  document.documentElement.lang = _lang;
  document.body && document.body.classList.toggle('cjk', _lang === 'zh');
}
function compilePatterns() {
  const d = I18N[_lang] || {}; _patterns = [];
  for (const k in d) if (k.includes('{')) {
    const re = new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d)\}/g, '(.+?)') + '$');
    const generic = k.replace(/\{\d\}/g, '').replace(/[^A-Za-zÄÖÜäöüß]/g, '').length < 3;   // z. B. „{0}: {1}“
    _patterns.push([re, d[k], generic]);
  }
  _patterns.sort((a, b) => b[0].source.length - a[0].source.length);   // spezifischere Muster zuerst
}
/** Übersetzt einen deutschen Text in die aktuelle Sprache (unbekannte Texte bleiben unverändert). */
function tr(s) {
  if (_lang === 'de' || s == null) return s;
  s = String(s);
  if (!/[A-Za-zÄÖÜäöüß]/.test(s)) return s;
  if (_cache.has(s)) return _cache.get(s);
  const out = trInner(s);
  if (_cache.size > 4000) _cache.clear();
  _cache.set(s, out); return out;
}
function trInner(s) {
  const d = I18N[_lang] || {};
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), pre = m[1], core = m[2], post = m[3];
  if (d[core] != null) return pre + d[core] + post;
  if (!_patterns) compilePatterns();
  const split = seps => { for (const sep of seps) if (core.includes(sep)) return pre + core.split(sep).map(p => tr(p)).join(sep) + post; return null; };
  const pat = generic => { for (const [re, val, g] of _patterns) { if (g !== generic) continue; const x = core.match(re); if (x && !re.source.includes('–') && x.slice(1).some(g => g.includes(' – '))) continue; if (x) return pre + val.replace(/\{(\d)\}/g, (_, i) => tr(x[+i + 1])) + post; } return null; };
  // Reihenfolge: HUD-Trenner „·“ → spezifische Muster → Trenner „–“/„+“ → allgemeine Muster („{0}: {1}“ …)
  const r = split(['  ·  ', ' · ']) || pat(false) || split([' – ', ' + ']) || pat(true);
  if (r != null) return r;
  if (/[A-Za-zÄÖÜäöüß]{2}/.test(core) && !/^(CPU|LAN|FFA|EVO|GO!|WASD|IJKL|XP|HP|KO|K\.O\.!?|Pad \d|Num|x\d+|Lv \d+|Stick \d)$/.test(core)) I18N_MISSING.add(core);
  return s;
}

/* Canvas-Texte (Banner, Namen, Schadenstexte, HUD) ebenfalls übersetzen */
(function patchCanvas() {
  const P = CanvasRenderingContext2D.prototype, f = P.fillText, st = P.strokeText;
  P.fillText = function (t, x, y, mw) { return mw == null ? f.call(this, tr(t), x, y) : f.call(this, tr(t), x, y, mw); };
  P.strokeText = function (t, x, y, mw) { return mw == null ? st.call(this, tr(t), x, y) : st.call(this, tr(t), x, y, mw); };
  const mt = P.measureText; P.measureText = function (t) { return mt.call(this, tr(t)); };
})();

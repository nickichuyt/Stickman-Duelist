'use strict';
/* ===== Grundlagen: Mathe, Speicher, Eingabe, Sound ===== */
const GAME_NAME = 'Stickman Duelist';
const W = 1600, H = 900, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const approach = (v, t, d) => v < t ? Math.min(t, v + d) : Math.max(t, v - d);
function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
const angLerp = (a, b, t) => a + angDiff(a, b) * t;
function angApproach(a, b, s) { const d = angDiff(a, b); return Math.abs(d) < s ? b : a + Math.sign(d) * s; }
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = clamp(t, 0, 1);
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function seeded(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const $ = (q, r = document) => r.querySelector(q);
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k]; if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'value') e.value = v;
    else if (k === 'checked') e.checked = !!v;
    else if ((k === 'title' || k === 'placeholder') && typeof tr === 'function') e.setAttribute(k, tr(v));
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(3)) { if (c == null || c === false) continue; e.append(c.nodeType ? c : document.createTextNode(typeof tr === 'function' ? tr(c) : c)); }
  return e;
}
function todayStr(d = new Date()) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

/* ===== Speicherstand ===== */
const SAVE_KEY = 'stickman_duelist_v1';
const Save = {
  data: null,
  def() {
    return {
      coins: 150, xp: 0, level: 1, lastLogin: '', streak: 0,
      unlocked: [], wlv: {}, mastery: {}, masteryOn: {},
      hats: ['none', 'cap'], bgs: ['auto'], bg: 'auto',
      profiles: [
        { name: 'Spieler 1', color: '#3fa9ff', color2: '#3fa9ff', hat: 'none', lefty: false, weapon: 'random' },
        { name: 'Spieler 2', color: '#ff4b5c', color2: '#ff4b5c', hat: 'none', lefty: false, weapon: 'random' },
        { name: 'Spieler 3', color: '#4bdc6a', color2: '#4bdc6a', hat: 'none', lefty: false, weapon: 'random' },
        { name: 'Spieler 4', color: '#ffd34b', color2: '#ffd34b', hat: 'none', lefty: false, weapon: 'random' }],
      nameChanges: 0, dailySeen: '',
      maps: [],
      settings: { lang: '', volume: .5, gravity: true, instantKO: true, shield: true, physics: 'modern', upgrades: true, cpu: 2, dmgNums: true },
      boss: { chapter: 1, fight: 0 }, stats: { wins: 0, kos: 0, games: 0 }, survBest: [0, 0, 0]
    };
  },
  load() {
    let d = null; try { d = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { }
    const def = this.def();
    this.data = Object.assign(def, d || {});
    this.data.settings = Object.assign(this.def().settings, (d && d.settings) || {});
    if (!this.data.settings.lang) this.data.settings.lang = typeof detectLang === 'function' ? detectLang() : 'de';
    if (typeof setLang === 'function') setLang(this.data.settings.lang);
    this.data.profiles.forEach((p, i) => { const df = this.def().profiles[i]; for (const k in df) if (p[k] == null) p[k] = k === 'color2' ? p.color : df[k]; });
    for (const w of WEAPONS) if (w.price === 0 && !this.data.unlocked.includes(w.id)) this.data.unlocked.push(w.id);
    this.save();
  },
  save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { } },
  reset() { localStorage.removeItem(SAVE_KEY); this.load(); }
};
function xpNeed(l) { return 60 + l * 25; }
function addXP(n) {
  const d = Save.data; d.xp += Math.round(n);
  while (d.xp >= xpNeed(d.level)) {
    d.xp -= xpNeed(d.level); d.level++;
    toast('Level ' + d.level + ' erreicht! +25 Münzen' + (d.level === 12 ? ' – Boss-Kampf freigeschaltet!' : ''), 'star');
    d.coins += 25; Sfx.play('coin');
  }
  Save.save();
}
function addCoins(n) { Save.data.coins += Math.round(n); Save.save(); }
/* Tägliche Belohnungen: 5-Tage-Serie, wird im Dialog abgeholt (keine Werbung) */
const DAILY = [{ coins: 50 }, { coins: 100 }, { weapon: 'soap', alt: 150 }, { coins: 150 }, { weapon: 'plasma', alt: 250 }];
function dailyState() {
  const d = Save.data, t = todayStr();
  if (d.lastLogin === t) return { claimable: false, day: d.streak || 1 };
  const y = new Date(); y.setDate(y.getDate() - 1);
  return { claimable: true, day: d.lastLogin === todayStr(y) ? (d.streak % 5) + 1 : 1 };
}
function claimDaily() {
  const st = dailyState(); if (!st.claimable) return null;
  const d = Save.data; d.streak = st.day; d.lastLogin = todayStr();
  const r = DAILY[st.day - 1]; let txt;
  if (r.weapon && !d.unlocked.includes(r.weapon)) { d.unlocked.push(r.weapon); txt = 'Neue Waffe: ' + WMAP[r.weapon].name; }
  else { const c = r.coins || r.alt; d.coins += c; txt = '+' + c + ' Münzen'; }
  Save.save(); Sfx.play('coin'); return txt;
}
function toast(msg, icon, ms = 2800) {
  if (typeof icon === 'number') { ms = icon; icon = null; }
  const t = el('div', { class: 'toast' }, icon && window.ICON ? el('span', { class: 'ti', html: ICON(icon, 20) }) : null, el('span', {}, msg));
  $('#toasts').append(t); setTimeout(() => t.remove(), ms);
}

/* ===== Eingabe ===== */
const Keys = {};
addEventListener('keydown', e => {
  const tg = e.target.tagName;
  if (tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA') return;
  Keys[e.code] = true;
  if (/^(Arrow|Space|Slash|Period|Comma|Numpad)/.test(e.code) && (window.G && G.running)) e.preventDefault();
  if (window.onGameKey) onGameKey(e);
});
addEventListener('keyup', e => { Keys[e.code] = false; });
addEventListener('blur', () => { for (const k in Keys) Keys[k] = false; });

const SCHEMES = {
  solo: { type: 'kb', name: 'Tastatur Solo: WASD/Pfeile · F/J Angriff · G/K Skill', up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], atk: ['KeyF', 'KeyJ', 'Space'], skl: ['KeyG', 'KeyK'] },
  kb1: { type: 'kb', name: 'Tastatur 1: WASD · F Angriff · G Skill', up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], atk: ['KeyF'], skl: ['KeyG'] },
  kb2: { type: 'kb', name: 'Tastatur 2: Pfeile · . Angriff · - Skill', up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], atk: ['Period'], skl: ['Slash'] },
  kb3: { type: 'kb', name: 'Tastatur 3: IJKL · O Angriff · P Skill', up: ['KeyI'], down: ['KeyK'], left: ['KeyJ'], right: ['KeyL'], atk: ['KeyO'], skl: ['KeyP'] },
  kb4: { type: 'kb', name: 'Tastatur 4: Num 8/4/5/6 · Num7 Angriff · Num9 Skill', up: ['Numpad8'], down: ['Numpad5'], left: ['Numpad4'], right: ['Numpad6'], atk: ['Numpad7'], skl: ['Numpad9'] },
  pad1: { type: 'pad', index: 0, name: 'Gamepad 1 (Stick, Flick = Skill)' },
  pad2: { type: 'pad', index: 1, name: 'Gamepad 2 (Stick, Flick = Skill)' },
  pad3: { type: 'pad', index: 2, name: 'Gamepad 3 (Stick, Flick = Skill)' },
  pad4: { type: 'pad', index: 3, name: 'Gamepad 4 (Stick, Flick = Skill)' },
  touch: { type: 'touch', zone: 'all', name: 'Touch: Ein-Joystick (Flick = Skill)' },
  touchL: { type: 'touch', zone: 'L', name: 'Touch links (2 Spieler am Handy)' },
  touchR: { type: 'touch', zone: 'R', name: 'Touch rechts (2 Spieler am Handy)' }
};
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const mkJoy = () => ({ active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 });
const TJS = { all: mkJoy(), L: mkJoy(), R: mkJoy() };
const TJ = TJS.all;
let touchSplit = false;   // true, wenn zwei Spieler je eine Bildschirmhälfte nutzen
function initTouch(cv) {
  cv.addEventListener('touchstart', e => {
    if (!G.running) return;
    for (const t of e.changedTouches) {
      const z = touchSplit ? (t.clientX < innerWidth / 2 ? TJS.L : TJS.R) : TJS.all;
      if (z.id === null) { z.id = t.identifier; z.ox = t.clientX; z.oy = t.clientY; z.active = true; z.x = z.y = 0; }
    }
    e.preventDefault();
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) for (const z of Object.values(TJS)) if (t.identifier === z.id) {
      let dx = (t.clientX - z.ox) / 60, dy = (t.clientY - z.oy) / 60; const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; } z.x = dx; z.y = dy;
    }
    e.preventDefault();
  }, { passive: false });
  const end = e => { for (const t of e.changedTouches) for (const z of Object.values(TJS)) if (t.identifier === z.id) { z.id = null; z.active = false; z.x = z.y = 0; } };
  cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
}
const anyKey = arr => arr.some(k => Keys[k]);
class Controller {
  constructor(scheme) { this.scheme = scheme; this.pushT = -1; this.maxDir = { x: 0, y: 0 }; this.prevSkl = false; }
  poll(now) {
    const s = SCHEMES[this.scheme] || SCHEMES.kb1; let x = 0, y = 0, atk = false, skl = false;
    if (s.type === 'kb') {
      x = (anyKey(s.right) ? 1 : 0) - (anyKey(s.left) ? 1 : 0);
      y = (anyKey(s.down) ? 1 : 0) - (anyKey(s.up) ? 1 : 0);
      atk = anyKey(s.atk); skl = anyKey(s.skl);
    } else if (s.type === 'pad') {
      const gp = navigator.getGamepads ? navigator.getGamepads()[s.index] : null;
      if (gp) {
        x = gp.axes[0] || 0; y = gp.axes[1] || 0;
        if (Math.abs(x) < .22) x = 0; if (Math.abs(y) < .22) y = 0;
        const b = i => gp.buttons[i] && gp.buttons[i].pressed;
        if (b(14)) x = -1; if (b(15)) x = 1; if (b(12) || b(0)) y = -1; if (b(13) || b(4) || b(5)) y = 1;
        atk = b(2) || b(7); skl = b(1) || b(3) || b(6);
      }
    } else if (s.type === 'touch') {
      const z = TJS[s.zone || 'all']; x = z.x; y = z.y; atk = z.active && Math.hypot(x, y) > .45;
    }
    const m = Math.min(1, Math.hypot(x, y)); let flick = null;
    if (s.type !== 'kb') { // Flick: schnelles Ausschlagen + Loslassen
      if (m > .6) { if (this.pushT < 0) this.pushT = now; this.maxDir = { x, y }; }
      else if (m < .3 && this.pushT >= 0) { if (now - this.pushT < .2) flick = { ...this.maxDir }; this.pushT = -1; }
    }
    const sp = skl && !this.prevSkl; this.prevSkl = skl;
    return { x, y, atk, skl: sp || !!flick, flick };
  }
}

/* ===== Sound (synthetisch, keine Dateien nötig) ===== */
const Sfx = {
  ctx: null, master: null, nb: null, last: {},
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
      const b = this.ctx.createBuffer(1, this.ctx.sampleRate * .6, this.ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = b;
    } catch (e) { this.ctx = null; }
  },
  tone(f1, f2, dur, type = 'square', vol = .2) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + .02);
  },
  noise(dur, vol, freq) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s.buffer = this.nb; f.type = 'lowpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur);
  },
  play(n) {
    if (!this.ctx || !Save.data || (window.G && G.mode && G.mode.demo)) return;
    const now = performance.now(); if (this.last[n] && now - this.last[n] < 35) return; this.last[n] = now;
    this.master.gain.value = Save.data.settings.volume;
    try {
      switch (n) {
        case 'hit': this.noise(.12, .35, 1400); this.tone(220, 70, .1, 'square', .12); break;
        case 'swing': this.noise(.08, .12, 3500); break;
        case 'shoot': this.tone(900, 260, .08, 'square', .08); break;
        case 'boom': this.noise(.55, .55, 380); this.tone(120, 30, .45, 'sine', .4); break;
        case 'jump': this.tone(280, 620, .12, 'triangle', .1); break;
        case 'ko': this.tone(700, 60, .55, 'sawtooth', .18); break;
        case 'coin': this.tone(880, 1500, .14, 'square', .08); break;
        case 'click': this.tone(520, 520, .04, 'square', .06); break;
        case 'shield': this.tone(1300, 800, .08, 'sine', .12); break;
        case 'skill': this.tone(380, 1200, .2, 'sawtooth', .09); break;
        case 'splash': this.noise(.3, .3, 900); break;
        case 'win': [0, 1, 2].forEach(i => setTimeout(() => this.tone(520 * (1 + i * .26), 900, .25, 'square', .1), i * 120)); break;
      }
    } catch (e) { }
  }
};
addEventListener('pointerdown', () => Sfx.init());
addEventListener('keydown', () => Sfx.init());

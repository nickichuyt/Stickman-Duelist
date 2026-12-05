'use strict';
/* ===== Eingabe: automatische Geräte-Erkennung, Tastatur, Controller, feste Touch-Bedienung =====
   - Ein Spieler am Gerät: Schema "auto" – Tastatur, jeder Controller und Touch funktionieren gleichzeitig.
   - Mehrere Spieler am Gerät: Tastatur wird automatisch aufgeteilt (WASD, Pfeile, IJKL, Nummernblock);
     wird ein neuer Controller benutzt, fragt das Spiel, welcher Spieler ihn hält (PadPrompt).
   - Touch: fester Joystick + Knöpfe (Angriff, Skill, Sprung) in der Farbe des Sticks, in der Pause verschiebbar.
   - Ein-Stick-Steuerung (Standard, Einstellung "oneStick"): alles mit einem Joystick (Touch-Joystick oder Controller-Stick).
     Halten = laufen, angegriffen und geschossen wird automatisch, sobald ein Treffer möglich ist;
     runter = Schild, hoch = Sprung; Loslassen = Skill. Kein Schnippen mehr. */
const oneStick = () => !(Save.data && Save.data.settings.oneStick === false);
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const Devices = { keyboard: !isTouch, keyboardUsed: false };
addEventListener('keydown', e => { if (/^(Key|Arrow|Digit|Numpad|Space|Enter|Shift)/.test(e.code)) { Devices.keyboard = true; Devices.keyboardUsed = true; } });

const SCHEMES = {
  auto: { type: 'auto', name: 'Automatisch (Tastatur, Controller und Touch)' },
  solo: { type: 'kb', name: 'Tastatur Solo: WASD/Pfeile · F/J Angriff · G/K Skill', up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], atk: ['KeyF', 'KeyJ', 'Space', 'Enter'], skl: ['KeyG', 'KeyK', 'KeyE', 'ShiftLeft', 'ShiftRight'] },
  kb1: { type: 'kb', name: 'Tastatur 1: WASD · F Angriff · G Skill', up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], atk: ['KeyF'], skl: ['KeyG'] },
  kb2: { type: 'kb', name: 'Tastatur 2: Pfeile · . Angriff · - Skill', up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], atk: ['Period'], skl: ['Slash'] },
  kb3: { type: 'kb', name: 'Tastatur 3: IJKL · O Angriff · P Skill', up: ['KeyI'], down: ['KeyK'], left: ['KeyJ'], right: ['KeyL'], atk: ['KeyO'], skl: ['KeyP'] },
  kb4: { type: 'kb', name: 'Tastatur 4: Num 8/4/5/6 · Num7 Angriff · Num9 Skill', up: ['Numpad8'], down: ['Numpad5'], left: ['Numpad4'], right: ['Numpad6'], atk: ['Numpad7'], skl: ['Numpad9'] },
  pad1: { type: 'pad', index: 0, name: 'Controller 1' }, pad2: { type: 'pad', index: 1, name: 'Controller 2' },
  pad3: { type: 'pad', index: 2, name: 'Controller 3' }, pad4: { type: 'pad', index: 3, name: 'Controller 4' },
  touch: { type: 'touch', zone: 'all', name: 'Touch' },
  touchL: { type: 'touch', zone: 'L', name: 'Touch links (2 Spieler am Handy)' },
  touchR: { type: 'touch', zone: 'R', name: 'Touch rechts (2 Spieler am Handy)' }
};
/* ---------- Remapping (frei belegbare Tasten) ---------- */
const KB_ACTIONS = [['up', 'Hoch / Sprung'], ['down', 'Runter / Schild'], ['left', 'Links'], ['right', 'Rechts'], ['atk', 'Angriff'], ['skl', 'Skill']];
const PAD_ACTIONS = [['jump', 'Sprung'], ['shield', 'Schild'], ['atk', 'Angriff'], ['skl', 'Skill']];
const KB_SCHEMES = ['solo', 'kb1', 'kb2', 'kb3', 'kb4'];
const KB_DEFAULTS = {};
for (const id of KB_SCHEMES) { KB_DEFAULTS[id] = {}; for (const [a] of KB_ACTIONS) KB_DEFAULTS[id][a] = SCHEMES[id][a].slice(); }
const PAD_DEFAULT = { jump: [0, 12], shield: [4, 5, 13], atk: [2, 7], skl: [1, 3, 6] };
const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3', '↑', '↓', '←', '→', 'Home'];
function keyLabel(code) {
  const m = { Space: 'Leertaste', Enter: 'Enter', ShiftLeft: 'Shift', ShiftRight: 'Shift rechts', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Period: '.', Slash: '-', Comma: ',', Minus: 'ß', Backspace: '⌫', Tab: 'Tab', ControlLeft: 'Strg', AltLeft: 'Alt' };
  if (m[code]) return m[code];
  if (/^Key/.test(code)) return code.slice(3);
  if (/^Digit/.test(code)) return code.slice(5);
  if (/^Numpad/.test(code)) return 'Num ' + code.slice(6);
  return code;
}
function padMap() { return Object.assign({}, PAD_DEFAULT, (Save.data && Save.data.settings.padmap) || {}); }
/** Eigene Belegungen aus dem Spielstand übernehmen und Namen der Schemata aktualisieren */
function applyKeymap() {
  const km = (Save.data && Save.data.settings.keymap) || {};
  for (const id of KB_SCHEMES) for (const [a] of KB_ACTIONS) SCHEMES[id][a] = ((km[id] && km[id][a]) || KB_DEFAULTS[id][a]).slice();
  const k = (id, a) => keyLabel(SCHEMES[id][a][0]);
  SCHEMES.solo.name = `Tastatur Solo: ${k('solo', 'up')}${k('solo', 'left')}${k('solo', 'down')}${k('solo', 'right')} · ${k('solo', 'atk')} Angriff · ${k('solo', 'skl')} Skill`;
  for (const n of [1, 2, 3, 4]) { const id = 'kb' + n; SCHEMES[id].name = `Tastatur ${n}: ${k(id, 'up')}/${k(id, 'left')}/${k(id, 'down')}/${k(id, 'right')} · ${k(id, 'atk')} Angriff · ${k(id, 'skl')} Skill`; }
}
function setKey(id, action, code) {
  const S = Save.data.settings; S.keymap = S.keymap || {}; S.keymap[id] = S.keymap[id] || {};
  S.keymap[id][action] = [code]; Save.save(); applyKeymap();
}
function setPadButton(action, idx) { const S = Save.data.settings; S.padmap = S.padmap || {}; S.padmap[action] = [idx]; Save.save(); }
function resetKeymap(id) { const S = Save.data.settings; if (id === 'pad') S.padmap = {}; else if (S.keymap) delete S.keymap[id]; Save.save(); applyKeymap(); }

const anyKey = arr => arr.some(k => Keys[k]);
function readKb(s) {
  return { x: (anyKey(s.right) ? 1 : 0) - (anyKey(s.left) ? 1 : 0), y: (anyKey(s.down) ? 1 : 0) - (anyKey(s.up) ? 1 : 0), atk: anyKey(s.atk), skl: anyKey(s.skl), analog: false };
}

/* ---------- Maus: die Waffe zeigt mit der Spitze zum Mauszeiger, Linksklick = Angriff, Rechtsklick = Skill ---------- */
const Mouse = { x: 0, y: 0, on: false, t: 0, atk: false, skl: false };
addEventListener('mousemove', e => {
  if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;   // vom Touch erzeugte Mausereignisse ignorieren
  Mouse.x = e.clientX; Mouse.y = e.clientY; Mouse.on = true; Mouse.t = performance.now();
});
function initMouse(cv) {
  cv.addEventListener('mousedown', e => { if (e.button === 0) Mouse.atk = true; if (e.button === 2) Mouse.skl = true; Mouse.on = true; Mouse.t = performance.now(); });
  addEventListener('mouseup', e => { if (e.button === 0) Mouse.atk = false; if (e.button === 2) Mouse.skl = false; });
  cv.addEventListener('contextmenu', e => { if (G.running) e.preventDefault(); });
  addEventListener('blur', () => { Mouse.atk = Mouse.skl = false; });
}
/** Mauszeiger in Spielwelt-Koordinaten */
function mouseWorld() { return { x: Math.round((Mouse.x * R.dpr - R.ox) / R.sc), y: Math.round((Mouse.y * R.dpr - R.oy) / R.sc) }; }
const MOUSE_SCHEMES = ['auto', 'solo', 'kb1'];   // die Maus gehört dem (ersten) Tastatur-Spieler

/* ---------- Controller ---------- */
const Pads = {
  assigned: {},   // Index → fest einem Spieler zugeordnet (oder 'skip' = nicht fragen)
  prev: {},
  list() { try { return navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : []; } catch (e) { return []; } },
  get(i) { return this.list().find(g => g.index === i) || null; },
  read(gp) {
    const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), pm = padMap(), any = l => l.some(b);
    let x = gp.axes[0] || 0, y = gp.axes[1] || 0;
    if (Math.abs(x) < .22) x = 0; if (Math.abs(y) < .22) y = 0;
    if (b(14)) x = -1; if (b(15)) x = 1;
    if (any(pm.shield)) y = 1;                 // Schild (Standard: Schultertasten, Steuerkreuz runter)
    if (any(pm.jump)) y = -1;                  // Sprung aufladen (Standard: A, Steuerkreuz hoch)
    return { x, y, atk: any(pm.atk), skl: any(pm.skl), analog: true };
  },
  /** erste gerade gedrückte Taste irgendeines Controllers (für das Remapping) */
  pressedButton() { for (const gp of this.list()) { const i = gp.buttons.findIndex(x => x.pressed); if (i >= 0) return i; } return -1; },
  /** Controller, die gerade aktiv geworden sind (Taste gedrückt oder Stick bewegt) */
  activity() {
    const out = [];
    for (const gp of this.list()) {
      const any = gp.buttons.some(x => x.pressed) || Math.hypot(gp.axes[0] || 0, gp.axes[1] || 0) > .7;
      if (any && !this.prev[gp.index]) out.push(gp.index);
      this.prev[gp.index] = any;
    }
    return out;
  }
};
addEventListener('gamepaddisconnected', e => { delete Pads.assigned[e.gamepad.index]; });

/* ---------- Touch: feste Bedienelemente ---------- */
const TOUCH_DEF = { joy: { x: .13, y: .74, r: 62 }, jmp: { x: .82, y: .56, r: 36 }, skl: { x: .70, y: .80, r: 40 }, atk: { x: .87, y: .78, r: 50 } };
const mkZone = () => ({ joy: { id: null, x: 0, y: 0 }, btn: { atk: null, skl: null, jmp: null } });
let touchSplit = false;
const TouchUI = {
  z: { all: mkZone(), L: mkZone(), R: mkZone() }, edit: false, drag: null,
  rect(zone) { const w = innerWidth, h = innerHeight; return zone === 'L' ? { x: 0, y: 0, w: w / 2, h } : zone === 'R' ? { x: w / 2, y: 0, w: w / 2, h } : { x: 0, y: 0, w, h }; },
  layout(zone) {
    const custom = ((Save.data && Save.data.settings.touchLayout) || {})[zone] || {}, r = this.rect(zone), out = {};
    const scale = clamp(Math.min(r.w / 700, r.h / 430), .72, 1.15);
    for (const k in TOUCH_DEF) {
      const d = TOUCH_DEF[k], c = custom[k];
      let fx = c ? c.x : d.x; const fy = c ? c.y : d.y;
      if (!c && zone === 'R') fx = 1 - fx;
      out[k] = { x: r.x + fx * r.w, y: r.y + fy * r.h, r: d.r * scale };
    }
    return out;
  },
  /** Welche Touch-Zonen gerade von lokalen Spielern benutzt werden → [{zone, color, fighter}] */
  active() {
    const res = [], seen = new Set();
    const add = (scheme, color, f) => {
      const s = SCHEMES[scheme]; if (!s) return;
      if (s.type === 'touch' || (s.type === 'auto' && isTouch)) { const zone = s.zone || 'all'; if (!seen.has(zone)) { seen.add(zone); res.push({ zone, color, f }); } }
    };
    if (G.client && Net.ctrls) Net.ctrls.forEach((c, k) => { const mine = G.fighters.find(f => f.mine && String(f.lanIdStr || '').endsWith('.' + k)) || G.fighters.find(f => f.mine); add(c.scheme, (mine && mine.color) || Save.data.profiles[k].color, mine); });
    else if (G.running && G.mode && !G.mode.demo) for (const f of G.fighters) if (f.ctrl) add(f.ctrl.scheme, f.color, f);
    touchSplit = seen.has('L') || seen.has('R');
    return res;
  },
  zoneAt(x) { return touchSplit ? (x < innerWidth / 2 ? 'L' : 'R') : 'all'; },
  read(zone) {
    const z = this.z[zone] || this.z.all;
    let y = z.joy.y; if (z.btn.jmp != null && y < .55) y = -1;
    return { x: z.joy.x, y, atk: z.btn.atk != null, skl: z.btn.skl != null, analog: true };
  },
  hit(zone, x, y) {
    if (oneStick()) return 'joy';   // Ein-Stick: die ganze Fläche steuert den Joystick
    const L = this.layout(zone);
    for (const k of ['atk', 'skl', 'jmp']) if (Math.hypot(x - L[k].x, y - L[k].y) < L[k].r * 1.35) return k;
    const r = this.rect(zone), j = L.joy;
    if (Math.hypot(x - j.x, y - j.y) < j.r * 2.6 || x < r.x + r.w * .45) return 'joy';
    return null;
  },
  setJoy(zone, x, y) {
    const j = this.layout(zone).joy, z = this.z[zone];
    let dx = (x - j.x) / j.r, dy = (y - j.y) / j.r; const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    z.joy.x = dx; z.joy.y = dy;
  },
  release(id) {
    for (const zone in this.z) {
      const z = this.z[zone];
      if (z.joy.id === id) { z.joy.id = null; z.joy.x = z.joy.y = 0; }
      for (const k in z.btn) if (z.btn[k] === id) z.btn[k] = null;
    }
  },
  saveDrag(x, y) {
    const d = this.drag, r = this.rect(d.zone), S = Save.data.settings;
    S.touchLayout = S.touchLayout || {}; S.touchLayout[d.zone] = S.touchLayout[d.zone] || {};
    S.touchLayout[d.zone][d.key] = { x: clamp((x - r.x) / r.w, .05, .95), y: clamp((y - r.y) / r.h, .12, .95) };
  },
  resetLayout() { Save.data.settings.touchLayout = {}; Save.save(); }
};
function initTouch(cv) {
  cv.addEventListener('touchstart', e => {
    if (!G.running) return;
    const zones = TouchUI.active();
    for (const t of e.changedTouches) {
      if (TouchUI.edit) {   // Verschiebe-Modus: Bedienelement greifen
        for (const { zone } of zones) { const L = TouchUI.layout(zone); for (const k in L) if ((!oneStick() || k === 'joy') && Math.hypot(t.clientX - L[k].x, t.clientY - L[k].y) < L[k].r * 1.4) { TouchUI.drag = { zone, key: k, id: t.identifier }; break; } if (TouchUI.drag) break; }
        continue;
      }
      const zone = TouchUI.zoneAt(t.clientX); if (!zones.some(a => a.zone === zone)) continue;
      const k = TouchUI.hit(zone, t.clientX, t.clientY), z = TouchUI.z[zone];
      if (k === 'joy' && z.joy.id === null) { z.joy.id = t.identifier; TouchUI.setJoy(zone, t.clientX, t.clientY); }
      else if (k && k !== 'joy') z.btn[k] = t.identifier;
    }
    e.preventDefault();
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      if (TouchUI.drag && TouchUI.drag.id === t.identifier) { TouchUI.saveDrag(t.clientX, t.clientY); continue; }
      for (const zone in TouchUI.z) if (TouchUI.z[zone].joy.id === t.identifier) TouchUI.setJoy(zone, t.clientX, t.clientY);
    }
    e.preventDefault();
  }, { passive: false });
  const end = e => {
    for (const t of e.changedTouches) {
      if (TouchUI.drag && TouchUI.drag.id === t.identifier) { TouchUI.drag = null; Save.save(); }
      TouchUI.release(t.identifier);
    }
  };
  cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
}

/* ---------- Steuerung eines Spielers ---------- */
class Controller {
  constructor(scheme) { this.scheme = scheme; this.held = false; this.heldDown = 0; this.prevSkl = false; this.src = isTouch ? 'a' : 'k'; this.aT = 0; }
  poll(now) {
    const s = SCHEMES[this.scheme] || SCHEMES.auto;
    let x = 0, y = 0, atk = false, skl = false, analog = false, sx = 0, sy = 0;
    const add = v => { if (Math.abs(v.x) > Math.abs(x)) x = v.x; if (Math.abs(v.y) > Math.abs(y)) y = v.y; atk = atk || v.atk; skl = skl || v.skl; analog = analog || v.analog;
      if (v.analog) { if (Math.abs(v.x) > Math.abs(sx)) sx = v.x; if (Math.abs(v.y) > Math.abs(sy)) sy = v.y; }
      if (Math.abs(v.x) > .2 || Math.abs(v.y) > .2 || v.atk || v.skl) { this.src = v.analog ? 'a' : 'k'; if (v.analog) this.aT = performance.now(); } };   // zuletzt benutztes Gerät
    if (s.type === 'kb') add(readKb(s));
    if (s.type === 'auto') add(readKb(SCHEMES.solo));
    if (s.type === 'pad') { const gp = Pads.get(s.index); if (gp) add(Pads.read(gp)); }
    if (s.type === 'auto') for (const gp of Pads.list()) if (!Pads.assigned[gp.index]) add(Pads.read(gp));
    if (s.type === 'touch' || (s.type === 'auto' && isTouch)) add(TouchUI.read(s.zone || 'all'));
    // Maus (nur der Tastatur-Spieler): solange sie nach dem letzten Controller-/Touch-Einsatz bewegt wurde
    const mouse = MOUSE_SCHEMES.includes(this.scheme) && Mouse.on && Mouse.t >= this.aT && !isTouch;
    if (mouse) { atk = atk || Mouse.atk; skl = skl || Mouse.skl; if (Mouse.atk || Mouse.skl) this.src = 'k'; }
    // Ein-Stick: Stick loslassen = Skill (nicht nach dem Schild); Angriff übernimmt das Spiel automatisch
    let rel = false; const one = oneStick();
    if (one && G.mode && G.mode.countdown > 0) { this.held = false; this.heldDown = 0; }
    else if (one) {
      const m = Math.hypot(sx, sy);
      if (m > .35) { this.held = true; this.heldDown = sy > .55 && Math.abs(sx) < .6 ? this.heldDown + 1 : 0; }
      else if (m < .2 && this.held) { this.held = false; rel = this.heldDown < 4; this.heldDown = 0; }
    }
    const sp = skl && !this.prevSkl; this.prevSkl = skl;
    return { x, y, atk, skl: sp || rel, flick: null, auto: one && this.src === 'a', mouse: mouse ? mouseWorld() : null };
  }
}

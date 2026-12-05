'use strict';
/* ===== Physik, Kämpfer (Ragdoll), Projektile, Effekte ===== */
const Phys = {
  presets: {
    modern: { name: 'Modern (Standard)', grav: 1700, knock: 1, stiff: .45, speed: 1, jump: 1 },
    retro1: { name: 'Retro-Edition I – schwer & langsam', grav: 2000, knock: .85, stiff: .6, speed: .85, jump: .95 },
    retro2: { name: 'Retro-Edition II – hohe Sprünge', grav: 1300, knock: 1, stiff: .45, speed: 1, jump: 1.1 },
    retro3: { name: 'Retro-Edition III – wilde Ragdolls', grav: 1700, knock: 1.25, stiff: .22, speed: 1.05, jump: 1 },
    retro4: { name: 'Retro-Edition IV – Rückstoß extrem', grav: 1600, knock: 1.6, stiff: .4, speed: 1.1, jump: 1.05 }
  }
};
const G = {
  running: false, paused: false, client: false, map: null, blocks: [], liquids: [], fighters: [], projs: [], parts: [], beams: [], summons: [], texts: [],
  time: 0, rules: {}, mode: null, shake: 0, ball: null, P: Phys.presets.modern, octo: null, base: null, theme: null, fxQueue: []
};
const SOLID = { solid: 1, ice: 1, jump: 1, crate: 1, move: 1, spike: 1, lava: 1, relic: 1, falling: 1 };
const solidB = b => SOLID[b.t] && !b.dead;
const boxHit = (a, b) => a.r > b.x && a.l < b.x + b.w && a.b > b.y && a.t < b.y + b.h;
function solidAt(x, y) { for (const b of G.blocks) if (solidB(b) && x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return b; return null; }
function groundBelow(x, y, maxD) {
  let best = null;
  for (const b of G.blocks) {
    if (!solidB(b) || x < b.x || x > b.x + b.w) continue;
    if (b.y >= y - 4 && b.y - y <= maxD && (!best || b.y < best.y)) best = { y: b.y, b, danger: b.t === 'spike' || b.t === 'lava' };
  }
  for (const l of G.liquids) {
    if (x < l.x || x > l.x + l.w) continue;
    if (l.y >= y - 4 && l.y - y <= maxD && (!best || l.y < best.y)) best = { y: l.y, danger: l.t === 'lava' || G.rules.instantKO };
  }
  return best;
}
function nearestPlatform(x, y) {
  let best = null, bd = 1e9;
  for (const b of G.blocks) {
    if (!solidB(b) || b.t === 'spike' || b.t === 'lava' || b.w < 50) continue;
    if (b.y < y - 260) continue;
    const cx = clamp(x, b.x + 25, b.x + b.w - 25), d = Math.abs(cx - x) + Math.max(0, b.y - y) * .3;
    if (d < bd) { bd = d; best = { x: cx, y: b.y, b }; }
  }
  return best;
}
function loadMap(m) {
  G.map = m;
  G.blocks = m.blocks.map(b => Object.assign({}, b, { bx: b.x, by: b.y, dx: 0, dy: 0, hp: b.t === 'crate' ? 40 : 0 }));
  G.liquids = (m.liquids || []).map(l => Object.assign({}, l));
  G.octo = (m.features || []).includes('octopus') && G.liquids.some(l => l.t === 'water') ? { state: 'idle', t: 0, next: rand(6, 10), h: 0 } : null;
  G.theme = THEMES[(Save.data && Save.data.bg !== 'auto') ? Save.data.bg : m.theme] || THEMES.sky;
}
function updateBlocks(dt) {
  let rem = false;
  for (const b of G.blocks) {
    if (b.t === 'move') {
      const ph = (G.time + (b.ph || 0)) * TAU / (b.per || 5);
      const nx = b.bx + (b.mx || 0) * Math.sin(ph), ny = b.by + (b.my || 0) * Math.sin(ph);
      b.dx = nx - b.x; b.dy = ny - b.y; b.x = nx; b.y = ny;
    } else if (b.t === 'laser') {
      const per = b.per || 3.5, t = (G.time + (b.off || 0)) % per;
      b.on = t < per * .45; b.warn = !b.on && t > per * .82;
    }
    if (b.temp != null) { b.temp -= dt; if (b.temp <= 0) rem = true; }
  }
  if (rem) G.blocks = G.blocks.filter(b => !(b.temp != null && b.temp <= 0));
}

/* ===== Partikel & Effekte ===== */
function burst(x, y, c, n = 8, sp = 250, sz = 4, life = .5, g = 600) {
  if (G.parts.length > 700) return;
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(sp * .3, sp); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(life * .6, life), max: life, c, sz: rand(sz * .5, sz), g }); }
  if (Net.role === 'host') G.fxQueue.push(['b', Math.round(x), Math.round(y), c, n, sp, sz, life, g]);
}
function ringFx(x, y, r, c, life = .35) { G.parts.push({ ring: 1, x, y, r, life, max: life, c }); if (Net.role === 'host') G.fxQueue.push(['r', Math.round(x), Math.round(y), r, c, life]); }
function fxText(x, y, txt, c = '#fff', sz = 22) { if (G.mode && G.mode.demo) return; if (G.texts.length > 60) G.texts.shift(); G.texts.push({ x, y, txt, c, sz, life: 1, vy: -60 }); if (Net.role === 'host') G.fxQueue.push(['t', Math.round(x), Math.round(y), txt, c, sz]); }
function updParts(dt) {
  for (const p of G.parts) { p.life -= dt; if (!p.ring) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const t of G.texts) { t.life -= dt; t.y += t.vy * dt; }
  G.texts = G.texts.filter(t => t.life > 0);
  for (const b of G.beams) b.t -= dt;
  G.beams = G.beams.filter(b => b.t > 0);
  G.shake = Math.max(0, G.shake - dt * 30);
}

/* ===== Kämpfer ===== */
const BONES = [[0, 1], [1, 2], [1, 3], [3, 4], [1, 5], [5, 6], [2, 7], [7, 8], [2, 9], [9, 10]];
const BLEN = [18, 28, 14, 14, 14, 14, 19, 19, 19, 19];
let FID = 0;
const JUMP_CHARGE_T = .32;   // Sekunden bis der Sprungbalken voll ist (am Boden)
const AIR_CHARGE_T = .2;     // … für den Doppelsprung in der Luft
/* Gelenk-Steifigkeit (Feder) je Punkt: Kopf, Brust, Hüfte, Ellbogen, Hand, Ellbogen, Hand, Knie, Fuß, Knie, Fuß */
const JOINT_K = [.34, .62, .72, .5, .44, .5, .44, .55, .62, .55, .62];
const SHIELD_CD = 10;         // Abklingzeit nach zerbrochenem Schild
class Fighter {
  constructor(o) {
    this.id = ++FID;
    this.name = o.name || 'CPU'; this.color = o.color || '#ddd'; this.color2 = o.color2 || this.color; this.lefty = !!o.lefty; this.hands = this.lefty ? [4, 6] : [6, 4]; this.hat = o.hat || 'none'; this.team = o.team;
    this.ctrl = o.ctrl || null; this.ai = o.ai || 0; this.human = !!o.human; this.lanId = o.lanId; this.slot = o.slot;
    this.baseScale = o.scale || 1; this.maxHp = o.hp || 100; this.hp = this.maxHp; this.dmgPct = 0;
    this.weapons = (o.weapons || ['sword']).map(id => typeof id === 'string' ? WMAP[id] : id).filter(Boolean);
    this.wLv = o.wLv || [0, 0]; this.mastery = o.mastery || [false, false];
    this.cd = [0, 0]; this.skCd = [{}, {}]; this.skIdx = [0, 0]; this.skWi = 0;
    this.st = {}; this.swing = [null, null];
    this.x = o.x; this.y = o.y; this.vx = 0; this.vy = 0; this.dir = o.x < (G.map ? G.map.w / 2 : 800) ? 1 : -1;
    this.aim = this.dir > 0 ? 0 : Math.PI; this.wAng = [this.aim, this.aim]; this.face = this.dir; this.land = 0; this.accX = 0; this.sklBuf = 0; this.jumpCut = false;
    this.alive = true; this.onGround = false; this.ground = null; this.coyote = 0; this.airJumps = 1; this.charging = false; this.charge = 0;
    this.shieldHits = 3; this.shieldE = 100; this.shRegen = 0; this.hpShowT = 0; this.shielding = false; this.crouch = false; this.shieldCD = 0; this.bubble = o.bubble || 0;
    this.hitCd = 0; this.portalCd = 0; this.spikeCd = 0; this.lastHit = null; this.lastHitT = -99; this.kills = 0;
    this.input = { x: 0, y: 0, atk: false, skl: false, flick: null }; this.cHit = [new Map(), new Map()]; this.runPh = 0; this.deadT = 0;
    this.mods = Object.assign({ dmg: 1, speed: 1, cd: 1, hpRegen: 0, lifesteal: 0, knockRes: 1, airJ: 1 }, o.mods || {});
    this.isBoss = !!o.boss; this.zombie = !!o.zombie; this.enemy = !!o.enemy;
    this.lastS = this.s;
    this.pts = []; for (let i = 0; i < 11; i++) this.pts.push({ x: this.x, y: this.y, px: this.x, py: this.y, tx: 0, ty: 0 });
    this.pose(); for (const p of this.pts) { p.x = p.px = p.tx; p.y = p.py = p.ty; }
  }
  get s() { return this.baseScale * (this.st.shrink > 0 ? .6 : 1) * (this.st.grow > 0 ? 1.45 : 1) * (G.rules.giant ? 1.35 : 1); }
  box() { const s = this.s; return { l: this.x - 12 * s, r: this.x + 12 * s, t: this.y - 56 * s, b: this.y + 36 * s }; }
  pose() {
    const s = this.s, d = this.face == null ? this.dir : this.face, ds = this.dir, x = this.x, y = this.y, P = this.pts;
    const land = this.land || 0, air = !this.onGround && !G.rules.zeroG;
    const cr = ((this.shielding || this.crouch) ? 9 : (this.charging ? 11 * this.charge : 0)) + land * 13;
    const ph = this.runPh, mv = Math.min(1, Math.abs(this.vx) / 260);
    // Oberkörper lehnt sich in Bewegung und Beschleunigung, Kopf wippt beim Laufen
    const lean = clamp(this.vx / 330, -1, 1) * (air ? 3 : 6) + clamp(this.accX || 0, -1, 1) * 4;
    const bob = air ? 0 : -Math.abs(Math.sin(ph)) * 2.2 * mv;
    const T = (i, tx, ty) => { P[i].tx = x + tx * s; P[i].ty = y + ty * s; };
    const zh = this.zombie && this.alive ? 1 : 0;   // Zombies gehen gebückt
    T(2, lean * .2, cr + bob); T(1, d * (2 + zh * 6) + lean * .8, -28 + zh * 3 + cr * .85 + bob); T(0, d * (3 + zh * 11) + lean * 1.15, -46 + zh * 6 + cr * .8 + bob);
    if (air) {
      const up = clamp(-this.vy / 900, -1, 1);
      if (up > 0) { T(7, d * 8, 10 - up * 4); T(8, d * 2, 26 - up * 6); T(9, -d * 3, 14 - up * 3); T(10, -d * 9, 28 - up * 5); }   // steigen: Beine anziehen
      else { const f = -up; T(7, d * 5, 17); T(8, d * 4 + f * 3, 34); T(9, -d * 4, 18); T(10, -d * 7, 34 - f * 2); }                  // fallen: Beine strecken
    } else {
      const a = Math.sin(ph) * mv, b = Math.sin(ph + Math.PI) * mv, kneeF = d * (3 + cr * .25);
      T(7, a * 11 + kneeF, 18 + cr * .45); T(8, a * 19, 36 - Math.max(0, Math.cos(ph)) * mv * 9);
      T(9, b * 11 + kneeF, 18 + cr * .45); T(10, b * 19, 36 - Math.max(0, Math.cos(ph + Math.PI)) * mv * 9);
    }
    const shx = d * 2 + lean * .8, shy = -24 + cr * .85 + bob;
    const arm = (ie, ih, ang, ext) => {
      const ex = Math.cos(ang), ey = Math.sin(ang);
      T(ih, shx + ex * 26 * ext, shy + ey * 26 * ext); T(ie, shx + ex * 13 * ext - ey * 3 * ds, shy + ey * 13 * ext + ex * 3 * ds);
    };
    // Waffenarm je nach Händigkeit (Rechtshänder: vorderer Arm 5/6, Linkshänder: 3/4)
    const A = this.lefty ? [3, 4] : [5, 6], Bk = this.lefty ? [5, 6] : [3, 4];
    const sw0 = this.swing[0]; arm(A[0], A[1], this.wAng[0], sw0 && sw0.ext != null ? .7 + sw0.ext * .35 : 1);
    if (this.weapons[1]) arm(Bk[0], Bk[1], this.wAng[1], 1);
    else {
      // freier Arm: pendelt gegen die Beine, beim Fallen nach oben (Balance)
      const fallUp = air && this.vy > 200 ? -.9 * Math.min(1, (this.vy - 200) / 900) * ds : 0;
      if (this.zombie) arm(Bk[0], Bk[1], (ds > 0 ? -.12 : Math.PI + .12) + Math.sin(ph * .7 + 1) * .12, 1);   // Arme nach vorn gestreckt
      else arm(Bk[0], Bk[1], (ds > 0 ? Math.PI * .65 : Math.PI * .35) + Math.sin(ph) * .55 * mv * ds + fallUp, .9);
    }
  }
  updRag(dt) {
    const P = this.pts;
    if (this.alive) {
      this.pose(); const kk = this.st.freeze > 0 ? 2 : G.P.stiff / .45;
      for (let i = 0; i < P.length; i++) {
        const p = P[i], k = Math.min(.92, JOINT_K[i] * kk);
        const vx = (p.x - p.px) * .72, vy = (p.y - p.py) * .72; p.px = p.x; p.py = p.y;
        p.x += vx + (p.tx - p.x) * k; p.y += vy + (p.ty - p.y) * k;
      }
    } else {
      const g = (G.rules.zeroG ? 0 : G.P.grav) * dt * dt;
      for (const p of P) { const vx = (p.x - p.px) * .99, vy = (p.y - p.py) * .99; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g; }
      const s = this.s;
      for (let it = 0; it < 4; it++) {
        for (let i = 0; i < BONES.length; i++) {
          const [a, b] = BONES[i], A = P[a], Bq = P[b], dx = Bq.x - A.x, dy = Bq.y - A.y, d = Math.hypot(dx, dy) || .001, df = (d - BLEN[i] * s) / d * .5;
          A.x += dx * df; A.y += dy * df; Bq.x -= dx * df; Bq.y -= dy * df;
        }
        for (const p of P) pointCollide(p);
      }
    }
  }
  update(dt) {
    if (!this.alive) { this.deadT += dt; if (this.deadT < 8) this.updRag(dt); return; }
    const st = this.st;
    for (const k in st) if (st[k] > 0) { st[k] -= dt; if (st[k] < 0) st[k] = 0; }
    const s = this.s; if (s !== this.lastS) { this.y -= (s - this.lastS) * 36; this.lastS = s; }
    if (st.burn > 0) { this.burnT = (this.burnT || 0) + dt; if (this.burnT > .4) { this.burnT = 0; hurt(this, 3, 0, 0, this.lastHit, { noKnock: 1, dot: 1 }); } if (Math.random() < .4) burst(this.pts[1].x, this.pts[1].y, '#f80', 1, 60, 5, .4, -200); }
    if (!this.alive) return;
    if (this.mods.hpRegen && !G.rules.noHP) this.hp = Math.min(this.maxHp, this.hp + this.mods.hpRegen * dt);
    for (let i = 0; i < 2; i++) { this.cd[i] -= dt; for (const k in this.skCd[i]) this.skCd[i][k] -= dt; }
    this.hitCd -= dt; this.portalCd -= dt; this.spikeCd -= dt; if (this.hpShowT > 0) this.hpShowT -= dt; if (this.flashT > 0) this.flashT -= dt; if (this.shieldFlash > 0) this.shieldFlash -= dt;
    if (st.grabbed > 0) { this.vx = this.vy = 0; this.updRag(dt); return; }
    const inp = this.input, R = G.rules, zg = R.zeroG, P = G.P;
    const cdn = G.mode && G.mode.countdown > 0;
    const disabled = st.freeze > 0 || st.stun > 0 || cdn;
    const hitstun = st.hit > 0;
    // Schild / Ducken
    const wantDown = !disabled && inp.y > .55 && !zg;
    if (R.shield) {
      this.crouch = false;
      if (this.shieldCD > 0) { this.shieldCD -= dt; if (this.shieldCD <= 0) { this.shieldCD = 0; this.shieldHits = 3; } }
      this.shielding = wantDown && (this.onGround || this.shielding) && this.shieldHits > 0 && this.shieldCD <= 0;
      // angeschlagenes Schild erholt sich langsam (1 Treffer alle 6 s, nicht während es gehalten wird)
      if (!this.shielding && this.shieldCD <= 0 && this.shieldHits < 3) { this.shRegen += dt; if (this.shRegen > 6) { this.shRegen = 0; this.shieldHits++; } }
      this.shieldE = this.shieldCD > 0 ? 0 : this.shieldHits / 3 * 100;
    } else { this.shielding = false; this.crouch = wantDown; }
    this.updAim(dt);
    // Bewegung
    let spd = 330 * P.speed * this.mods.speed * (st.haste > 0 ? 1.45 : 1) * (st.slow > 0 ? .55 : 1) * (R.turbo ? 1.35 : 1) * (this.zombie ? .6 : 1) * (this.isBoss ? .85 : 1);
    if (this.shielding || this.crouch) spd *= .25;
    const ice = this.ground && this.ground.t === 'ice';
    if (st.dash > 0) { /* Dash: kein Steuern */ }
    else if (zg) {
      const tx = disabled ? 0 : inp.x * spd, ty = disabled ? 0 : inp.y * spd, a = (hitstun ? 150 : 900) * dt;
      this.vx = approach(this.vx, tx, a); this.vy = approach(this.vy, ty, a);
    } else {
      const tx = disabled ? 0 : inp.x * spd * (this.onGround ? 1 : .95);
      const braking = Math.abs(tx) < Math.abs(this.vx) || Math.sign(tx) !== Math.sign(this.vx);
      let a = this.onGround ? (ice ? 450 : braking ? 3400 : 3000) : 1900; if (hitstun) a = 250; if (disabled) a = this.onGround ? (ice ? 100 : 1500) : 0;
      const vx0 = this.vx; this.vx = approach(this.vx, tx, a * dt);
      this.accX = lerp(this.accX, (this.vx - vx0) / dt / 3000, .2);
      // Sprung: Halten lädt den Balken; erst voll geladen wird man automatisch hochgeschleudert.
      // Loslassen vor dem Vollladen bricht ab (kein Sprung). Danach muss erst losgelassen werden.
      if (!disabled && inp.y < -.5 && !inp.flick && !this.chargeLock) {
        if (!this.charging) { this.charging = true; this.charge = 0; }
        this.charge = Math.min(1, this.charge + dt / ((this.onGround || this.coyote > 0) ? JUMP_CHARGE_T : AIR_CHARGE_T));
        if (this.charge >= 1 && (this.onGround || this.coyote > 0 || this.airJumps > 0)) { this.jump(1); this.charging = false; this.charge = 0; this.chargeLock = true; }
      } else if (inp.y >= -.5 || disabled) {
        this.charging = false; this.charge = 0;
        if (inp.y > -.2) this.chargeLock = false;   // losgelassen: auch der Luftsprung ist wieder frei
      }
      // Stick bleibt oben: bei jeder Bodenberührung sofort neu aufladen und wieder springen (Dauerhüpfen),
      // in der Luft aber kein weiterer Sprung (kein Fliegen). Wer abgeschossen wird, ohne selbst gesprungen
      // zu sein, hat keine Sperre und kann mit "hoch" den Luftsprung zur Rettung nutzen.
      if (this.onGround && this.chargeLock && this.vy >= 0) this.chargeLock = false;
      // steuerbarer Sprung: früh loslassen = kürzer; in der Luft runter = schneller fallen
      if (this.jumpCut && inp.y > -.5 && this.vy < -150) { this.vy *= .5; this.jumpCut = false; }
      if (this.vy >= 0) this.jumpCut = false;
      const fastFall = !this.onGround && !disabled && inp.y > .55;
      this.vy += P.grav * (st.float > 0 ? .22 : 1) * (this.slam ? 1.8 : 1) * (fastFall ? 1.7 : 1) * dt;
      if (this.vy > (fastFall ? 1900 : 1600)) this.vy = fastFall ? 1900 : 1600;
      if (st.float > 0 && this.vy > 120) this.vy = 120;
    }
    if (inp.flick) this.charging = false;
    if (st.dash > 0) this.updDash(dt);
    if (!disabled && !this.shielding && !(G.mode && G.mode.noAttack)) {
      if (inp.atk) { this.attack(0); if (this.weapons[1]) this.attack(1); }
      if (inp.skl) this.sklBuf = .35;
    }
    if (this.sklBuf > 0) { this.sklBuf -= dt; if (!disabled && !this.shielding && !(G.mode && G.mode.noAttack) && this.skill()) this.sklBuf = 0; }
    for (let i = 0; i < 2; i++) { this.updSwing(i, dt); if (!disabled && !this.shielding && !(G.mode && G.mode.noAttack)) this.contactHits(i); }
    if (this.multi) { this.multi.t -= dt; if (this.multi.t <= 0) { doAoe(this, this.multi.a, this.multi.M, this.multi.c); if (--this.multi.n <= 0) this.multi = null; else this.multi.t = .15; } }
    if (this.slam) { this.slam.t += dt; if (this.onGround && this.slam.t > .1) { doSlam(this, this.slam.a, this.slam.M); this.slam = null; } else if (this.slam.t > 2.5) this.slam = null; }
    this.move(dt);
    if (this.onGround) this.runPh += dt * Math.abs(this.vx) * .045;
    this.face += (this.dir - this.face) * Math.min(1, dt * 14);
    if (this.land > 0) this.land = Math.max(0, this.land - dt * 3.5);
    this.updRag(dt);
    this.hazards(dt);
  }
  updAim(dt = 1 / 60) {
    const t = (G.mode && G.mode.aimTarget) ? G.mode.aimTarget(this) : nearestEnemy(this, 1000);
    this.aimTarget = t && t.alive !== false ? t : null;
    let a; const ms = this.input.mouse, ix = this.input.x || 0, iy = this.input.y || 0, human = !!(this.ctrl || this.lanId != null);
    if (ms) a = Math.atan2(ms.y - this.pts[1].y, ms.x - this.x);   // Maus: Waffe zeigt zum Zeiger
    else if (human) {
      // Stick/Tasten gehalten: Arm zeigt genau in diese Richtung (Skill nutzt die zuletzt gehaltene Richtung).
      // Losgelassen: Arme fallen wie ein Pendel nach unten, wackeln kurz und hängen dann senkrecht.
      if (this.armA == null) this.armA = Math.PI / 2;
      if (Math.hypot(ix, iy) > .3) {
        this.stickA = Math.atan2(iy, ix); this.armA = this.stickA; this.armV = 0;
        if (Math.abs(Math.cos(this.stickA)) > .2) this.dir = Math.cos(this.stickA) >= 0 ? 1 : -1;
      } else {
        let d = Math.atan2(Math.sin(Math.PI / 2 - this.armA), Math.cos(Math.PI / 2 - this.armA));
        if (Math.abs(d) > 3) d = this.dir > 0 ? Math.abs(d) : -Math.abs(d);   // von oben: vorne herum fallen
        this.armV = (this.armV || 0) + (d * 70 - (this.armV || 0) * 4.2) * dt;
        this.armA += this.armV * dt;
      }
      a = this.armA;
    }
    else if (this.aimOverride != null) a = this.aimOverride;
    else if (this.aimTarget) { const tt = this.aimTarget, ty = tt.pts ? tt.pts[1].y : tt.y; a = Math.atan2(ty - this.pts[1].y, tt.x - this.x); }
    else if (Math.abs(this.input.x) > .2 || Math.abs(this.input.y) > .2) a = Math.atan2(G.rules.zeroG ? this.input.y : 0, this.input.x || this.dir);
    else a = this.dir > 0 ? 0 : Math.PI;
    this.aim = a;
    if (ms) { if (Math.abs(Math.cos(a)) > .2) this.dir = Math.cos(a) >= 0 ? 1 : -1; }
    else if (human) { /* Blickrichtung kommt vom Stick (oben) */ }
    else if (this.aimTarget || this.aimOverride != null) this.dir = Math.cos(a) >= 0 ? 1 : -1;
    else if (Math.abs(this.input.x) > .2) this.dir = Math.sign(this.input.x);
    for (let i = 0; i < 2; i++) {
      const w = this.weapons[i]; if (!w || this.swing[i]) continue;
      // Waffe sitzt am hinteren Ende in der ausgestreckten Hand und zeigt mit der Spitze in Armrichtung
      this.wAng[i] = human && !ms ? a : angLerp(this.wAng[i], a, ms ? .45 : .3);
    }
  }
  jump(c) {
    const P = G.P;
    if (this.onGround || this.coyote > 0) {
      this.vy = -990 * P.jump; this.vx += (this.input.x || 0) * 140; this.onGround = false; this.coyote = 0; this.jumpCut = true; Sfx.play('jump');
      burst(this.x, this.y + 36 * this.s, '#ddd', 5, 120, 4, .3, 200);
    } else if (this.airJumps > 0) {
      this.airJumps--; this.vy = -760 * P.jump; this.vx += (this.input.x || 0) * 100; this.jumpCut = true; Sfx.play('jump'); ringFx(this.x, this.y + 30 * this.s, 22, '#fff', .25);
    }
  }
  move(dt) {
    const g = this.ground;
    if (g && g.t === 'move' && this.onGround && !g.dead) { this.x += g.dx; this.y += g.dy; }
    if (g && (g.t === 'falling') && this.onGround) { this.y += g.dyF || 0; }
    const sp = Math.max(Math.abs(this.vx), Math.abs(this.vy)) * dt, n = Math.max(1, Math.ceil(sp / 10)), sdt = dt / n;
    const wasGround = this.onGround, vyIn = this.vy;
    this.onGround = false; this.ground = null;
    for (let k = 0; k < n; k++) { this.x += this.vx * sdt; this.collide(true); this.y += this.vy * sdt; this.collide(false); }
    if (this.onGround) {
      this.coyote = .12; this.airJumps = this.mods.airJ;
      if (!wasGround && vyIn > 350) { this.land = Math.min(1, (vyIn - 350) / 1000); if (vyIn > 700) burst(this.x, this.y + 36 * this.s, '#ddd', 6, 140, 4, .3, 300); }
    } else this.coyote -= dt;
  }
  collide(horiz) {
    const s = this.s, hw = 12 * s, top = 56 * s, bot = 36 * s;
    for (const b of G.blocks) {
      if (!solidB(b)) continue;
      const l = this.x - hw, r = this.x + hw, t = this.y - top, bt = this.y + bot;
      if (r <= b.x || l >= b.x + b.w || bt <= b.y || t >= b.y + b.h) continue;
      this.touch(b);
      if (horiz) {
        if (bt - b.y < 10 || b.y + b.h - t < 10) continue;
        const pl = r - b.x, pr = b.x + b.w - l;
        if (pl < pr) this.x -= pl; else this.x += pr;
        if (Math.abs(this.vx) > 650 && this.st.hit > 0) { this.vx *= -.35; burst(this.x, this.y, '#fff', 6, 200); } else this.vx = 0;
      } else {
        const pt = bt - b.y, pb = b.y + b.h - t;
        if (pt < pb) {
          this.y -= pt;
          if (this.vy >= 0) {
            this.onGround = true; this.ground = b;
            if (b.t === 'jump') { this.vy = -1150 * G.P.jump; Sfx.play('jump'); this.onGround = false; }
            else this.vy = 0;
          }
        } else { this.y += pb; if (this.vy < 0) this.vy = 0; }
      }
    }
  }
  touch(b) {
    if (b.t === 'spike' && this.spikeCd <= 0) { this.spikeCd = .5; hurt(this, 15, (this.x < b.x + b.w / 2 ? -1 : 1) * 200, -650, null, { env: 1, unblock: 1 }); }
    else if (b.t === 'lava') this.lavaTouch();
  }
  lavaTouch() {
    if (G.rules.instantKO) return ringOut(this, 'lava');
    if (this.hitCd <= 0) { hurt(this, 18, 0, -500, null, { env: 1, unblock: 1 }); this.vy = -1000; this.hitCd = .4; applyStatus(this, 'burn', 2); burst(this.x, this.y + 30, '#f60', 10, 250); }
  }
  hazards(dt) {
    if (!this.alive) return;
    const bx = this.box();
    for (const L of G.liquids) {
      if (bx.r > L.x && bx.l < L.x + L.w && bx.b > L.y + 6 && bx.t < L.y + L.h) {
        if (L.t === 'water') {
          if (G.rules.instantKO) { burst(this.x, L.y, '#9cf', 20, 350); Sfx.play('splash'); return ringOut(this, 'water'); }
          this.vy -= 2700 * dt; this.vy *= .96; this.vx *= .97; this.wetT = (this.wetT || 0) + dt;
          if (this.wetT > .5) { this.wetT = 0; hurt(this, 5, 0, 0, null, { env: 1, noKnock: 1, unblock: 1 }); }
        } else this.lavaTouch();
        if (!this.alive) return;
      }
    }
    for (const b of G.blocks) {
      if (SOLID[b.t] || b.dead) continue;
      if (!boxHit(bx, b)) continue;
      if (b.t === 'laser') { if (b.on && this.hitCd <= 0) { hurt(this, 20, (this.x < b.x + b.w / 2 ? -1 : 1) * 600, -300, null, { env: 1, unblock: 1 }); this.hitCd = .35; } }
      else if (b.t === 'arrow') { const a = b.ang || 0; this.vx = Math.cos(a) * 1100; if (Math.abs(Math.sin(a)) > .1) this.vy = Math.sin(a) * 1100; applyStatus(this, 'haste', 1); }
      else if (b.t === 'brake') { this.vx *= .85; applyStatus(this, 'slow', .6); }
      else if (b.t === 'portal' && this.portalCd <= 0) {
        const o = G.blocks.find(c => c !== b && c.t === 'portal' && c.id === b.id);
        if (o) { teleportF(this, o.x + o.w / 2, o.y + o.h - 36 * this.s - 2); this.portalCd = .9; }
      }
    }
    const m = G.map, zg = G.rules.zeroG;
    if (zg ? (this.y > m.h + 150 || this.y < -250 || this.x < -150 || this.x > m.w + 150) : (this.y > m.h + 200 || this.x < -400 || this.x > m.w + 400 || this.y < -1500)) ringOut(this, 'void');
  }
  attack(i) {
    const w = this.weapons[i]; if (!w || this.cd[i] > 0) return;
    const a = w.attack, cdm = this.mods.cd * (G.rules.turbo ? .8 : 1) * (1 - .04 * (this.wLv[i] || 0));
    this.cd[i] = a.cd * cdm * (this.isBoss ? 1.3 : 1);
    // Nahkampf: immer derselbe Schlag von oben nach vorne-unten (Hand führt die Waffe, Vorderseite voran) – keine Rückhand
    if (a.t === 'melee') { /* kein Schwung mehr: Nahkampfwaffen treffen bei Berührung (contactHits) */ }
    else if (a.t === 'shoot') {
      const h = this.pts[this.hands[i]], human = !!(this.ctrl || this.lanId != null) && !(this.input && this.input.mouse), sa = human ? this.wAng[i] : this.aim;
      fireProj(this, a.proj, h.x, h.y, sa, w, i); Sfx.play('shoot'); if (!human) this.wAng[i] = this.aim - this.dir * .25;
    } else if (a.t === 'beam') doBeam(this, { dmg: a.dmg * dmgMult(this, i), knock: a.knock, len: a.len, st: a.st, color: w.color, hand: i });
  }
  /* Nahkampfwaffe trifft, sobald sie einen Gegner berührt – wie im Original einfach Schaden, keine Schlag-Animation.
     Dasselbe Ziel kann erst nach der Abklingzeit der Waffe erneut getroffen werden. */
  contactHits(i) {
    const w = this.weapons[i]; if (!w || w.attack.t !== 'melee') return;
    const a = w.attack, cd = a.cd * this.mods.cd * (G.rules.turbo ? .8 : 1) * (1 - .04 * (this.wLv[i] || 0)) * (this.isBoss ? 1.3 : 1);
    const last = this.cHit[i] || (this.cHit[i] = new Map()), hit = new Set();
    for (const [o, t] of last) if (G.time - t < cd) hit.add(o);
    const h = this.pts[this.hands[i]], ang = this.wAng[i], L = a.reach * this.s;
    const sw = { hit: new Set(hit) };
    meleeHits(this, sw, h.x, h.y, h.x + Math.cos(ang) * L, h.y + Math.sin(ang) * L, a, i);
    for (const o of sw.hit) if (!hit.has(o)) last.set(o, G.time);
  }
  updSwing(i, dt) {
    const sw = this.swing[i]; if (!sw) return;
    sw.t += dt; const a = sw.a, p = Math.min(1, sw.t / sw.dur), e = 1 - Math.pow(1 - p, 2);
    let ang;
    if (a.arc < 1) { ang = this.aim; sw.ext = Math.sin(p * Math.PI); }
    else { const sd = sw.side * this.dir; ang = this.aim - sd * a.arc / 2 + sd * a.arc * e; }
    this.wAng[i] = ang;
    const h = this.pts[this.hands[i]], L = a.reach * this.s * (a.arc < 1 ? .55 + .6 * (sw.ext || 0) : 1);
    meleeHits(this, sw, h.x, h.y, h.x + Math.cos(ang) * L, h.y + Math.sin(ang) * L, a, i);
    if (p >= 1) this.swing[i] = null;
  }
  updDash(dt) {
    const d = this.dashA; if (!d) return;
    for (const o of G.fighters) {
      if (!o.alive || d.hit.has(o) || !canHit(this, o)) continue;
      if (Math.hypot(o.x - this.x, o.y - this.y) < 45 * Math.max(this.s, o.s)) {
        d.hit.add(o); hurt(o, d.dmg * d.M, Math.sign(this.vx || this.dir) * 600, -350, this, { st: d.st });
      }
    }
    if (Math.random() < .7) burst(this.x, this.y, d.c || '#fff', 1, 40, 5, .3, 0);
    // vom Boden aus gestartet: an der Kante anhalten statt ins Leere zu schießen
    if (d.ground && !G.rules.zeroG) { const gb = groundBelow(this.x + this.vx * .06, this.y + 36 * this.s - 30, 520); if (!gb || gb.danger) { this.st.dash = 0; this.vx = 0; } }
    if (this.st.dash <= .02) { this.vx *= .4; this.vy *= .4; this.dashA = null; }
  }
  skill() {
    let wi = 0;
    if (this.weapons[1]) { this.skWi = (this.skWi + 1) % 2; wi = this.skWi; if (!this.weapons[wi].skills.length) wi = 1 - wi; }
    const w = this.weapons[wi], sks = w.skills; if (!sks.length) return;
    let idx = -1;
    for (let k = 0; k < sks.length; k++) { const j = (this.skIdx[wi] + k) % sks.length; if ((this.skCd[wi][j] || 0) <= 0) { idx = j; break; } }
    if (idx < 0) return false;
    const sk = sks[idx];
    this.skCd[wi][idx] = sk.cd * this.mods.cd * (G.rules.turbo ? .75 : 1) * (this.isBoss ? 1.4 : 1);
    this.skIdx[wi] = idx + 1;
    doSkill(this, sk, wi); Sfx.play('skill');
    fxText(this.x, this.y - 80 * this.s, sk.name, sk.c, 17);
    return true;
  }
}
function pointCollide(p) {
  for (const b of G.blocks) {
    if (!solidB(b) || p.x <= b.x || p.x >= b.x + b.w || p.y <= b.y || p.y >= b.y + b.h) continue;
    const dl = p.x - b.x, dr = b.x + b.w - p.x, dt = p.y - b.y, db = b.y + b.h - p.y, m = Math.min(dl, dr, dt, db);
    if (m === dt) { p.y = b.y; p.px = lerp(p.px, p.x, .4); if (b.t === 'move') { p.x += b.dx; p.px += b.dx; } }
    else if (m === db) p.y = b.y + b.h; else if (m === dl) p.x = b.x; else p.x = b.x + b.w;
  }
}
function canHit(a, b) { return a !== b && a.team !== b.team; }
/* Ein-Stick-Steuerung: zuschlagen, sobald ein Treffer möglich ist; Fernwaffen schießen von selbst */
function autoAttack(f) {
  // Ein-Stick: Fernwaffen schießen immer (so schnell die Abklingzeit erlaubt) in Hand-/Waffenrichtung; Nahkampf trifft bei Berührung
  if (f.shielding) return false;
  return f.weapons.some(w => w && w.attack.t !== 'melee');
}
function nearestEnemy(f, maxD, x, y, team) {
  x = x == null ? f.x : x; y = y == null ? f.y : y; team = team == null ? f.team : team;
  let best = null, bd = maxD;
  for (const o of G.fighters) { if (!o.alive || o === f || o.team === team) continue; const d = Math.hypot(o.x - x, o.y - y); if (d < bd) { bd = d; best = o; } }
  return best;
}
function dmgMult(f, wi) {
  let m = f.mods.dmg; if (f.wLv && f.wLv[wi]) m *= 1 + .08 * f.wLv[wi];
  if (f.isBoss) m *= 1.15; if (f.st.grow > 0) m *= 1.3; if (f.st.shrink > 0) m *= .7; return m;
}
function teleportF(f, nx, ny) {
  const dx = nx - f.x, dy = ny - f.y;
  burst(f.x, f.y - 10, '#c8f', 10, 200); f.x = nx; f.y = ny;
  for (const p of f.pts) { p.x += dx; p.y += dy; p.px += dx; p.py += dy; }
  burst(f.x, f.y - 10, '#c8f', 10, 200);
}
function freeAt(x, y, s) { const b = { l: x - 12 * s, r: x + 12 * s, t: y - 56 * s, b: y + 36 * s }; return !G.blocks.some(k => solidB(k) && boxHit(b, k)); }
function bodyDist(o, x, y) {
  const P = o.pts; let d = Math.hypot(P[0].x - x, P[0].y - y) - 6 * o.s;
  for (const [a, b] of [[1, 2], [2, 8], [2, 10], [1, 4], [1, 6]]) d = Math.min(d, segDist(x, y, P[a].x, P[a].y, P[b].x, P[b].y));
  return d;
}
function segHitsBody(x1, y1, x2, y2, o, r) {
  const P = o.pts;
  for (const i of [0, 1, 2, 8, 10, 4, 6]) if (segDist(P[i].x, P[i].y, x1, y1, x2, y2) < r) return true;
  const mx = (P[1].x + P[2].x) / 2, my = (P[1].y + P[2].y) / 2; return segDist(mx, my, x1, y1, x2, y2) < r;
}
function segRect(x1, y1, x2, y2, b) { for (let t = 0; t <= 1; t += .2) { const x = lerp(x1, x2, t), y = lerp(y1, y2, t); if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) return true; } return false; }

/* ===== Schaden ===== */
function applyStatus(o, t, d) {
  if (!o.alive) return;
  if (t === 'rand') t = pick(['freeze', 'stun', 'shrink', 'grow', 'slow', 'burn']);
  if (t === 'shrink') o.st.grow = 0; if (t === 'grow') o.st.shrink = 0;
  if (t === 'untouch' && o.isBoss) d *= .5;
  if ((t === 'freeze' || t === 'stun') && o.isBoss) d *= .5;
  o.st[t] = Math.max(o.st[t] || 0, d);
  const names = { freeze: 'Eingefroren!', stun: 'Betäubt!', shrink: 'Geschrumpft!', grow: 'Riesig!', slow: 'Verlangsamt', burn: 'Brennt!', untouch: 'Unberührbar!', haste: 'Tempo!', float: 'Schwebt!' };
  if (names[t] && t !== 'haste' && t !== 'slow') fxText(o.x, o.y - 95 * o.s, names[t], '#bdf', 15);
}
function shieldHit(o) {
  o.shieldHits--; o.shRegen = 0; o.shieldFlash = .15;
  if (o.shieldHits <= 0) {
    o.shieldHits = 0; o.shielding = false; o.shieldCD = SHIELD_CD; o.shieldE = 0; o.st.stun = .8;
    burst(o.pts[1].x, o.pts[1].y, '#8ef', 24, 420, 5, .7); Sfx.play('boom');
    fxText(o.x, o.y - 85 * o.s, 'Schild zerstört!', '#8ef', 18);
  } else o.shieldE = o.shieldHits / 3 * 100;
}
function hurt(o, dmg, kx, ky, src, opt = {}) {
  if (!o.alive) return false;
  if (o.st.untouch > 0 && !opt.env) return false;
  if (o.bubble > 0 && !opt.env && !opt.dot) { o.bubble--; ringFx(o.pts[1].x, o.pts[1].y, 50 * o.s, '#9ef'); Sfx.play('shield'); return false; }
  if (o.shielding && !opt.env && !opt.dot && !opt.unblock) {
    o.vx += kx * .12; o.vy += ky * .08;
    burst(o.pts[1].x, o.pts[1].y, '#8ef', 6, 220); Sfx.play('shield');
    shieldHit(o);
    return false;
  }
  if (o.crouch && !opt.env) dmg *= .5;
  if (G.rules.oneHit && !opt.env && !opt.dot && dmg > 0) dmg = 9999;
  const P = G.P;
  if (!opt.noKnock && (kx || ky)) {
    // Rückstoß: Treffer schieben ein Stück weg, aber nie quer über die Karte (früher bis zu 4× so stark)
    let km = P.knock * (G.rules.noHP ? (.55 + o.dmgPct / 70) : (1 + (1 - o.hp / o.maxHp) * .3)) / o.mods.knockRes;
    if (!opt.env) km *= G.rules.noHP ? .6 : .4;
    if (o.isBoss) km *= .45; km /= Math.sqrt(o.s);
    let dvx = kx * km, dvy = ky * km;
    if (!opt.env && !G.rules.noHP) { dvx = clamp(dvx, -430, 430); dvy = clamp(dvy, -380, 300); }
    o.vx += dvx; o.vy += dvy;
    if (!opt.env && !G.rules.noHP) { o.vx = clamp(o.vx, -560, 560); if (o.vy < -520) o.vy = -520; }
    o.st.hit = Math.max(o.st.hit || 0, .12 + Math.min(.2, Math.hypot(dvx, dvy) / 3000));
    if (ky * km < -100) { o.onGround = false; o.ground = null; }
    for (const p of o.pts) { const f = .012 * (.5 + Math.random()); p.px -= dvx * f; p.py -= dvy * f; }
  }
  if (opt.st) applyStatus(o, opt.st[0], opt.st[1]);
  if (src && src !== o && src.pts) { o.lastHit = src; o.lastHitT = G.time; }
  if (src && src.mods && src.mods.lifesteal && src.alive) src.hp = Math.min(src.maxHp, src.hp + dmg * src.mods.lifesteal);
  if (G.rules.noHP) o.dmgPct += dmg < 9000 ? dmg : 60; else o.hp -= dmg;
  if (dmg > 0) { o.hpShowT = 2.5; o.flashT = .1; }
  if (dmg > 0) {
    if (!opt.dot) { burst(o.pts[1].x, o.pts[1].y, o.color, 6, 260, 4, .4); Sfx.play('hit'); G.shake = Math.min(14, G.shake + dmg / 4); }
    if (Save.data.settings.dmgNums && dmg < 9000) fxText(o.x + rand(-10, 10), o.y - 70 * o.s, G.rules.noHP ? Math.round(o.dmgPct) + '%' : '-' + Math.round(dmg), opt.dot ? '#fa5' : '#fff', opt.dot ? 13 : 18);
  }
  if (G.mode && G.mode.onHurt) G.mode.onHurt(o, dmg, src);
  if (o.hp <= 0) kill(o, src && src !== o && src.pts ? src : (o.lastHit && G.time - o.lastHitT < 6 ? o.lastHit : null), 'hp');
  return true;
}
function kill(o, killer, how) {
  if (!o.alive) return;
  o.alive = false; o.hp = 0; o.shielding = false; o.swing = [null, null]; o.deadT = 0;
  for (const p of o.pts) { p.px = p.x - o.vx / 60 - rand(-2, 2); p.py = p.y - o.vy / 60 - rand(0, 3); }
  burst(o.pts[1].x, o.pts[1].y, o.color, 22, 420, 6, .8); Sfx.play('ko'); G.shake = Math.min(18, G.shake + 8);
  fxText(o.x, o.y - 90 * o.s, how === 'hp' ? 'K.O.!' : 'RING-OUT!', '#ffd34b', 26);
  if (killer && killer !== o) killer.kills++;
  if (G.mode && G.mode.onKill) G.mode.onKill(o, killer, how);
}
function ringOut(o, how) {
  if (!o.alive) return;
  kill(o, o.lastHit && G.time - o.lastHitT < 6 ? o.lastHit : null, how);
}

/* ===== Nahkampf-Treffer ===== */
function meleeHits(f, sw, x1, y1, x2, y2, a, wi) {
  const M = dmgMult(f, wi);
  for (const o of G.fighters) {
    if (!o.alive || sw.hit.has(o) || !canHit(f, o)) continue;
    if (segHitsBody(x1, y1, x2, y2, o, 11 * o.s + 4)) {
      sw.hit.add(o);
      const kx = Math.cos(f.aim) * a.knock, ky = Math.sin(f.aim) * a.knock * .6 - a.knock * .45;
      hurt(o, a.dmg * M, kx, ky, f, { st: a.st });
    }
  }
  for (const p of G.projs) {
    if (p.dead || p.team === f.team || p.noDeflect) continue;
    if (segDist(p.x, p.y, x1, y1, x2, y2) < p.r + 8) {
      const sp = Math.hypot(p.vx, p.vy); p.vx = Math.cos(f.aim) * sp; p.vy = Math.sin(f.aim) * sp;
      p.owner = f; p.team = f.team; p.hit = new Set(); burst(p.x, p.y, '#fff', 5, 200); Sfx.play('shield');
    }
  }
  for (const b of G.blocks) if (b.t === 'crate' && !b.dead && !sw.hit.has(b) && segRect(x1, y1, x2, y2, b)) { sw.hit.add(b); damageCrate(b, a.dmg * M); }
  for (const s of G.summons) if (s.hp && s.team !== f.team && !sw.hit.has(s) && segDist(s.x, s.y, x1, y1, x2, y2) < 16) { sw.hit.add(s); s.hp -= a.dmg * M; burst(s.x, s.y, '#fff', 4, 150); }
  const bl = G.ball;
  if (bl && !sw.hit.has(bl) && segDist(bl.x, bl.y, x1, y1, x2, y2) < bl.r + 6) { sw.hit.add(bl); bl.vx += Math.cos(f.aim) * (a.knock * 1.4 + 300); bl.vy += Math.sin(f.aim) * (a.knock + 200) - 350; Sfx.play('hit'); }
  const bs = G.base;
  if (bs && bs.hp > 0 && f.team !== bs.team && !sw.hit.has(bs) && segDist(bs.x, bs.y - 50, x1, y1, x2, y2) < 45) { sw.hit.add(bs); damageBase(a.dmg * M); }
}
function damageCrate(b, d) {
  b.hp -= d; burst(b.x + b.w / 2, b.y + b.h / 2, '#b8864b', 4, 200);
  if (b.hp <= 0 && !b.dead) { b.dead = true; burst(b.x + b.w / 2, b.y + b.h / 2, '#b8864b', 18, 380, 6, .8); Sfx.play('hit'); }
}
function damageBase(d) { const bs = G.base; if (!bs) return; bs.hp -= d; burst(bs.x, bs.y - 50, '#6ef', 5, 200); }

/* ===== Projektile ===== */
function fireProj(f, pr, x, y, ang, w, wi) {
  const n = pr.n || 1, M = dmgMult(f, wi);
  for (let k = 0; k < n; k++) {
    let a = ang;
    if (n > 1) a = pr.spread >= TAU - .01 ? ang + TAU * k / n : ang - pr.spread / 2 + pr.spread * k / (n - 1);
    else a += (Math.random() - .5) * .05;
    G.projs.push(Object.assign({}, pr, { x, y, vx: Math.cos(a) * pr.spd, vy: Math.sin(a) * pr.spd, owner: f, team: f.team, t: 0, hit: new Set(), ang: a, dmg: pr.dmg * M, color: pr.color || (w && w.color) || '#fff' }));
  }
}
function updProj(p, dt) {
  p.t += dt;
  if (p.t > p.life || (p.fuse && p.t > p.fuse)) { if (p.boom) explode(p.x, p.y, p.boom, p.dmg, p.owner, p); p.dead = true; return; }
  p.vy += (G.rules.zeroG ? 0 : G.P.grav) * p.g * dt;
  if (p.homing) {
    const t = nearestEnemy(p.owner, 900, p.x, p.y, p.team);
    if (t) { const want = Math.atan2(t.pts[1].y - p.y, t.pts[1].x - p.x), cur = Math.atan2(p.vy, p.vx), na = angApproach(cur, want, p.homing * dt), sp = Math.hypot(p.vx, p.vy); p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp; }
  }
  if (p.ret && p.t > p.ret) {
    const o = p.owner;
    if (o.alive) {
      const want = Math.atan2(o.pts[1].y - p.y, o.x - p.x), sp = Math.max(700, Math.hypot(p.vx, p.vy));
      p.vx = lerp(p.vx, Math.cos(want) * sp, .15); p.vy = lerp(p.vy, Math.sin(want) * sp, .15);
      if (Math.hypot(p.x - o.x, p.y - o.pts[1].y) < 30) { p.dead = true; return; }
    }
  }
  const ox = p.x, oy = p.y;
  p.ox = p.x; p.oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt;   // alte Position merken: Treffer entlang der ganzen Flugstrecke
  p.ang = p.spin ? p.ang + dt * 16 : Math.atan2(p.vy, p.vx);
  if (p.hook) { const hp = p.owner.pts[p.owner.hands[0]]; p.hx = hp.x; p.hy = hp.y; }
  for (const b of G.blocks) {
    if (!solidB(b)) continue;
    if (p.x > b.x - p.r && p.x < b.x + b.w + p.r && p.y > b.y - p.r && p.y < b.y + b.h + p.r) {
      if (b.t === 'crate') { damageCrate(b, p.dmg); if (!p.boom && !p.pierce) { p.dead = true; return; } }
      if (p.hook === 2 && p.owner.alive) { const o = p.owner, a = Math.atan2(p.y - o.y, p.x - o.x); o.vx = Math.cos(a) * 1300; o.vy = Math.sin(a) * 1300 - 250; o.onGround = false; p.dead = true; return; }
      if (p.bounce > 0) {
        p.bounce--;
        const fromSide = ox <= b.x - p.r + 1 || ox >= b.x + b.w + p.r - 1;
        if (fromSide) p.vx *= -.8; else { p.vy *= -.7; p.vx *= .9; }
        p.x = ox; p.y = oy; break;
      }
      if (p.ret) { p.t = Math.max(p.t, p.ret); p.x = ox; p.y = oy; break; }
      if (p.boom) explode(p.x, p.y, p.boom, p.dmg, p.owner, p); else burst(p.x, p.y, p.color, 4, 150, 3, .3);
      if (p.teleOwner) teleOwnerTo(p, p.x, p.y);
      p.dead = true; return;
    }
  }
  if (!p.portCd || p.t > p.portCd) for (const b of G.blocks) if (b.t === 'portal' && p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h) {
    const o = G.blocks.find(c => c !== b && c.t === 'portal' && c.id === b.id); if (o) { p.x = o.x + o.w / 2; p.y = o.y + o.h / 2; p.portCd = p.t + .5; break; }
  }
  for (const s of G.summons) if (s.type === 'portal' && (!p.portCd || p.t > p.portCd)) {
    for (const [a, b] of [[s.a, s.b], [s.b, s.a]]) if (Math.hypot(p.x - a.x, p.y - a.y) < 35) { p.x = b.x; p.y = b.y; p.portCd = p.t + .5; break; }
  }
  for (const o of G.fighters) {
    if (!o.alive || p.hit.has(o) || o.team === p.team) continue;
    if (bodyDist(o, p.x, p.y) < p.r + 9 * o.s || (p.ox != null && segHitsBody(p.ox, p.oy, p.x, p.y, o, p.r + 9 * o.s))) {
      if (o.shielding) {
        p.vx *= -1; p.vy *= -1; p.owner = o; p.team = o.team; p.hit = new Set(); p.t = Math.min(p.t, p.life * .5);
        shieldHit(o); burst(p.x, p.y, '#8ef', 6, 220); Sfx.play('shield'); break;
      }
      p.hit.add(o);
      if (p.boom) { explode(p.x, p.y, p.boom, p.dmg, p.owner, p); p.dead = true; return; }
      const sp = Math.hypot(p.vx, p.vy) || 1, kx = p.vx / sp * p.knock, ky = p.vy / sp * p.knock * .5 - p.knock * .4;
      const ok = hurt(o, p.dmg, kx, ky, p.owner, { st: p.st });
      if (ok && o.alive) {
        if (p.hook === 1 && p.owner.alive) { const a = Math.atan2(p.owner.y - o.y, p.owner.x - o.x); o.vx = Math.cos(a) * 1000; o.vy = Math.sin(a) * 1000 - 300; o.st.hit = .4; }
        if (p.hook === 2 && p.owner.alive) { const w = p.owner, a = Math.atan2(o.y - w.y, o.x - w.x); w.vx = Math.cos(a) * 1200; w.vy = Math.sin(a) * 1200 - 250; }
        if (p.portalHit) { const sp2 = pick(G.map.spawns); teleportF(o, sp2[0] + rand(-60, 60), -150); }
        if (p.trap) { applyStatus(o, 'float', 2.5); applyStatus(o, 'stun', 2.2); o.vy = -150; }
      }
      if (p.teleOwner) teleOwnerTo(p, o.x - Math.sign(p.vx) * 50, o.y);
      if (p.pierce > 0) p.pierce--; else { p.dead = true; return; }
    }
  }
  for (const s of G.summons) if (s.hp && s.team !== p.team && Math.hypot(s.x - p.x, s.y - p.y) < p.r + 12) { s.hp -= p.dmg; if (!p.pierce) { p.dead = true; return; } }
  const bl = G.ball;
  if (bl && Math.hypot(bl.x - p.x, bl.y - p.y) < p.r + bl.r) { bl.vx += p.vx * .5; bl.vy += p.vy * .5 - 120; if (p.boom) explode(p.x, p.y, p.boom, p.dmg, p.owner, p); if (!p.pierce || p.boom) { p.dead = true; return; } }
  const bs = G.base;
  if (bs && bs.hp > 0 && p.team !== bs.team && Math.abs(p.x - bs.x) < 30 && p.y > bs.y - 100 && p.y < bs.y) { damageBase(p.dmg); if (p.boom) explode(p.x, p.y, p.boom, p.dmg, p.owner, p); p.dead = true; return; }
  if (p.x < -500 || p.x > G.map.w + 500 || p.y > G.map.h + 400 || p.y < -1500) p.dead = true;
}
function teleOwnerTo(p, x, y) {
  const o = p.owner; if (!o.alive) return;
  for (const dy of [0, -30, -60, -100]) if (freeAt(x, y + dy - 10, o.s)) { teleportF(o, x, y + dy - 10); o.vy = Math.min(o.vy, 0); return; }
}
function explode(x, y, r, dmg, owner, p) {
  ringFx(x, y, r, '#ffb347', .4); burst(x, y, '#ff8a2b', 24, r * 4, 7, .7, 300); burst(x, y, '#555', 10, r * 2, 9, 1, -100);
  Sfx.play('boom'); G.shake = Math.min(20, G.shake + r / 10);
  for (const o of G.fighters) {
    if (!o.alive) continue;
    const cy = o.y - 20 * o.s, d = Math.hypot(o.x - x, cy - y);
    if (d < r + 14 * o.s) {
      const f = 1 - Math.min(1, d / (r + 14)) * .6; let dm = dmg * f; if (o === owner) dm *= .4;
      const a = Math.atan2(cy - y, o.x - x);
      hurt(o, dm, Math.cos(a) * 700 * f, Math.sin(a) * 700 * f - 350 * f, owner, { st: p && p.st });
    }
  }
  for (const b of G.blocks) if (b.t === 'crate' && !b.dead && Math.hypot(b.x + b.w / 2 - x, b.y + b.h / 2 - y) < r + 30) damageCrate(b, dmg * 2);
  for (const s of G.summons) if (s.hp && Math.hypot(s.x - x, s.y - y) < r) s.hp -= dmg;
  if (G.ball) { const bl = G.ball, d = Math.hypot(bl.x - x, bl.y - y); if (d < r + bl.r) { const a = Math.atan2(bl.y - y, bl.x - x); bl.vx += Math.cos(a) * 900; bl.vy += Math.sin(a) * 900 - 300; } }
  const bs = G.base; if (bs && owner && owner.team !== bs.team && Math.hypot(bs.x - x, bs.y - 50 - y) < r + 40) damageBase(dmg);
}

/* ===== Fähigkeiten ===== */
function enemiesIn(f, r, x, y) { x = x == null ? f.x : x; y = y == null ? f.y : y; return G.fighters.filter(o => o.alive && canHit(f, o) && Math.hypot(o.x - x, o.y - y) < r + 12 * o.s); }
function doAoe(f, a, M, c) {
  ringFx(f.x, f.y - 20 * f.s, a.r * Math.sqrt(f.s), c, .35);
  for (const o of enemiesIn(f, a.r * Math.sqrt(f.s))) {
    const dir = Math.sign(o.x - f.x) || f.dir;
    hurt(o, a.dmg * M, dir * a.knock * (a.up ? .3 : 1), -a.knock * (a.up ? 1.1 : .55), f, { st: a.st });
  }
  for (const b of G.blocks) if (b.t === 'crate' && !b.dead && Math.hypot(b.x + b.w / 2 - f.x, b.y + b.h / 2 - f.y) < a.r + 30) damageCrate(b, a.dmg * M);
  const bs = G.base; if (bs && f.team !== bs.team && Math.hypot(bs.x - f.x, bs.y - f.y) < a.r + 40) damageBase(a.dmg * M);
}
function doSlam(f, a, M) {
  const r = a.r * Math.sqrt(f.s), gy = f.y + 36 * f.s;
  ringFx(f.x, gy, r, '#c9a', .4); burst(f.x, gy, '#a98', 26, 500, 7, .7, 900); Sfx.play('boom'); G.shake = Math.min(20, G.shake + 10);
  for (const o of G.fighters) {
    if (!o.alive || !canHit(f, o)) continue;
    if (Math.abs(o.x - f.x) < r && Math.abs(o.y - f.y) < 140 * f.s) hurt(o, a.dmg * M, Math.sign(o.x - f.x) * a.knock * .5, -a.knock, f, { st: a.st });
  }
}
function doSkill(f, sk, wi) {
  const a = sk.act, hand = f.pts[f.hands[wi]], M = dmgMult(f, wi), w = f.weapons[wi];
  const ang = (f.ctrl || f.lanId != null) && !(f.input && f.input.mouse) && f.stickA != null ? f.stickA : f.aim;   // zuletzt gehaltene Richtung
  switch (a.k) {
    case 'proj': fireProj(f, a.p, hand.x, hand.y, ang, w, wi); break;
    case 'aoe': doAoe(f, a, M, sk.c); if (a.multi) f.multi = { n: a.multi - 1, t: .15, a, M, c: sk.c }; break;
    case 'slam':
      if (a.leap) { f.vy = -950 * G.P.jump; f.onGround = false; }
      if (f.onGround && !a.leap) doSlam(f, a, M); else f.slam = { a, M, t: 0 };
      break;
    case 'pull':
      ringFx(f.x, f.y - 20, a.r, sk.c, .5);
      for (const o of enemiesIn(f, a.r)) { const g = Math.atan2(f.y - o.y, f.x - o.x); o.vx = Math.cos(g) * a.force; o.vy = Math.sin(g) * a.force - 250; o.st.hit = .35; o.onGround = false; }
      break;
    case 'push':
      ringFx(f.x + Math.cos(ang) * 60, f.y - 20, a.r * .6, sk.c, .35);
      for (const o of enemiesIn(f, a.r)) {
        const g = Math.atan2(o.y - f.y, o.x - f.x); if (Math.cos(angDiff(g, ang)) < .1) continue;
        hurt(o, a.dmg * M, Math.cos(g) * a.force, Math.sin(g) * a.force * .5 - a.force * .35, f, {});
      }
      for (const p of G.projs) if (p.team !== f.team && Math.hypot(p.x - f.x, p.y - f.y) < a.r) { p.vx = Math.cos(ang) * 900; p.vy = Math.sin(ang) * 900; p.team = f.team; p.owner = f; p.hit = new Set(); }
      break;
    case 'dash':
      f.st.dash = a.dur; f.dashA = { dmg: a.dmg, st: a.st, hit: new Set(), M, c: sk.c, ground: f.onGround };
      { const sp = a.spd * .75; f.vx = Math.cos(ang) * sp; f.vy = G.rules.zeroG ? Math.sin(ang) * sp : Math.min(0, Math.sin(ang) * sp * .5) - 150; }
      if (!G.rules.zeroG) f.onGround = false;
      break;
    case 'leap': f.vy = -a.v * G.P.jump; f.onGround = false; f.airJumps = Math.max(f.airJumps, 1); burst(f.x, f.y + 36 * f.s, '#ddd', 10, 250); break;
    case 'tele': {
      const t = f.aimTarget; const tries = [];
      if (t && t.pts) tries.push([t.x - t.dir * 60 * t.s, t.y], [t.x + t.dir * 60 * t.s, t.y]);
      tries.push([f.x + Math.cos(ang) * 250, f.y], [f.x + Math.cos(ang) * 150, f.y - 40]);
      for (const [x, y] of tries) if (freeAt(x, y, f.s) && x > 0 && x < G.map.w) { teleportF(f, x, y); f.vy = 0; break; }
      break;
    }
    case 'self': applyStatus(f, a.st, a.d); if (a.st === 'float') f.vy = Math.min(f.vy, -300); break;
    case 'heal': {
      const hs = [f]; if (a.team) for (const o of G.fighters) if (o.alive && o !== f && o.team === f.team && Math.hypot(o.x - f.x, o.y - f.y) < 320) hs.push(o);
      for (const o of hs) { if (G.rules.noHP) o.dmgPct = Math.max(0, o.dmgPct - a.amt); else o.hp = Math.min(o.maxHp, o.hp + a.amt); o.hpShowT = 2.5; fxText(o.x, o.y - 80, '+' + a.amt, '#4f8', 20); burst(o.pts[1].x, o.pts[1].y, '#4f8', 10, 150, 4, .6, -200); }
      break;
    }
    case 'summon': spawnSummon(f, a.what, a.n || 1, M); break;
    case 'rain': {
      const t = f.aimTarget || { x: f.x + f.dir * 300 };
      for (let i = 0; i < a.n; i++) {
        const p = Object.assign({}, a.p, { x: t.x + (i - (a.n - 1) / 2) * 45, y: -60 - i * 25, vx: 0, vy: a.p.spd, owner: f, team: f.team, t: 0, hit: new Set(), ang: Math.PI / 2, dmg: a.p.dmg * M, color: a.p.color || w.color, life: 3 });
        G.projs.push(p);
      }
      break;
    }
    case 'beam': doBeam(f, { dmg: a.dmg * M, knock: a.knock, len: a.len, st: a.st, color: sk.c, hand: wi }); break;
  }
}
function doBeam(f, o) {
  const h = f.pts[f.hands[o.hand ? 1 : 0]], ang = f.aim; let len = o.len || 900;
  for (let d = 0; d < len; d += 8) if (solidAt(h.x + Math.cos(ang) * d, h.y + Math.sin(ang) * d)) { len = d; break; }
  const x2 = h.x + Math.cos(ang) * len, y2 = h.y + Math.sin(ang) * len;
  G.beams.push({ x1: h.x, y1: h.y, x2, y2, t: .18, c: o.color, w: o.w || 8 });
  for (const e of G.fighters) if (e.alive && canHit(f, e) && segHitsBody(h.x, h.y, x2, y2, e, 10 * e.s + 6)) hurt(e, o.dmg, Math.cos(ang) * o.knock, -o.knock * .4, f, { st: o.st });
}

/* ===== Beschwörungen ===== */
function spawnSummon(f, what, n, M) {
  const h = f.pts[f.hands[0]], base = { owner: f, team: f.team, t: 0, M };
  for (let i = 0; i < n; i++) {
    if (what === 'mine') G.summons.push(Object.assign({ type: 'mine', x: h.x, y: h.y, vx: Math.cos(f.aim) * 350, vy: -250, life: 14, r: 8 }, base));
    else if (what === 'minion') G.summons.push(Object.assign({ type: 'minion', x: f.x + f.dir * (30 + i * 25), y: f.y, vx: 0, vy: -200, life: 12, hp: 25, r: 10, bite: 0 }, base));
    else if (what === 'turret') G.summons.push(Object.assign({ type: 'turret', x: f.x + f.dir * 40, y: f.y, vx: 0, vy: 0, life: 9, hp: 40, r: 12, cd: .5 }, base));
    else if (what === 'springtrap') G.summons.push(Object.assign({ type: 'spring', x: f.x + f.dir * 50, y: f.y, vx: 0, vy: 0, life: 12, r: 12 }, base));
    else if (what === 'cloud') { const t = f.aimTarget || { x: f.x + f.dir * 250, y: f.y }; G.summons.push(Object.assign({ type: 'cloud', x: t.x, y: (t.y || f.y) - 260, life: 3.2, cd: .5, r: 40 }, base)); }
    else if (what === 'hole') G.summons.push(Object.assign({ type: 'hole', x: f.x + Math.cos(f.aim) * 230, y: f.y - 30 + Math.sin(f.aim) * 150, life: 2.6, r: 280 }, base));
    else if (what === 'portal') {
      const t = f.aimTarget; const bx = t && t.pts ? t.x : f.x + f.dir * 400, by = t && t.pts ? t.y - 300 : f.y - 150;
      G.summons.push(Object.assign({ type: 'portal', a: { x: f.x + f.dir * 40, y: f.y - 10 }, b: { x: clamp(bx, 60, G.map.w - 60), y: Math.max(60, by) }, life: 6, cdMap: new Map() }, base));
    }
    else if (what === 'wall') { const x = f.x + f.dir * 60 - 15; if (!G.fighters.some(o => o.alive && Math.abs(o.x - (x + 15)) < 30 && Math.abs(o.y - f.y) < 100)) G.blocks.push({ x, y: f.y - 70 * f.s, w: 30, h: 106 * f.s, t: 'solid', temp: 6, bx: x, by: f.y, dx: 0, dy: 0, wall: 1 }); }
  }
}
function summonPhys(s, dt) {
  s.vy += (G.rules.zeroG ? 0 : G.P.grav) * dt; s.x += s.vx * dt; s.y += s.vy * dt;
  for (const b of G.blocks) if (solidB(b) && s.x > b.x - s.r && s.x < b.x + b.w + s.r && s.y + s.r > b.y && s.y - s.r < b.y + b.h) {
    if (s.y < b.y + 8 && s.vy >= 0) { s.y = b.y - s.r; s.vy = 0; s.vx *= .8; s.ground = true; } else { s.x -= s.vx * dt; s.vx = -s.vx * .5; }
  }
}
function updSummons(dt) {
  for (const s of G.summons) {
    s.t += dt; s.life -= dt; if (s.life <= 0 || (s.hp != null && s.hp <= 0)) { s.dead = true; burst(s.x || s.a.x, s.y || s.a.y, '#ccc', 6, 150); continue; }
    if (s.type === 'mine') {
      summonPhys(s, dt);
      if (s.t > .6 && enemiesIn(s.owner, 45, s.x, s.y).length) { explode(s.x, s.y, 95, 20 * s.M, s.owner); s.dead = true; }
    } else if (s.type === 'minion') {
      summonPhys(s, dt); s.bite -= dt;
      const t = nearestEnemy(s.owner, 900, s.x, s.y, s.team);
      if (t) {
        s.vx = approach(s.vx, Math.sign(t.x - s.x) * 260, 1500 * dt);
        if (s.ground && (solidAt(s.x + Math.sign(s.vx) * 20, s.y) || t.y < s.y - 80) && Math.random() < .05) { s.vy = -650; s.ground = false; }
        if (Math.hypot(t.x - s.x, t.y - s.y) < 45 * t.s && s.bite <= 0) { s.bite = .7; hurt(t, 6 * s.M, Math.sign(t.x - s.x) * 200, -150, s.owner, {}); }
      }
      s.ground = false;
      if (s.y > G.map.h + 200) s.dead = true;
    } else if (s.type === 'turret') {
      summonPhys(s, dt); s.cd -= dt;
      const t = nearestEnemy(s.owner, 800, s.x, s.y, s.team);
      if (t && s.cd <= 0) { s.cd = .8; const a = Math.atan2(t.pts[1].y - s.y + 10, t.x - s.x); s.ang = a; fireProj(s.owner, PR({ spd: 1000, dmg: 5 * s.M, shape: 'bullet', r: 3, color: '#ff8' }), s.x, s.y - 14, a, null, 0); Sfx.play('shoot'); }
    } else if (s.type === 'spring') {
      summonPhys(s, dt);
      for (const o of enemiesIn(s.owner, 30, s.x, s.y)) { o.vy = -1350; o.onGround = false; o.st.hit = .4; s.dead = true; Sfx.play('jump'); ringFx(s.x, s.y, 30, '#ff0'); }
    } else if (s.type === 'cloud') {
      s.cd -= dt; const t = nearestEnemy(s.owner, 500, s.x, s.y + 250, s.team); if (t) s.x = approach(s.x, t.x, 200 * dt);
      if (s.cd <= 0) {
        s.cd = .9; let y2 = s.y + 900; for (let d = 0; d < 900; d += 10) if (solidAt(s.x, s.y + d)) { y2 = s.y + d; break; }
        G.beams.push({ x1: s.x, y1: s.y, x2: s.x + rand(-20, 20), y2, t: .15, c: '#ff4', w: 6, zig: 1 }); Sfx.play('shoot');
        for (const o of G.fighters) if (o.alive && canHit(s.owner, o) && Math.abs(o.x - s.x) < 30 * o.s && o.y > s.y && o.y < y2 + 40) hurt(o, 12 * s.M, rand(-200, 200), -400, s.owner, { st: ['stun', .5] });
      }
    } else if (s.type === 'hole') {
      for (const o of G.fighters) if (o.alive && canHit(s.owner, o)) { const d = Math.hypot(o.x - s.x, o.y - s.y); if (d < s.r) { const a = Math.atan2(s.y - o.y, s.x - o.x), f = (1 - d / s.r) * 3200 * dt; o.vx += Math.cos(a) * f; o.vy += Math.sin(a) * f - 600 * dt; if (d < 40 && (s.tick = (s.tick || 0) - dt) <= 0) { s.tick = .3; hurt(o, 5 * s.M, 0, 0, s.owner, { noKnock: 1 }); } } }
      for (const p of G.projs) if (p.team !== s.team && Math.hypot(p.x - s.x, p.y - s.y) < 60) p.dead = true;
    } else if (s.type === 'portal') {
      for (const o of G.fighters) {
        if (!o.alive) continue; const cd = s.cdMap.get(o) || 0; if (G.time < cd) continue;
        for (const [a, b] of [[s.a, s.b], [s.b, s.a]]) if (Math.hypot(o.x - a.x, o.y - a.y) < 40 * o.s) { teleportF(o, b.x, b.y); s.cdMap.set(o, G.time + .8); break; }
      }
    }
  }
  G.summons = G.summons.filter(s => !s.dead);
}

/* ===== Ball (Fußball) ===== */
function updBall(dt) {
  const b = G.ball; if (!b) return;
  b.vy += G.P.grav * .8 * dt; b.vx *= Math.pow(.6, dt); b.spin = (b.spin || 0) + b.vx * dt / b.r;
  const sp = Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt, n = Math.max(1, Math.ceil(sp / 8));
  for (let k = 0; k < n; k++) {
    b.x += b.vx * dt / n; b.y += b.vy * dt / n;
    for (const bl of G.blocks) {
      if (!solidB(bl)) continue;
      const cx = clamp(b.x, bl.x, bl.x + bl.w), cy = clamp(b.y, bl.y, bl.y + bl.h), dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
      if (d < b.r && d > 0) { const nx = dx / d, ny = dy / d; b.x = cx + nx * b.r; b.y = cy + ny * b.r; const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.7 * vn * nx; b.vy -= 1.7 * vn * ny; } }
    }
  }
  b.hcd = (b.hcd || 0) - dt;
  for (const f of G.fighters) {
    if (!f.alive) continue;
    const P = f.pts, d = segDist(b.x, b.y, P[0].x, P[0].y, P[2].x, P[2].y) - 4;
    const d2 = Math.min(segDist(b.x, b.y, P[2].x, P[2].y, P[8].x, P[8].y), segDist(b.x, b.y, P[2].x, P[2].y, P[10].x, P[10].y));
    const dd = Math.min(d, d2);
    if (dd < b.r + 6 * f.s) {
      const a = Math.atan2(b.y - f.y + 10, b.x - f.x);
      b.vx = Math.cos(a) * 350 + f.vx * .9; b.vy = Math.min(b.vy, Math.sin(a) * 300 - 150);
      b.x = f.x + Math.cos(a) * (b.r + 16 * f.s);
      if (b.spiky && b.hcd <= 0) { b.hcd = .4; hurt(f, 12, Math.cos(a) * -400, -300, null, { env: 1 }); }
    }
  }
}

/* ===== Riesenkrake ===== */
function updOcto(dt) {
  const o = G.octo; if (!o) return; o.t += dt;
  const water = G.liquids.find(l => l.t === 'water'); if (!water) return;
  if (o.state === 'idle') {
    if (o.t > o.next) {
      const cand = G.fighters.filter(f => f.alive && f.y > water.y - 330 && f.x > water.x && f.x < water.x + water.w);
      if (cand.length) { const f = pick(cand); o.state = 'warn'; o.t = 0; o.x = f.x; o.target = f; } else o.t = o.next - 1;
    }
  } else if (o.state === 'warn') {
    if (Math.random() < .5) burst(o.x + rand(-30, 30), water.y, '#cef', 1, 80, 5, .5, -100);
    if (o.t > 1.1) { o.state = 'rise'; o.t = 0; Sfx.play('splash'); }
  } else if (o.state === 'rise') {
    o.h = Math.min(330, o.t / .35 * 330);
    for (const f of G.fighters) {
      if (!f.alive || o.grab) continue;
      if (Math.abs(f.x - o.x) < 40 * f.s && f.y > water.y - o.h - 30) { o.grab = f; f.st.grabbed = 3; fxText(f.x, f.y - 80, 'Vom Kraken geschnappt!', '#f8f', 18); }
    }
    if (o.t > .55) { o.state = 'pull'; o.t = 0; }
  } else if (o.state === 'pull') {
    o.h = Math.max(0, 330 * (1 - o.t / .9));
    const f = o.grab;
    if (f && f.alive) {
      const ty = water.y - o.h + 20; f.x = o.x; f.y = ty; for (const p of f.pts) { p.x = lerp(p.x, o.x, .3); }
      if (o.t > .85) {
        f.st.grabbed = 0;
        if (G.rules.instantKO) { burst(f.x, water.y, '#9cf', 25, 400); ringOut(f, 'octopus'); }
        else { hurt(f, 30, rand(-1, 1) * 600, -1300, null, { env: 1, unblock: 1 }); f.y = water.y - 120; }
      }
    }
    if (o.t > .9) { o.state = 'idle'; o.t = 0; o.next = rand(7, 12); o.grab = null; o.h = 0; }
  }
}

/* ===== Spielschritt ===== */
function stepGame(dt) {
  G.time += dt;
  updateBlocks(dt);
  const M = G.mode;
  if (M && M.countdown > 0) M.countdown -= dt;
  if (M && M.preStep) M.preStep(dt);
  for (const f of G.fighters) {
    if (!f.alive) continue;
    if (f.ctrl) Object.assign(f.input, f.ctrl.poll(G.time));
    else if (f.lanId != null) Object.assign(f.input, Net.takeInput(f.lanId));
    if ((f.ctrl || f.lanId != null) && f.input.auto && !f.input.atk) f.input.atk = autoAttack(f);
    else if (f.ai) aiThink(f, dt);
    if (M && M.countdown > 0) { f.input.atk = false; f.input.skl = false; f.input.flick = null; }
  }
  for (const f of G.fighters) f.update(dt);
  for (const p of G.projs) if (!p.dead) updProj(p, dt);
  G.projs = G.projs.filter(p => !p.dead);
  updSummons(dt); updBall(dt); updOcto(dt); updParts(dt);
  if (M && M.update) M.update(dt);
}

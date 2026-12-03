'use strict';
/* ===== Spielmodi ===== */
const MODIFIERS = [
  { id: 'normal', name: 'Normal', desc: 'Standardregeln.' },
  { id: 'nohp', name: 'Ohne Lebensleiste', desc: 'Nur Ring-Out zählt. Schaden erhöht den Rückstoß (%).', ico: 'wave' },
  { id: 'onehit', name: 'Instant-KO', desc: 'Jeder Treffer ist sofort tödlich.', ico: 'skull' },
  { id: 'zerog', name: 'Schwerelos', desc: 'Keine Schwerkraft – frei in alle Richtungen schweben.', ico: 'grav' },
  { id: 'shields', name: 'Schildstart', desc: 'Alle starten mit aktiver Energieblase (3 Treffer).', ico: 'shield' },
  { id: 'double', name: 'Double Trouble', desc: 'Jeder kämpft mit zwei Waffen gleichzeitig.', ico: 'swords' },
  { id: 'giant', name: 'Riesenkampf', desc: 'Alle Kämpfer sind riesig.', ico: 'boss' },
  { id: 'turbo', name: 'Turbo', desc: 'Schneller laufen, kürzere Abklingzeiten.', ico: 'bolt' }
];
const CPU_COLORS = ['#e0e0e0', '#ff9a3c', '#ff5b5b', '#9be15d', '#ff7ad9', '#7ad9ff', '#c9a227'];
const BOSS_NAMES = ['Grobian', 'Hackebeil', 'Donnerfaust', 'Schattenfürst', 'Eisenkiefer', 'Feuerzahn', 'Knochenbrecher', 'Sturmriese'];

function makeRules(r, mod = 'normal') {
  r = Object.assign({ gravity: true, instantKO: true, shield: true }, r || {});
  return { gravity: r.gravity, instantKO: r.instantKO, shield: r.shield, zeroG: !r.gravity || mod === 'zerog', noHP: mod === 'nohp', oneHit: mod === 'onehit', shieldStart: mod === 'shields', double: mod === 'double', giant: mod === 'giant', turbo: mod === 'turbo', mod };
}
function defRules(mod) { const s = Save.data.settings; return makeRules({ gravity: s.gravity, instantKO: s.instantKO, shield: s.shield }, mod); }
function weaponPool(human) { return human ? Save.data.unlocked.map(id => WMAP[id]).filter(w => w && w.cat !== 'hidden') : PLAYABLE.filter(w => w.price >= 0); }
function slotWeapons(slot, rules) {
  const pool = weaponPool(slot.type === 'human');
  const w0 = (!slot.weapon || slot.weapon === 'random') ? pick(pool).id : slot.weapon;
  const ws = [w0];
  if (rules.double) ws.push(slot.weapon2 && slot.weapon2 !== 'random' ? slot.weapon2 : pick(pool.filter(w => w.id !== w0)).id);
  return ws;
}
function makeFighter(slot, pos, rules, extra = {}) {
  const human = slot.type === 'human';
  const prof = slot.look || slot.lanProfile || (slot.profile != null ? Save.data.profiles[slot.profile] : null);
  if (!slot.weapon && prof && prof.weapon) slot = Object.assign({}, slot, { weapon: prof.weapon });
  const ws = slotWeapons(slot, rules);
  const up = human && Save.data.settings.upgrades;
  const wLv = ws.map(id => up ? wLevel(id) : 0);
  const mastery = ws.map(id => human && (Save.data.mastery[id] || 0) >= 25 && Save.data.masteryOn[id] !== false);
  const sEff = (extra.scale || 1) * (rules.giant ? 1.35 : 1);
  const f = new Fighter(Object.assign({
    x: pos[0], y: pos[1] - 36 * sEff - 1,
    name: slot.name || (prof ? prof.name : 'CPU ' + ((slot.idx || 0) + 1)), color: slot.color || (prof ? prof.color : CPU_COLORS[(slot.idx || 0) % CPU_COLORS.length]),
    hat: slot.hat || (prof ? prof.hat : 'none'), team: slot.team,
    color2: prof ? prof.color2 : undefined, lefty: prof ? !!prof.lefty : false,
    ctrl: human ? new Controller(slot.scheme) : null, ai: slot.type === 'cpu' ? (slot.ai || Save.data.settings.cpu) : 0,
    human, lanId: slot.type === 'lan' ? slot.lanId : undefined, weapons: ws, wLv, mastery, bubble: rules.shieldStart ? 3 : 0, slot
  }, extra));
  if (human || slot.type === 'lan') f.tag = f.name;
  return f;
}
/* Liefert n Startpunkte – bei mehr Kämpfern als Startpunkten (SuperLAN) werden weitere auf den Plattformen verteilt */
function spawnsFor(m, n) {
  const base = shuffle(m.spawns.slice()); if (n <= base.length) return base;
  const plats = m.blocks.filter(b => (b.t === 'solid' || b.t === 'ice') && b.w >= 80 && b.y > 80 && b.y < m.h - 20 &&
    !m.blocks.some(o => o !== b && SOLID[o.t] && o.x < b.x + b.w && o.x + o.w > b.x && o.y < b.y && o.y + o.h > b.y - 110));
  const extra = [], need = n - base.length, total = plats.reduce((a, b) => a + b.w, 0) || 1;
  for (const b of plats) { const k = Math.max(1, Math.round(need * b.w / total) + 1); for (let i = 0; i < k; i++) extra.push([b.x + b.w * (i + 1) / (k + 1), b.y]); }
  return base.concat(shuffle(extra)).slice(0, Math.max(n, base.length));
}
function resetWorld() { G.projs = []; G.parts = []; G.beams = []; G.summons = []; G.texts = []; }
function reviveF(f, pos) {
  f.alive = true; f.hp = f.maxHp; f.dmgPct = 0; f.st = {}; f.vx = f.vy = 0; f.deadT = 0; f.shieldE = 100; f.shieldHits = 3; f.shieldCD = 0; f.charging = false; f.chargeLock = false; f.slam = null; f.multi = null; f.swing = [null, null];
  f.x = pos[0]; f.y = pos[1] - 36 * f.s - 1; f.lastHit = null; f.onGround = false; f.charging = false;
  f.pose(); for (const p of f.pts) { p.x = p.px = p.tx; p.y = p.py = p.ty; }
}
function startGame(mode) {
  Editor.active = false;
  G.mode = mode; G.rules = mode.rules; G.P = Phys.presets[mode.physics || Save.data.settings.physics] || Phys.presets.modern;
  G.fighters = []; resetWorld(); G.ball = null; G.base = null; G.time = 0; G.shake = 0;
  G.running = true; G.paused = false; G.client = false;
  mode.init(); hideMenus(); Save.data.stats.games++; Save.save();
}
function rewardHumans(won, kos, base) {
  const coins = Math.round((won ? base.winC : base.loseC) + kos * 5), xp = Math.round(won ? base.winX : base.loseX);
  addCoins(coins); addXP(xp); if (won) Save.data.stats.wins++; Save.save();
  return { coins, xp };
}

/* ===== Battle ===== */
class BattleMode {
  constructor(cfg) { this.cfg = cfg; this.rules = cfg.rules; this.physics = cfg.physics; this.score = {}; this.round = 0; this.target = cfg.rounds || 3; this.kos = 0; this.title = cfg.title || 'Battle'; }
  init() { this.newRound(); }
  pickMap() { const c = this.cfg; if (c.map === 'random') return pick(c.pool || BATTLE_MAPS); return c.map; }
  newRound() {
    this.round++; resetWorld(); loadMap(this.pickMap());
    const sp = spawnsFor(G.map, this.cfg.slots.length);
    G.fighters = this.cfg.slots.map((s, i) => { s.idx = i; return makeFighter(s, sp[i % sp.length], this.rules); });
    this.countdown = 2.2; this.banner = { txt: 'Runde ' + this.round, t: 1.4 }; this.endT = null;
    if (Net.role === 'host') Net.sendMap();
  }
  teamsAlive() { return new Set(G.fighters.filter(f => f.alive).map(f => f.team)); }
  update(dt) {
    if (this.banner) this.banner.t -= dt;
    if (this.done) return;
    if (this.endT == null) {
      const ta = this.teamsAlive();
      if (ta.size <= 1) {
        this.endT = 2.2; this.winTeam = ta.size ? [...ta][0] : null;
        this.banner = { txt: this.winTeam == null ? 'Unentschieden!' : this.teamLabel(this.winTeam) + ' gewinnt die Runde!', t: 2.2, c: TEAM_COLORS[this.winTeam] };
        Sfx.play('win');
      }
    } else {
      this.endT -= dt;
      if (this.endT <= 0) {
        if (this.winTeam != null) this.score[this.winTeam] = (this.score[this.winTeam] || 0) + 1;
        if (this.winTeam != null && this.score[this.winTeam] >= this.target) this.finish(); else this.newRound();
      }
    }
  }
  teamLabel(t) {
    const n = this.cfg.slots.filter(s => s.team === t).length;
    if (n === 1) { const f = G.fighters.find(f => f.team === t); return f ? f.name : 'Team ' + TEAM_NAMES[t]; }
    return 'Team ' + TEAM_NAMES[t];
  }
  hudText() {
    const teams = [...new Set(this.cfg.slots.map(s => s.team))];
    if (teams.length > 4) return 'Runde ' + this.round + ' · Übrig: ' + G.fighters.filter(f => f.alive).length + '/' + G.fighters.length + ' · Ziel ' + this.target + ' Siege';
    return (this.rules.mod !== 'normal' ? (MODIFIERS.find(m => m.id === this.rules.mod) || {}).name + ' · ' : '') + teams.map(t => TEAM_NAMES[t] + ': ' + (this.score[t] || 0)).join('  ·  ') + '   (Ziel ' + this.target + ')';
  }
  onKill(v, k) {
    if (k && k.human) {
      this.kos++; const id = k.weapons[0].id; Save.data.mastery[id] = (Save.data.mastery[id] || 0) + 1;
      if (Save.data.mastery[id] === 25) toast('Meisterschaft freigeschaltet: ' + k.weapons[0].name, 'trophy');
      Save.data.stats.kos++;
    }
  }
  finish() {
    this.done = true; G.paused = true;
    const humans = this.cfg.slots.filter(s => s.type === 'human'), lan = this.cfg.slots.some(s => s.type === 'lan');
    const won = humans.some(s => s.team === this.winTeam);
    let rw = null;
    if (humans.length) rw = rewardHumans(won, this.kos, lan ? { winC: 60, loseC: 15, winX: 60, loseX: 25 } : { winC: 30, loseC: 10, winX: 45, loseX: 20 });
    const title = this.teamLabel(this.winTeam) + ' gewinnt!';
    if (Net.role === 'host') Net.broadcast({ t: 'end', title });
    showResults({
      title, sub: Object.entries(this.score).map(([t, s]) => TEAM_NAMES[t] + ': ' + s).join(' · '), rw,
      again: () => startGame(new this.constructor(this.cfg)), againLabel: 'Revanche'
    });
  }
}

/* ===== Survival ===== */
class SurvivalMode {
  constructor(cfg) { this.cfg = cfg; this.rules = defRules('normal'); this.physics = Save.data.settings.physics; this.title = 'Survival'; }
  init() {
    loadMap(SURV_MAPS[this.cfg.arena]); const m = G.map;
    this.players = this.cfg.slots.map((s, i) => { s.idx = i; return makeFighter(s, m.spawns[i], this.rules); });
    G.fighters = [...this.players];
    if (this.cfg.base) G.base = { x: m.base[0], y: m.base[1], hp: 800, max: 800, team: 0 };
    this.wave = 0; this.kills = 0; this.streak = 0; this.nextWave();
  }
  nextWave() {
    this.wave++; this.toSpawn = 3 + this.wave * 2; this.bossWave = this.wave % 5 === 0; this.bossSpawned = false;
    this.spawnT = 1.5; this.banner = { txt: 'Welle ' + this.wave + (this.bossWave ? ' – BOSS!' : ''), t: 1.8, c: this.bossWave ? '#f55' : '#fff' };
    G.fighters = G.fighters.filter(f => f.alive || this.players.includes(f));
    for (const p of this.players) p.hp = Math.min(p.maxHp, p.hp + 20);
  }
  spawnEnemy() {
    const m = G.map, sp = pick(m.enemySpawns), w = this.wave, r = Math.random(); let o;
    if (this.bossWave && !this.bossSpawned) { this.bossSpawned = true; o = { name: 'Brutalo', color: '#7a3', weapons: [pick(['hammer', 'battleaxe', 'pickaxe'])], scale: 1.7, hp: 250 + w * 25, zombie: true, boss: true }; }
    else if (r < .45) o = { name: 'Zombie', color: '#7c5', weapons: ['claws'], hp: 35 + w * 6, zombie: true };
    else if (r < .6) o = { name: 'Bomber', color: '#c66', weapons: ['bomb'], hp: 40 + w * 5 };
    else o = { name: 'Krieger', color: pick(['#999', '#b66', '#69b', '#b9b', '#cb6']), weapons: [pick(PLAYABLE.filter(x => x.price >= 0)).id], hp: 45 + w * 7 };
    const sc = o.scale || 1;
    const f = new Fighter(Object.assign({ x: sp[0] + rand(-20, 20), y: sp[1] - 36 * sc, team: 1, ai: Math.min(4, 1 + Math.floor(w / 3)), enemy: true }, o));
    f.baseHunter = !!this.cfg.base && (o.zombie || Math.random() < .3);
    G.fighters.push(f); this.toSpawn--;
  }
  update(dt) {
    if (this.banner) this.banner.t -= dt;
    if (this.over || this.picking) return;
    if (this.players.some(p => !p.alive)) return this.gameOver(this.players.length > 1 ? 'Ein Spieler ist gefallen – gemeinsames Game Over!' : 'Du bist gefallen!');
    if (G.base && G.base.hp <= 0) return this.gameOver('Die Basis wurde zerstört!');
    const enemies = G.fighters.filter(f => f.team === 1 && f.alive);
    this.spawnT -= dt;
    if (this.toSpawn > 0 && this.spawnT <= 0 && enemies.length < 4 + Math.floor(this.wave / 2)) { this.spawnEnemy(); this.spawnT = Math.max(.4, 1.6 - this.wave * .08); }
    if (this.toSpawn <= 0 && enemies.length === 0) { this.picking = true; addXP(15); addCoins(this.wave * 2); setTimeout(() => showUpgradePick(this), 700); }
  }
  afterPick() { this.picking = false; this.nextWave(); }
  onKill(v, k) {
    if (v.team === 1) { this.kills++; if (k && k.human) { this.streak++; if (this.streak % 5 === 0) { addCoins(5); toast('Killstreak ' + this.streak + '! +5 Münzen', 'coin'); } } }
    else this.streak = 0;
  }
  aiGoal(f) {
    if (f.team === 1 && f.baseHunter && G.base && G.base.hp > 0) {
      if (nearestEnemy(f, 130)) return null;
      const b = G.base, d = Math.abs(b.x - f.x);
      return { x: b.x, y: b.y - 40, atk: d < 80, range: 60, exact: d > 50, aim: Math.atan2(b.y - 50 - f.pts[1].y, b.x - f.x) };
    }
    return null;
  }
  hudFighters() { return this.players; }
  hudText() { return 'Welle ' + this.wave + ' · Gegner übrig: ' + (this.toSpawn + G.fighters.filter(f => f.team === 1 && f.alive).length) + ' · Kills: ' + this.kills + (G.base ? ' · Basis: ' + Math.max(0, Math.round(G.base.hp)) : ''); }
  gameOver(why) {
    this.over = true;
    setTimeout(() => {
      G.paused = true; const best = Save.data.survBest, a = this.cfg.arena; const rec = this.wave > (best[a] || 0); if (rec) best[a] = this.wave;
      const rw = { coins: this.wave * 8 + this.kills, xp: this.wave * 10 }; addCoins(rw.coins); addXP(rw.xp);
      showResults({ title: 'Game Over – Welle ' + this.wave, sub: why + ' · Kills: ' + this.kills + (rec ? ' · Neuer Rekord!' : ''), rw, again: () => startGame(new SurvivalMode(this.cfg)), againLabel: 'Nochmal' });
    }, 1500);
  }
}

/* ===== Boss-Modus ===== */
class BossMode {
  constructor(cfg) { this.cfg = cfg; this.rules = defRules('normal'); this.physics = Save.data.settings.physics; this.title = 'Boss'; }
  init() {
    const b = Save.data.boss; this.ch = b.chapter; this.fi = b.fight;
    loadMap(HAND_MAPS[(this.ch * 5 + this.fi) % HAND_MAPS.length]);
    const sp = G.map.spawns; this.cfg.slot.idx = 0;
    this.player = makeFighter(this.cfg.slot, sp[0], this.rules);
    const fin = this.fi === 4, pool = PLAYABLE.filter(w => w.price >= 0), sc = 1.5 + this.fi * .06 + (fin ? .3 : 0);
    const w1 = pick(pool).id; let w2 = pick(pool).id; while (w2 === w1) w2 = pick(pool).id;
    this.boss = new Fighter({ x: sp[1][0], y: sp[1][1] - 36 * sc - 1, name: BOSS_NAMES[(this.ch * 5 + this.fi) % BOSS_NAMES.length] + (fin ? ' (Kapitelboss)' : ''), color: fin ? '#ff3b3b' : pick(['#a33', '#636', '#353', '#346']), hat: fin ? 'crown' : pick(['horns', 'viking', 'helmet', 'mask']), team: 1, ai: 4, boss: true, scale: sc, hp: 200 + this.ch * 60 + this.fi * 30 + (fin ? 150 : 0), weapons: [w1, w2] });
    const moves = ['slam', 'bombs', 'charge', 'summon', 'snipe']; shuffle(moves);
    this.boss.bossMoves = fin ? moves.slice(0, 2) : [moves[0]];
    G.fighters = [this.player, this.boss]; this.moveT = 4; this.countdown = 2.2;
    this.banner = { txt: `Kapitel ${this.ch} – Kampf ${this.fi + 1}/5`, t: 1.8 };
  }
  update(dt) {
    if (this.banner) this.banner.t -= dt;
    if (this.done) return;
    const b = this.boss;
    if (b.alive && this.countdown <= 0) { this.moveT -= dt; if (this.moveT <= 0) { this.moveT = rand(4.5, 6.5); this.bossMove(pick(b.bossMoves)); } }
    if (!b.alive) { this.done = true; setTimeout(() => this.win(), 1500); }
    else if (!this.player.alive) { this.done = true; setTimeout(() => showBossContinue(this), 1200); }
  }
  bossMove(m) {
    const b = this.boss, p = this.player; fxText(b.x, b.y - 120 * b.s, '!', '#f33', 44);
    switch (m) {
      case 'slam': b.vy = -1100; b.onGround = false; b.slam = { a: { r: 420, dmg: 22, knock: 700 }, M: 1, t: 0 }; break;
      case 'bombs': for (let i = 0; i < 6; i++) G.projs.push(Object.assign(PR({ spd: 0, dmg: 18, g: 1, shape: 'bomb', r: 10, boom: 100, fuse: 3, bounce: 2, life: 4 }), { x: p.x + (i - 2.5) * 90, y: -60 - i * 40, vx: rand(-40, 40), vy: 100, owner: b, team: 1, t: 0, hit: new Set(), ang: 0, color: '#222' })); break;
      case 'charge': b.st.dash = .5; b.dashA = { dmg: 24, hit: new Set(), M: 1, c: '#f33' }; b.vx = Math.sign(p.x - b.x) * 1300; b.vy = -200; break;
      case 'summon': spawnSummon(b, 'minion', 2, 1); break;
      case 'snipe': fireProj(b, PR({ spd: 1200, dmg: 12, knock: 400, shape: 'plasma', r: 9, color: '#f44', n: 3, spread: .3 }), b.pts[b.hands[0]].x, b.pts[b.hands[0]].y, b.aim, null, 0); Sfx.play('shoot'); break;
    }
  }
  revive() { addCoins(-30); reviveF(this.player, G.map.spawns[0]); this.player.st.untouch = 2; this.done = false; this.countdown = 1.5; G.paused = false; }
  win() {
    G.paused = true;
    const rw = { coins: 40 + this.ch * 10, xp: 60 }; const bs = Save.data.boss; let sub = '';
    bs.fight++; if (bs.fight >= 5) { bs.fight = 0; bs.chapter++; rw.coins += 150; sub = 'Kapitel ' + (bs.chapter - 1) + ' abgeschlossen! +150 Bonus-Münzen'; }
    addCoins(rw.coins); addXP(rw.xp); Save.save();
    showResults({ title: 'Boss besiegt!', sub, rw, again: () => startGame(new BossMode(this.cfg)), againLabel: 'Nächster Kampf' });
  }
  lose() { G.paused = true; addXP(15); showResults({ title: 'Niederlage', sub: 'Kapitel ' + this.ch + ', Kampf ' + (this.fi + 1), rw: { coins: 0, xp: 15 }, again: () => startGame(new BossMode(this.cfg)), againLabel: 'Neu versuchen' }); }
  hudText() { return `Boss-Modus · Kapitel ${this.ch} · Kampf ${this.fi + 1}/5`; }
}

/* ===== Minispiele ===== */
function miniReward(won) { return rewardHumans(won, 0, { winC: 20, loseC: 5, winX: 30, loseX: 10 }); }
class SoccerMode {
  constructor(cfg) { this.cfg = cfg; this.rules = defRules('normal'); this.rules.instantKO = false; this.physics = Save.data.settings.physics; this.title = 'Fußball'; }
  init() {
    loadMap(SOCCER_MAP); this.score = [0, 0]; this.timer = 150;
    this.cfg.slots.forEach((s, i) => { s.idx = i; s.team = i % 2; });
    G.fighters = this.cfg.slots.map(s => makeFighter(s, [0, 780], this.rules));
    this.kickoff();
  }
  kickoff() {
    const pos = [[[450, 780], [250, 780]], [[1150, 780], [1350, 780]]], cnt = [0, 0];
    for (const f of G.fighters) { reviveF(f, pos[f.team][cnt[f.team]++ % 2]); }
    G.ball = { x: 800, y: 300, vx: 0, vy: 0, r: 24, spiky: this.cfg.spiky }; resetWorld(); this.countdown = 1.5;
  }
  update(dt) {
    if (this.banner) this.banner.t -= dt;
    if (this.done) return;
    if (this.countdown <= 0) this.timer -= dt;
    for (const f of G.fighters) if (!f.alive && f.deadT > 1.5) reviveF(f, f.team ? [1350, 780] : [250, 780]);
    const b = G.ball, g = G.map.goals;
    if (b.x < g[0].x + g[0].w && b.y > g[0].y) this.goal(1);
    else if (b.x > g[1].x && b.y > g[1].y) this.goal(0);
    if (this.timer <= 0 && this.score[0] !== this.score[1]) this.finish();
  }
  goal(t) {
    this.score[t]++; this.banner = { txt: 'TOR für ' + TEAM_NAMES[t] + '!', t: 1.6, c: TEAM_COLORS[t] }; Sfx.play('win');
    burst(G.ball.x, G.ball.y, TEAM_COLORS[t], 40, 600, 7, 1);
    if (this.score[t] >= 5) return this.finish();
    this.kickoff();
  }
  finish() {
    this.done = true; G.paused = true; const w = this.score[0] > this.score[1] ? 0 : 1;
    const won = this.cfg.slots.some(s => s.type === 'human' && s.team === w);
    const rw = this.cfg.slots.some(s => s.type === 'human') ? miniReward(won) : null;
    showResults({ title: 'Team ' + TEAM_NAMES[w] + ' gewinnt!', sub: this.score.join(' : '), rw, again: () => startGame(new SoccerMode(this.cfg)), againLabel: 'Revanche' });
  }
  aimTarget(f) {
    const b = G.ball, e = nearestEnemy(f, 1000); if (!b) return e;
    if (!e || Math.hypot(b.x - f.x, b.y - f.y) < Math.hypot(e.x - f.x, e.y - f.y) + 60) return { x: b.x, y: b.y };
    return e;
  }
  aiGoal(f) {
    const b = G.ball; if (!b) return null; const dir = f.team === 0 ? 1 : -1;
    const behind = (f.x - b.x) * dir < -10, d = Math.hypot(b.x - f.x, b.y - f.y);
    if (!behind) return { x: b.x - dir * 80, y: b.y, exact: true };
    if (b.y < f.y - 120 && Math.abs(b.x - f.x) < 120) f.aiWantJump = .6;
    return { x: b.x - dir * 25, y: b.y, exact: true, atk: d < 95, range: 90, aim: Math.atan2(-.45, dir) };
  }
  hudText() { const t = Math.max(0, Math.ceil(this.timer)); return `${TEAM_NAMES[0]} ${this.score[0]} : ${this.score[1]} ${TEAM_NAMES[1]}   ·   ${t > 0 ? Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') : 'Golden Goal!'}`; }
  drawWorld(c) {
    for (const [i, g] of G.map.goals.entries()) {
      c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(g.x, g.y, g.w, g.h);
      c.strokeStyle = '#fff5'; c.lineWidth = 1; for (let x = g.x; x < g.x + g.w; x += 12) { c.beginPath(); c.moveTo(x, g.y); c.lineTo(x, g.y + g.h); c.stroke(); } for (let y = g.y; y < g.y + g.h; y += 12) { c.beginPath(); c.moveTo(g.x, y); c.lineTo(g.x + g.w, y); c.stroke(); }
      c.fillStyle = TEAM_COLORS[i] + '55'; c.fillRect(g.x, g.y, g.w, g.h);
    }
  }
}
class MetroMode {
  constructor(cfg) { this.cfg = cfg; this.rules = defRules('normal'); this.rules.zeroG = false; this.physics = Save.data.settings.physics; this.noAttack = true; this.title = 'Metro Surfer'; }
  init() {
    loadMap(metroMap((Math.random() * 1e9) | 0)); R.camX = 0;
    G.fighters = this.cfg.slots.map((s, i) => { s.idx = i; s.team = i; s.weapon = 'boots'; const f = makeFighter(s, G.map.spawns[i], this.rules); f.lane = G.map.spawns[i]; f.dir = 1; return f; });
    this.order = []; this.countdown = 3; this.banner = { txt: 'Rennen!', t: 1.5 };
  }
  update(dt) {
    if (this.banner) this.banner.t -= dt;
    if (this.done) return;
    for (const f of G.fighters) {
      if (!f.finished && f.alive && f.x >= G.map.finish) { f.finished = true; this.order.push(f); fxText(f.x, f.y - 80, 'Platz ' + this.order.length + '!', '#ffd34b', 28); if (this.order.length === 1) { this.firstT = G.time; Sfx.play('win'); } }
      if (!f.alive && f.deadT > 1) { reviveF(f, [Math.max(60, f.x - 250), f.lane[1]]); }
      if (f.finished) { f.input.x = 0; f.vx *= .9; }
    }
    if (this.order.length === G.fighters.length || (this.firstT && G.time - this.firstT > 12)) this.finish();
  }
  finish() {
    this.done = true; G.paused = true;
    const rest = G.fighters.filter(f => !this.order.includes(f)).sort((a, b) => b.x - a.x), all = [...this.order, ...rest];
    const won = all[0].human; const rw = G.fighters.some(f => f.human) ? miniReward(won) : null;
    showResults({ title: all[0].name + ' gewinnt das Rennen!', sub: all.map((f, i) => (i + 1) + '. ' + f.name).join('   '), rw, again: () => startGame(new MetroMode(this.cfg)), againLabel: 'Neues Rennen' });
  }
  aiGoal(f) { return { x: f.x + 600, y: f.y, exact: true }; }
  aiExtra(f, mx) {
    for (const b of G.blocks) if ((b.t === 'spike' || b.t === 'brake' || (b.t === 'solid' && b.h === 44)) && b.x + b.w > f.x - 10 && b.x - f.x < 70 + Math.abs(f.vx) * .5 && Math.abs(b.y + b.h - (f.y + 36)) < 30) { f.aiWantJump = .4; break; }
    return mx;
  }
  hudText() { const lead = Math.max(...G.fighters.map(f => f.x)); return 'Metro Surfer · Ziel: ' + Math.round(G.map.finish / 10) + ' m · Führung: ' + Math.round(Math.min(lead, G.map.finish) / 10) + ' m'; }
}
const TETRO = [[[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 2]], [[1, 0], [1, 1], [1, 2], [0, 2]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]]];
const TETRO_COL = ['#4dd', '#ee4', '#a4e', '#e94', '#48e', '#4d4', '#e44'];
class TetriskMode {
  constructor(cfg) { this.cfg = cfg; this.rules = defRules('normal'); this.rules.zeroG = false; this.physics = Save.data.settings.physics; this.title = 'Tetrisk'; }
  init() {
    loadMap(MAP('Tetrisk-Schacht', 'neon', [B(100, 820, 1400, 80), B(60, -600, 40, 1500), B(1500, -600, 40, 1500)], [], [[300, 820], [1300, 820], [600, 820], [1000, 820]]));
    G.fighters = this.cfg.slots.map((s, i) => { s.idx = i; s.team = i; return makeFighter(s, G.map.spawns[i], this.rules); });
    this.pieceT = 2; this.speed = 160; this.pid = 0; this.countdown = 2.2; this.banner = { txt: 'Relikte fallen!', t: 1.5 };
  }
  update(dt) {
    if (this.banner) this.banner.t -= dt;
    if (this.done) return;
    if (this.countdown > 0) return;
    this.speed = Math.min(360, this.speed + dt * 4);
    this.pieceT -= dt;
    if (this.pieceT <= 0) {
      this.pieceT = Math.max(.7, 1.6 - G.time * .01); const k = randi(0, 6), sh = TETRO[k], wcol = Math.max(...sh.map(c => c[0])) + 1;
      const gx = randi(0, 28 - wcol), id = ++this.pid;
      for (const [cx, cy] of sh) G.blocks.push({ t: 'falling', x: 100 + (gx + cx) * 50, y: -200 + cy * 50, w: 50, h: 50, col: TETRO_COL[k], piece: id, bx: 0, by: 0, dx: 0, dy: 0, hits: new Set() });
    }
    const pieces = {}; for (const b of G.blocks) if (b.t === 'falling') (pieces[b.piece] = pieces[b.piece] || []).push(b);
    const statics = G.blocks.filter(b => b.t === 'relic' || b.t === 'solid');
    for (const id in pieces) {
      const cells = pieces[id]; let dy = this.speed * dt;
      for (const c of cells) for (const s of statics) if (c.x < s.x + s.w && c.x + c.w > s.x && s.y >= c.y + c.h - .5) dy = Math.min(dy, s.y - (c.y + c.h));
      for (const c of cells) {
        c.y += dy; c.dyF = dy;
        for (const f of G.fighters) {
          if (!f.alive || c.hits.has(f)) continue; const bx = f.box();
          if (bx.r > c.x && bx.l < c.x + c.w && bx.b > c.y && bx.t < c.y + c.h && f.y > c.y + c.h / 2 - 20) {
            for (const cc of cells) cc.hits.add(f);
            const side = f.x < c.x + c.w / 2 ? -1 : 1;
            hurt(f, 30, side * 700, -250, null, { env: 1, unblock: 1 }); fxText(f.x, f.y - 80, 'Zerquetscht!', '#f55', 20);
            f.x = side < 0 ? c.x - 14 * f.s : c.x + c.w + 14 * f.s;
          }
        }
      }
      if (dy < this.speed * dt - .01) { for (const c of cells) { c.t = 'relic'; c.dyF = 0; } burst(cells[0].x + 25, cells[0].y + 50, cells[0].col, 8, 200); }
    }
    if (G.blocks.some(b => b.t === 'relic' && b.y < 260)) {
      for (const b of G.blocks) if (b.t === 'relic') burst(b.x + 25, b.y + 25, b.col, 3, 300);
      G.blocks = G.blocks.filter(b => b.t !== 'relic'); this.banner = { txt: 'Relikte zerfallen!', t: 1.2 }; Sfx.play('boom');
    }
    const alive = G.fighters.filter(f => f.alive);
    if (alive.length <= 1 && !this.endT) this.endT = G.time;
    if (this.endT && G.time - this.endT > 1.5) this.finish(alive[0]);
  }
  finish(w) {
    this.done = true; G.paused = true; const rw = G.fighters.some(f => f.human) ? miniReward(w && w.human) : null;
    showResults({ title: w ? w.name + ' überlebt!' : 'Niemand überlebt!', sub: 'Tetrisk', rw, again: () => startGame(new TetriskMode(this.cfg)), againLabel: 'Nochmal' });
  }
  aiExtra(f, mx) {
    for (const b of G.blocks) if (b.t === 'falling' && b.y < f.y && f.y - b.y < 450 && Math.abs(b.x + 25 - f.x) < 70) { return f.x < b.x + 25 ? -1 : 1; }
    return mx;
  }
  hudText() { return 'Tetrisk · Weiche den fallenden Relikten aus! Letzter gewinnt.'; }
}
class LavaRiseMode {
  constructor(cfg) { this.cfg = cfg; this.rules = defRules('normal'); this.rules.zeroG = false; this.rules.instantKO = true; this.physics = Save.data.settings.physics; this.title = 'Lavaflut'; }
  init() {
    const r = seeded((Math.random() * 1e9) | 0), bl = [B(200, 800, 1200, 100)];
    for (let y = 690; y > 150; y -= 105) { const n = 2 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const w = 150 + r() * 120, x = 120 + (i + r() * .6) * (1360 / n); bl.push(B(Math.min(x, 1480 - w), y, w, 22, r() < .15 ? 'ice' : 'solid')); } }
    loadMap(MAP('Lavaflut', 'lava', bl, [LQ(0, 980, 1600, 800, 'lava')], [[350, 800], [1250, 800], [650, 800], [950, 800]]));
    G.fighters = this.cfg.slots.map((s, i) => { s.idx = i; s.team = i; return makeFighter(s, G.map.spawns[i], this.rules); });
    this.countdown = 2.2; this.speed = 14; this.banner = { txt: 'Die Lava steigt!', t: 1.5, c: '#f80' };
  }
  update(dt) {
    if (this.banner) this.banner.t -= dt;
    if (this.done || this.countdown > 0) return;
    this.speed = Math.min(34, this.speed + dt * .5);
    const l = G.liquids[0]; l.y = Math.max(140, l.y - this.speed * dt);
    const alive = G.fighters.filter(f => f.alive);
    if (alive.length <= 1 && !this.endT) this.endT = G.time;
    if (this.endT && G.time - this.endT > 1.5) { this.done = true; G.paused = true; const w = alive[0]; const rw = G.fighters.some(f => f.human) ? miniReward(w && w.human) : null; showResults({ title: w ? w.name + ' überlebt die Lavaflut!' : 'Alle verbrannt!', rw, again: () => startGame(new LavaRiseMode(this.cfg)), againLabel: 'Nochmal' }); }
  }
  aiExtra(f, mx) {
    const l = G.liquids[0]; if (l.y - (f.y + 36) > 230) return mx;
    let best = null, bd = 1e9; for (const b of G.blocks) { if (b.y >= f.y + 20 || b.y < f.y - 260) continue; const d = Math.abs(b.x + b.w / 2 - f.x); if (d < bd) { bd = d; best = b; } }
    if (best) { if (f.onGround && f.x > best.x - 40 && f.x < best.x + best.w + 40) f.aiWantJump = 1; return Math.abs(best.x + best.w / 2 - f.x) > 20 ? Math.sign(best.x + best.w / 2 - f.x) : 0; }
    return mx;
  }
  hudText() { return 'Lavaflut · Klettere nach oben – Letzter gewinnt!'; }
}
class KingMode {
  constructor(cfg) { this.cfg = cfg; this.rules = defRules('normal'); this.physics = Save.data.settings.physics; this.title = 'Gipfelsturm'; this.target = 25; }
  init() {
    loadMap(HAND_MAPS[8]); this.zone = { x: 650, y: 560, w: 300, h: 140 }; this.pts = {};
    const sp = G.map.spawns;
    G.fighters = this.cfg.slots.map((s, i) => { s.idx = i; s.team = s.team != null ? s.team : i; return makeFighter(s, sp[i % sp.length], this.rules); });
    this.countdown = 2.2; this.banner = { txt: 'Halte den Gipfel!', t: 1.5 };
  }
  update(dt) {
    if (this.banner) this.banner.t -= dt;
    if (this.done) return;
    const sp = G.map.spawns, z = this.zone;
    for (const f of G.fighters) if (!f.alive && f.deadT > 2) reviveF(f, pick([sp[2], sp[3], [250, 420], [1350, 420]]));
    const inZ = new Set(G.fighters.filter(f => f.alive && f.x > z.x && f.x < z.x + z.w && f.y > z.y && f.y < z.y + z.h).map(f => f.team));
    this.owner = inZ.size === 1 ? [...inZ][0] : null;
    if (this.owner != null && this.countdown <= 0) { this.pts[this.owner] = (this.pts[this.owner] || 0) + dt; if (this.pts[this.owner] >= this.target) this.finish(this.owner); }
  }
  finish(t) {
    this.done = true; G.paused = true; const won = this.cfg.slots.some(s => s.type === 'human' && s.team === t);
    const rw = this.cfg.slots.some(s => s.type === 'human') ? miniReward(won) : null;
    const f = G.fighters.find(f => f.team === t);
    showResults({ title: (f ? f.name : 'Team ' + TEAM_NAMES[t]) + ' beherrscht den Gipfel!', rw, again: () => startGame(new KingMode(this.cfg)), againLabel: 'Revanche' });
  }
  aiGoal(f) { if (nearestEnemy(f, 160)) return null; const z = this.zone; return { x: z.x + z.w / 2 + ((f.id * 37) % 120 - 60), y: z.y + 100, exact: true }; }
  drawWorld(c) { const z = this.zone; c.fillStyle = (this.owner != null ? TEAM_COLORS[this.owner] : '#ffffff') + '33'; c.fillRect(z.x, z.y, z.w, z.h); c.strokeStyle = this.owner != null ? TEAM_COLORS[this.owner] : '#fff'; c.setLineDash([10, 8]); c.lineWidth = 3; c.strokeRect(z.x, z.y, z.w, z.h); c.setLineDash([]); }
  hudText() { const teams = [...new Set(G.fighters.map(f => f.team))]; return 'Gipfelsturm · ' + teams.map(t => TEAM_NAMES[t] + ': ' + Math.floor(this.pts[t] || 0)).join(' · ') + ' (Ziel ' + this.target + ')'; }
}
const SUMO_MAP = MAP('Sumo-Ring', 'sunset', [B(520, 600, 560, 60)], [], [[600, 600], [1000, 600], [720, 600], [880, 600]]);
const MINIGAMES = [
  { id: 'soccer', name: 'Fußball', ico: 'ball', desc: 'Schieß den Ball ins gegnerische Tor. Erster bis 5 gewinnt. Optional mit Stachelball.', make: cfg => new SoccerMode(cfg), teams: true },
  { id: 'metro', name: 'Metro Surfer', ico: 'arrowpad', desc: 'Vier-Bahnen-Rennen mit Beschleunigungs- und Bremspads. Spring über Hürden!', make: cfg => new MetroMode(cfg) },
  { id: 'tetrisk', name: 'Tetrisk', ico: 'layers', desc: 'Kämpfe unter herabfallenden Relikt-Blöcken. Wer zerquetscht wird, verliert Leben.', make: cfg => new TetriskMode(cfg) },
  { id: 'lava', name: 'Lavaflut', ico: 'lava', desc: 'Die Lava steigt unaufhaltsam. Klettere und stoß die anderen hinunter.', make: cfg => new LavaRiseMode(cfg) },
  { id: 'king', name: 'Gipfelsturm', ico: 'flag', desc: 'Halte die Gipfelzone allein besetzt. Wer zuerst 25 Sekunden hat, gewinnt.', make: cfg => new KingMode(cfg) },
  { id: 'sumo', name: 'Sumo-Ring', ico: 'hand', desc: 'Boxhandschuhe, keine Lebensleiste – nur Ring-Out zählt.', make: cfg => new BattleMode(Object.assign({}, cfg, { map: SUMO_MAP, rules: makeRules({ gravity: true, instantKO: true, shield: Save.data.settings.shield }, 'nohp'), rounds: 3, title: 'Sumo', slots: cfg.slots.map((s, i) => Object.assign(s, { weapon: 'boxing', team: i })) })) }
];

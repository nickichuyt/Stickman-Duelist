'use strict';
/* ===== Map-Editor ===== */
const EDIT_TOOLS = [
  ['solid', '⬛ Block'], ['ice', '🧊 Eis'], ['lava', '🔥 Lava-Block'], ['jump', '🟩 Sprungblock'], ['move', '↔️ Beweglich'], ['crate', '📦 Kiste'],
  ['spike', '🔺 Stacheln'], ['laser', '🔴 Laser'], ['portal', '🌀 Portal'], ['arrow', '➡️ Pfeil'], ['brake', '🛑 Bremse'], ['dot', '🔴 Startpunkt'],
  ['water', '🌊 Wasser'], ['lavaL', '🌋 Lavasee'], ['erase', '🧽 Radierer']
];
const Editor = {
  active: false, map: null, tool: 'solid', drag: null, portalId: 1, portalCount: 0, arrowAng: 0, moveAxis: 'h', mouse: { x: 0, y: 0 },
  open(m) {
    this.active = true; G.running = false; hideMenus();
    this.map = m ? JSON.parse(JSON.stringify(m)) : { name: 'Meine Karte', theme: 'sky', w: 1600, h: 900, blocks: [B(300, 650, 1000, 50)], liquids: [], spawns: [] };
    this.sync(); this.bar(); this.bind();
  },
  sync() {
    const m = this.map;
    const dots = m.spawns.map(s => ({ t: 'dot', x: s[0], y: s[1], w: 0, h: 0 }));
    G.map = m; G.rules = G.rules || {}; G.blocks = m.blocks.map(b => Object.assign({}, b, { bx: b.x, by: b.y, dx: 0, dy: 0 })).concat(dots);
    G.liquids = m.liquids.map(l => Object.assign({}, l)); G.theme = THEMES[m.theme] || THEMES.sky;
    G.fighters = []; G.projs = []; G.summons = []; G.parts = []; G.texts = []; G.beams = []; G.ball = null; G.base = null; G.octo = null; G.mode = null;
  },
  bar() {
    $('#editorbar') && $('#editorbar').remove(); $('#editorhelp') && $('#editorhelp').remove();
    const bar = el('div', { id: 'editorbar' },
      EDIT_TOOLS.map(([id, n]) => el('button', { class: 'btn sec' + (this.tool === id ? ' sel' : ''), onclick: () => { this.tool = id; this.bar(); } }, n)),
      el('span', {}, ' Thema: '), el('select', { onchange: e => { this.map.theme = e.target.value; this.sync(); } }, Object.entries(THEMES).map(([k, t]) => el('option', { value: k, selected: this.map.theme === k ? 'selected' : null }, t.name))),
      el('label', { class: 'tog' }, el('input', { type: 'checkbox', checked: (this.map.features || []).includes('octopus'), onchange: e => { this.map.features = e.target.checked ? ['octopus'] : []; } }), 'Krake'),
      el('input', { type: 'text', value: this.map.name, style: 'width:130px', oninput: e => this.map.name = e.target.value }),
      el('button', { class: 'btn green', onclick: () => this.save() }, '💾 Speichern'),
      el('select', { onchange: e => { const m = Save.data.maps[+e.target.value]; if (m) { this.map = JSON.parse(JSON.stringify(m)); this.sync(); this.bar(); } } },
        el('option', { value: '' }, '📂 Laden…'), Save.data.maps.map((m, i) => el('option', { value: i }, m.name))),
      el('button', { class: 'btn', onclick: () => this.test() }, '▶ Testen'),
      el('button', { class: 'btn sec', onclick: () => { this.map.blocks = []; this.map.liquids = []; this.map.spawns = []; this.sync(); } }, '🗑 Leeren'),
      el('button', { class: 'btn red', onclick: () => this.close() }, '✖ Zurück'));
    document.body.append(bar);
    document.body.append(el('div', { id: 'editorhelp' }, 'Ziehen = Rechteck zeichnen · Klick = Startpunkt/Portal/Pfeil setzen · Rechtsklick = löschen · R = Pfeil drehen (' + Math.round(this.arrowAng * 180 / Math.PI) + '°) · M = Bewegungsachse (' + (this.moveAxis === 'h' ? 'horizontal' : 'vertikal') + ') · Mind. 2 Startpunkte'));
  },
  bind() {
    if (this.bound) return; this.bound = true;
    const cv = R.cv;
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * R.dpr - R.ox) / R.sc, y: ((e.clientY - r.top) * R.dpr - R.oy) / R.sc }; };
    const snap = v => Math.round(v / 20) * 20;
    cv.addEventListener('contextmenu', e => { if (this.active) e.preventDefault(); });
    cv.addEventListener('mousedown', e => {
      if (!this.active) return; const p = pos(e);
      if (e.button === 2 || this.tool === 'erase') return this.erase(p);
      if (['dot', 'portal', 'arrow'].includes(this.tool)) return this.place(snap(p.x), snap(p.y));
      this.drag = { x0: snap(p.x), y0: snap(p.y), x1: snap(p.x), y1: snap(p.y) };
    });
    cv.addEventListener('mousemove', e => { if (!this.active) return; const p = pos(e); this.mouse = p; if (this.drag) { this.drag.x1 = snap(p.x); this.drag.y1 = snap(p.y); } });
    addEventListener('mouseup', () => {
      if (!this.active || !this.drag) return; const d = this.drag; this.drag = null;
      let x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0);
      if (this.tool === 'laser') { if (w < h) w = 10; else h = 10; }
      if (w < 10 || h < 10) return;
      const m = this.map;
      if (this.tool === 'water' || this.tool === 'lavaL') m.liquids.push(LQ(x, y, w, h, this.tool === 'water' ? 'water' : 'lava'));
      else if (this.tool === 'move') m.blocks.push(B(x, y, w, h, 'move', this.moveAxis === 'h' ? { mx: 160, per: 5 } : { my: 120, per: 5 }));
      else if (this.tool === 'laser') m.blocks.push(B(x, y, w, h, 'laser', { per: 3.5, off: Math.random() * 3 }));
      else m.blocks.push(B(x, y, w, h, this.tool));
      this.sync();
    });
    addEventListener('keydown', e => {
      if (!this.active) return;
      if (e.code === 'KeyR') { this.arrowAng = (this.arrowAng + Math.PI / 4) % TAU; this.bar(); }
      if (e.code === 'KeyM') { this.moveAxis = this.moveAxis === 'h' ? 'v' : 'h'; this.bar(); }
    });
  },
  place(x, y) {
    const m = this.map;
    if (this.tool === 'dot') m.spawns.push([x, y]);
    else if (this.tool === 'portal') { m.blocks.push(B(x - 20, y - 70, 40, 70, 'portal', { id: this.portalId })); if (++this.portalCount % 2 === 0) this.portalId++; }
    else if (this.tool === 'arrow') m.blocks.push(B(x - 60, y - 10, 120, 10, 'arrow', { ang: this.arrowAng }));
    this.sync();
  },
  erase(p) {
    const m = this.map, inside = o => p.x >= o.x && p.x <= o.x + o.w && p.y >= o.y && p.y <= o.y + o.h;
    const si = m.spawns.findIndex(s => Math.hypot(s[0] - p.x, s[1] - p.y) < 20);
    if (si >= 0) m.spawns.splice(si, 1);
    else { let i = m.blocks.length - 1; for (; i >= 0; i--) if (inside(m.blocks[i])) break; if (i >= 0) m.blocks.splice(i, 1); else { const j = m.liquids.findIndex(inside); if (j >= 0) m.liquids.splice(j, 1); } }
    this.sync();
  },
  fixSpawns() {
    const m = this.map; if (m.spawns.length >= 2) return true;
    const sol = m.blocks.filter(b => SOLID[b.t] && b.t !== 'spike' && b.t !== 'lava' && b.w >= 60);
    if (!sol.length) { toast('⚠️ Die Karte braucht mindestens eine Plattform!'); return false; }
    while (m.spawns.length < 4) { const b = sol[m.spawns.length % sol.length]; m.spawns.push([b.x + b.w * (.25 + .5 * ((m.spawns.length / sol.length | 0) % 2)), b.y]); }
    toast('Startpunkte wurden automatisch gesetzt.'); this.sync(); return true;
  },
  save() {
    if (!this.fixSpawns()) return;
    const maps = Save.data.maps, i = maps.findIndex(m => m.name === this.map.name);
    const copy = JSON.parse(JSON.stringify(this.map)); copy.custom = true;
    if (i >= 0) maps[i] = copy; else maps.push(copy);
    Save.save(); toast('💾 Karte „' + this.map.name + '“ gespeichert'); this.bar();
  },
  test() {
    if (!this.fixSpawns()) return;
    const m = JSON.parse(JSON.stringify(this.map)); this.close(true);
    startGame(new BattleMode({ slots: [{ type: 'human', scheme: isTouch ? 'touch' : 'solo', team: 0, weapon: 'random', profile: 0 }, { type: 'cpu', team: 1, weapon: 'random' }], map: m, rules: defRules('normal'), rounds: 1, physics: Save.data.settings.physics, fromEditor: m }));
  },
  close(silent) {
    this.active = false; $('#editorbar') && $('#editorbar').remove(); $('#editorhelp') && $('#editorhelp').remove();
    if (!silent) showMain();
  },
  render() {
    render();
    const c = R.ctx; c.setTransform(R.sc, 0, 0, R.sc, R.ox, R.oy);
    c.strokeStyle = '#ffffff14'; c.lineWidth = 1;
    for (let x = 0; x <= 1600; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 900); c.stroke(); }
    for (let y = 0; y <= 900; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(1600, y); c.stroke(); }
    c.strokeStyle = '#fff6'; c.lineWidth = 3; c.strokeRect(0, 0, 1600, 900);
    for (const s of this.map.spawns) { c.fillStyle = '#f22'; c.beginPath(); c.arc(s[0], s[1] - 10, 10, 0, TAU); c.fill(); }
    for (const b of this.map.blocks) if (b.t === 'move') { c.strokeStyle = '#ffd34b88'; c.setLineDash([6, 6]); c.strokeRect(b.x - (b.mx || 0), b.y - (b.my || 0), b.w + 2 * (b.mx || 0), b.h + 2 * (b.my || 0)); c.setLineDash([]); }
    if (this.drag) { const d = this.drag; c.fillStyle = '#ffd34b44'; c.strokeStyle = '#ffd34b'; c.fillRect(Math.min(d.x0, d.x1), Math.min(d.y0, d.y1), Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)); c.strokeRect(Math.min(d.x0, d.x1), Math.min(d.y0, d.y1), Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)); }
    c.fillStyle = '#ffd34b'; c.beginPath(); c.arc(Math.round(this.mouse.x / 20) * 20, Math.round(this.mouse.y / 20) * 20, 4, 0, TAU); c.fill();
  }
};

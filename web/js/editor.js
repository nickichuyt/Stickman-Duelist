'use strict';
/* ===== Map-Editor: Raster, Werkzeuge links, Bauteile oben rechts, Zeichnen/Auswählen/Bewegen/Zoom unten ===== */
const EDIT_TOOLS = [
  ['solid', 'block', 'Block'], ['ice', 'ice', 'Eis'], ['lava', 'lava', 'Lava-Block'], ['jump', 'spring', 'Sprungblock'],
  ['move', 'movblock', 'Beweglich'], ['crate', 'crate', 'Kiste'], ['spike', 'spike', 'Stacheln'], ['laser', 'laser', 'Laser'],
  ['portal', 'portal', 'Portal'], ['arrow', 'arrowpad', 'Pfeil'], ['brake', 'brake', 'Bremse'], ['dot', 'spawn', 'Startpunkt'],
  ['water', 'water', 'Wasser'], ['lavaL', 'wave', 'Lavasee'], ['erase', 'eraser', 'Radierer']
];
const Editor = {
  active: false, map: null, tool: 'solid', mode: 'draw', drag: null, sel: null, portalId: 1, portalCount: 0, arrowAng: 0, moveAxis: 'h',
  mouse: { x: 0, y: 0 }, cam: { x: 800, y: 450, z: 1 }, cur: -1, dirty: false,
  newMap() {
    return { name: 'Meine Karte', theme: 'sky', w: 1600, h: 900, blocks: [B(300, 620, 1000, 50), B(160, 440, 220, 24), B(1220, 440, 220, 24)], liquids: [LQ(0, 780, 1600, 120, 'lava')], spawns: [[500, 620], [1100, 620]] };
  },
  open(m, cur) {
    this.active = true; G.running = false; hideMenus();
    this.map = m ? JSON.parse(JSON.stringify(m)) : this.newMap();
    this.cur = cur != null ? cur : (m ? Save.data.maps.findIndex(x => x.name === m.name) : -1);
    this.cam = { x: 800, y: 450, z: 1 }; this.sel = null; this.mode = 'draw'; this.dirty = false;
    this.sync(); this.ui(); this.bind();
  },
  sync() {
    const m = this.map;
    G.map = m; G.rules = G.rules || {}; G.blocks = m.blocks.map(b => Object.assign({}, b, { bx: b.x, by: b.y, dx: 0, dy: 0 }));
    G.liquids = m.liquids.map(l => Object.assign({}, l)); G.theme = THEMES[m.theme] || THEMES.sky;
    G.fighters = []; G.projs = []; G.summons = []; G.parts = []; G.texts = []; G.beams = []; G.ball = null; G.base = null; G.octo = null; G.mode = null;
  },
  btn(ic, label, fn, cls = '') { return el('button', { class: 'edbtn ' + cls, title: label, onclick: e => { Sfx.play('click'); fn(e); } }, icon(ic, 30), el('span', {}, label)); },
  ui() {
    $('#edui') && $('#edui').remove();
    const maps = Save.data.maps, m = this.map;
    const left = el('div', { class: 'ed-left' },
      this.btn('back', 'Beenden', () => this.close()),
      this.btn('folder', 'Karte laden', () => this.loadDialog()),
      this.btn('newdoc', 'Neue Karte', () => this.confirmLeave(() => this.open(null, -1))),
      this.btn('save', 'Speichern', () => this.save(), 'green'),
      this.btn('copy', 'Kopieren', () => this.copy()),
      this.btn('play', 'Spielen', () => this.test(), 'gold'),
      this.btn('trash', 'Karte löschen', () => this.del(), 'red'));
    const top = el('div', { class: 'ed-top' },
      el('button', { class: 'arrowbtn', onclick: () => this.step(-1), html: ICON('left', 26) }),
      el('div', { class: 'ed-name', onclick: () => this.rename() }, el('b', {}, m.name), el('small', {}, this.cur >= 0 ? `Karte ${this.cur + 1} / ${maps.length}` : `Neu · ${maps.length} gespeichert`), icon('pencil', 18)),
      el('button', { class: 'arrowbtn', onclick: () => this.step(1), html: ICON('right', 26) }));
    const tools = el('div', { class: 'ed-tools' },
      EDIT_TOOLS.map(([id, ic, n]) => el('button', { class: 'toolbtn' + (this.tool === id && this.mode === 'draw' ? ' sel' : ''), title: n, onclick: () => { this.tool = id; this.mode = 'draw'; this.sel = null; this.ui(); } }, icon(ic, 28))),
      el('button', { class: 'toolbtn', title: 'Thema', onclick: () => this.themeDialog() }, icon('theme', 28)),
      el('button', { class: 'toolbtn' + ((m.features || []).includes('octopus') ? ' sel' : ''), title: 'Riesenkrake im Wasser', onclick: () => { m.features = (m.features || []).includes('octopus') ? [] : ['octopus']; this.dirty = true; this.ui(); } }, icon('octopus', 28)));
    const toolName = (EDIT_TOOLS.find(t => t[0] === this.tool) || [, , ''])[2];
    const extra = [];
    if (this.mode === 'draw' && this.tool === 'arrow') extra.push(this.btn('reroll', 'Drehen ' + Math.round(this.arrowAng * 180 / Math.PI) + '°', () => { this.arrowAng = (this.arrowAng + Math.PI / 4) % TAU; this.ui(); }));
    if (this.mode === 'draw' && this.tool === 'move') extra.push(this.btn('movblock', this.moveAxis === 'h' ? 'Waagerecht' : 'Senkrecht', () => { this.moveAxis = this.moveAxis === 'h' ? 'v' : 'h'; this.ui(); }));
    if (this.mode === 'select' && this.sel) extra.push(this.btn('trash', 'Auswahl löschen', () => this.deleteSel(), 'red'));
    const bottom = el('div', { class: 'ed-bottom' },
      this.btn('pencil', 'Zeichnen', () => { this.mode = 'draw'; this.ui(); }, this.mode === 'draw' ? 'on' : ''),
      this.btn('select', 'Auswählen', () => { this.mode = 'select'; this.ui(); }, this.mode === 'select' ? 'on' : ''),
      this.btn('move', 'Bewegen', () => { this.mode = 'pan'; this.ui(); }, this.mode === 'pan' ? 'on' : ''),
      this.btn('zoomin', 'Zoom +', () => this.zoom(1.25)),
      this.btn('zoomout', 'Zoom −', () => this.zoom(.8)),
      extra);
    const help = el('div', { class: 'ed-help' }, this.mode === 'draw' ? (['dot', 'portal', 'arrow', 'erase'].includes(this.tool) ? `${toolName}: tippen zum Setzen` : `${toolName}: Rechteck aufziehen`) : this.mode === 'select' ? 'Teil antippen und ziehen · Entf löscht' : 'Ziehen verschiebt die Ansicht · Mausrad zoomt');
    document.body.append(el('div', { id: 'edui' }, left, top, tools, bottom, help));
  },
  step(d) {
    const maps = Save.data.maps; if (!maps.length) return toast('Noch keine gespeicherten Karten', 'info');
    this.confirmLeave(() => { const i = ((this.cur < 0 ? (d > 0 ? -1 : 0) : this.cur) + d + maps.length) % maps.length; this.open(maps[i], i); });
  },
  confirmLeave(fn) {
    if (!this.dirty) return fn();
    showModal({ title: 'Ungespeicherte Änderungen', icon: 'warn', body: [el('p', {}, 'Die aktuelle Karte wurde geändert. Trotzdem fortfahren?')], buttons: [{ label: 'Verwerfen', cls: 'red', fn }, { label: 'Abbrechen', cls: 'sec' }] });
  },
  rename() {
    let v = this.map.name;
    showModal({ title: 'Kartenname', icon: 'pencil', body: [el('input', { type: 'text', class: 'bigin', value: v, maxlength: 24, oninput: e => v = e.target.value })], buttons: [{ label: 'OK', cls: 'gold', fn: () => { this.map.name = v.trim() || 'Meine Karte'; this.dirty = true; this.ui(); } }] });
  },
  loadDialog() {
    const maps = Save.data.maps;
    if (!maps.length) return toast('Noch keine gespeicherten Karten', 'info');
    showModal({ title: 'Karte laden', icon: 'folder', wide: true, body: [el('div', { class: 'maps' }, maps.map((m, i) => el('div', { class: 'mapc', onclick: () => { closeModal(); this.confirmLeave(() => this.open(m, i)); } }, mapThumb(m), m.name)))], buttons: [{ label: 'Schließen', cls: 'sec' }] });
  },
  themeDialog() {
    showModal({ title: 'Thema der Karte', icon: 'theme', wide: true, body: [el('div', { class: 'swatches' }, Object.entries(THEMES).map(([k, t]) => el('div', { class: 'swatch' + (this.map.theme === k ? ' sel' : ''), style: `background:linear-gradient(${t.sky[0]},${t.sky[1]})`, onclick: () => { this.map.theme = k; this.dirty = true; closeModal(); this.sync(); this.ui(); } }, el('span', {}, t.name))))], buttons: [{ label: 'Schließen', cls: 'sec' }] });
  },
  toWorld(e) { const r = R.cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * R.dpr - R.ox) / R.sc, y: ((e.clientY - r.top) * R.dpr - R.oy) / R.sc }; },
  zoom(f, at) {
    const c = this.cam, nz = clamp(c.z * f, .5, 3);
    if (at) { c.x = at.x + (c.x - at.x) * c.z / nz; c.y = at.y + (c.y - at.y) * c.z / nz; }
    c.z = nz;
  },
  hit(p) {
    const m = this.map, inside = o => p.x >= o.x && p.x <= o.x + o.w && p.y >= o.y && p.y <= o.y + o.h;
    const si = m.spawns.findIndex(s => Math.hypot(s[0] - p.x, s[1] - 10 - p.y) < 22); if (si >= 0) return { kind: 'spawn', i: si };
    for (let i = m.blocks.length - 1; i >= 0; i--) if (inside(m.blocks[i])) return { kind: 'block', i };
    const j = m.liquids.findIndex(inside); if (j >= 0) return { kind: 'liquid', i: j };
    return null;
  },
  objOf(h) { const m = this.map; return h.kind === 'spawn' ? m.spawns[h.i] : h.kind === 'block' ? m.blocks[h.i] : m.liquids[h.i]; },
  deleteSel() {
    if (!this.sel) return; const m = this.map, h = this.sel;
    (h.kind === 'spawn' ? m.spawns : h.kind === 'block' ? m.blocks : m.liquids).splice(h.i, 1);
    this.sel = null; this.dirty = true; this.sync(); this.ui();
  },
  bind() {
    if (this.bound) return; this.bound = true;
    const cv = R.cv, snap = v => Math.round(v / 20) * 20;
    cv.addEventListener('contextmenu', e => { if (this.active) e.preventDefault(); });
    cv.addEventListener('pointerdown', e => {
      if (!this.active) return; cv.setPointerCapture(e.pointerId); const p = this.toWorld(e);
      if (this.mode === 'pan' || e.button === 1) { this.drag = { pan: true, sx: e.clientX, sy: e.clientY, cx: this.cam.x, cy: this.cam.y }; return; }
      if (this.mode === 'select') {
        const h = this.hit(p); this.sel = h; this.ui();
        if (h) { const o = this.objOf(h); this.drag = { sel: true, ox: h.kind === 'spawn' ? o[0] : o.x, oy: h.kind === 'spawn' ? o[1] : o.y, sx: p.x, sy: p.y }; }
        return;
      }
      if (e.button === 2 || this.tool === 'erase') { const h = this.hit(p); if (h) { this.sel = h; this.deleteSel(); } return; }
      if (['dot', 'portal', 'arrow'].includes(this.tool)) return this.place(snap(p.x), snap(p.y));
      this.drag = { x0: snap(p.x), y0: snap(p.y), x1: snap(p.x), y1: snap(p.y) };
    });
    cv.addEventListener('pointermove', e => {
      if (!this.active) return; const p = this.toWorld(e); this.mouse = p; const d = this.drag; if (!d) return;
      if (d.pan) { this.cam.x = d.cx - (e.clientX - d.sx) * R.dpr / R.sc; this.cam.y = d.cy - (e.clientY - d.sy) * R.dpr / R.sc; return; }
      if (d.sel && this.sel) {
        const o = this.objOf(this.sel), nx = snap(d.ox + p.x - d.sx), ny = snap(d.oy + p.y - d.sy);
        if (this.sel.kind === 'spawn') { o[0] = nx; o[1] = ny; } else { o.x = nx; o.y = ny; }
        this.dirty = true; this.sync(); return;
      }
      d.x1 = snap(p.x); d.y1 = snap(p.y);
    });
    const up = () => {
      if (!this.active || !this.drag) return; const d = this.drag; this.drag = null;
      if (d.pan || d.sel) return;
      let x = Math.min(d.x0, d.x1), y = Math.min(d.y0, d.y1), w = Math.abs(d.x1 - d.x0), h = Math.abs(d.y1 - d.y0);
      if (this.tool === 'laser') { if (w < h) w = 10; else h = 10; }
      if (w < 10 || h < 10) return;
      const m = this.map;
      if (this.tool === 'water' || this.tool === 'lavaL') m.liquids.push(LQ(x, y, w, h, this.tool === 'water' ? 'water' : 'lava'));
      else if (this.tool === 'move') m.blocks.push(B(x, y, w, h, 'move', this.moveAxis === 'h' ? { mx: 160, per: 5 } : { my: 120, per: 5 }));
      else if (this.tool === 'laser') m.blocks.push(B(x, y, w, h, 'laser', { per: 3.5, off: Math.random() * 3 }));
      else m.blocks.push(B(x, y, w, h, this.tool));
      this.dirty = true; this.sync();
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (!this.active) return; e.preventDefault(); this.zoom(e.deltaY < 0 ? 1.12 : .89, this.toWorld(e)); }, { passive: false });
    addEventListener('keydown', e => {
      if (!this.active || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.code === 'Delete' || e.code === 'Backspace') this.deleteSel();
      if (e.code === 'KeyR') { this.arrowAng = (this.arrowAng + Math.PI / 4) % TAU; this.ui(); }
      if (e.code === 'KeyM') { this.moveAxis = this.moveAxis === 'h' ? 'v' : 'h'; this.ui(); }
    });
  },
  place(x, y) {
    const m = this.map;
    if (this.tool === 'dot') m.spawns.push([x, y]);
    else if (this.tool === 'portal') { m.blocks.push(B(x - 20, y - 70, 40, 70, 'portal', { id: this.portalId })); if (++this.portalCount % 2 === 0) this.portalId++; }
    else if (this.tool === 'arrow') m.blocks.push(B(x - 60, y - 10, 120, 10, 'arrow', { ang: this.arrowAng }));
    this.dirty = true; this.sync();
  },
  fixSpawns() {
    const m = this.map; if (m.spawns.length >= 2) return true;
    const sol = m.blocks.filter(b => SOLID[b.t] && b.t !== 'spike' && b.t !== 'lava' && b.w >= 60);
    if (!sol.length) { toast('Die Karte braucht mindestens eine Plattform!', 'warn'); return false; }
    while (m.spawns.length < 4) { const b = sol[m.spawns.length % sol.length]; m.spawns.push([b.x + b.w * (.25 + .5 * ((m.spawns.length / sol.length | 0) % 2)), b.y]); }
    toast('Startpunkte wurden automatisch gesetzt', 'spawn'); this.sync(); return true;
  },
  save() {
    if (!this.fixSpawns()) return;
    const maps = Save.data.maps, copy = JSON.parse(JSON.stringify(this.map)); copy.custom = true;
    let i = this.cur >= 0 && maps[this.cur] ? this.cur : maps.findIndex(m => m.name === this.map.name);
    if (i >= 0) maps[i] = copy; else { maps.push(copy); i = maps.length - 1; }
    this.cur = i; this.dirty = false; Save.save(); toast('Karte „' + this.map.name + '“ gespeichert', 'save'); this.ui();
  },
  copy() {
    const c = JSON.parse(JSON.stringify(this.map)); c.name = ('Kopie von ' + c.name).slice(0, 24); c.custom = true;
    Save.data.maps.push(c); Save.save(); this.open(c, Save.data.maps.length - 1); toast('Kopie gespeichert', 'copy');
  },
  del() {
    if (this.cur < 0) return toast('Diese Karte ist noch nicht gespeichert', 'info');
    showModal({ title: 'Karte löschen?', icon: 'trash', body: [el('p', {}, '„' + this.map.name + '“ wird dauerhaft gelöscht.')], buttons: [{ label: 'Löschen', cls: 'red', fn: () => { Save.data.maps.splice(this.cur, 1); Save.save(); this.open(null, -1); } }, { label: 'Abbrechen', cls: 'sec' }] });
  },
  test() {
    if (!this.fixSpawns()) return;
    const m = JSON.parse(JSON.stringify(this.map)); this.close(true);
    startGame(new BattleMode({ slots: [{ type: 'human', scheme: isTouch ? 'touch' : 'solo', team: 0, profile: 0 }, { type: 'cpu', team: 1, weapon: 'random', ai: 2 }], map: m, rules: defRules('normal'), rounds: 1, physics: Save.data.settings.physics, fromEditor: m }));
  },
  close(silent) {
    if (!silent && this.dirty) return this.confirmLeave(() => { this.dirty = false; this.close(); });
    this.active = false; $('#edui') && $('#edui').remove();
    if (!silent) showMain();
  },
  render() {
    R.keepOpen = true; const c = render(); R.keepOpen = false;
    c.setTransform(R.sc, 0, 0, R.sc, R.ox, R.oy);
    c.strokeStyle = '#ffffff55'; c.lineWidth = 1 / this.cam.z;
    for (let x = -400; x <= 2000; x += 20) { c.globalAlpha = x % 100 === 0 ? .9 : .35; c.beginPath(); c.moveTo(x, -400); c.lineTo(x, 1300); c.stroke(); }
    for (let y = -400; y <= 1300; y += 20) { c.globalAlpha = y % 100 === 0 ? .9 : .35; c.beginPath(); c.moveTo(-400, y); c.lineTo(2000, y); c.stroke(); }
    c.globalAlpha = 1; c.strokeStyle = '#14122a'; c.lineWidth = 3; c.setLineDash([12, 8]); c.strokeRect(0, 0, 1600, 900); c.setLineDash([]);
    for (const s of this.map.spawns) { c.fillStyle = '#ff2b2b'; c.strokeStyle = '#14122a'; c.lineWidth = 3; c.beginPath(); c.arc(s[0], s[1] - 12, 11, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(s[0], s[1] - 1); c.lineTo(s[0], s[1] - 3); c.stroke(); }
    for (const b of this.map.blocks) if (b.t === 'move') { c.strokeStyle = '#c98a0b'; c.setLineDash([6, 6]); c.strokeRect(b.x - (b.mx || 0), b.y - (b.my || 0), b.w + 2 * (b.mx || 0), b.h + 2 * (b.my || 0)); c.setLineDash([]); }
    if (this.sel) {
      const o = this.objOf(this.sel); c.strokeStyle = '#ff2bd6'; c.lineWidth = 4; c.setLineDash([10, 6]);
      if (this.sel.kind === 'spawn') { c.beginPath(); c.arc(o[0], o[1] - 12, 20, 0, TAU); c.stroke(); } else c.strokeRect(o.x - 4, o.y - 4, o.w + 8, o.h + 8);
      c.setLineDash([]);
    }
    if (this.drag && this.drag.x0 != null) { const d = this.drag; c.fillStyle = '#ffd34b55'; c.strokeStyle = '#c98a0b'; c.lineWidth = 3; c.fillRect(Math.min(d.x0, d.x1), Math.min(d.y0, d.y1), Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)); c.strokeRect(Math.min(d.x0, d.x1), Math.min(d.y0, d.y1), Math.abs(d.x1 - d.x0), Math.abs(d.y1 - d.y0)); }
    if (this.mode === 'draw') { c.fillStyle = '#14122a'; c.beginPath(); c.arc(Math.round(this.mouse.x / 20) * 20, Math.round(this.mouse.y / 20) * 20, 4, 0, TAU); c.fill(); }
    NativeRender.end();
  }
};

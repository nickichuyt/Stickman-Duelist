'use strict';
/* ===== LAN / SuperLAN – der Host simuliert, Mitspieler senden nur Eingaben.
   Jedes beitretende Gerät bringt 1–2 Spieler mit. LAN: max. 4 Spieler, SuperLAN: max. 16. */
const Net = {
  ws: null, role: null, code: null, myId: null, clients: {}, inputs: {}, sklSeen: {}, onUpdate: null, ctrls: [], frame: 0,
  snap: null, lastSnap: null, lastSend: 0, lastIn: '', max: 4, hostLocal: 1, lobby: null, kc: [0, 0],
  isApp: !!window.__TAURI__, server: null, ip: null,
  available() { return this.isApp || location.protocol.startsWith('http'); },
  connect(cb) {
    const url = (!this.isApp && location.protocol === 'https:' ? 'wss://' : 'ws://') + (this.server || location.host) + '/ws';
    try { this.ws = new WebSocket(url); } catch (e) { toast('Verbindung fehlgeschlagen', 'wifi'); this.role = null; return; }
    this.ws.onopen = cb;
    this.ws.onmessage = e => { try { this.onMsg(JSON.parse(e.data)); } catch (er) { console.error(er); } };
    this.ws.onclose = () => {
      if (this.role) {
        toast('LAN-Verbindung getrennt', 'wifi'); const wasClient = this.role === 'client'; this.role = null;
        if (wasClient && G.client) { G.running = false; G.client = false; touchSplit = false; showMain(); }
      }
      if (this.onUpdate) this.onUpdate();
    };
    this.ws.onerror = () => toast('LAN-Server nicht erreichbar', 'warn');
  },
  send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  broadcast(o) { if (this.role === 'host') this.send(o); },
  playerCount() { return this.hostLocal + Object.values(this.clients).reduce((a, c) => a + c.players.length, 0); },
  /** Raum öffnen. max = 4 (LAN) oder 16 (SuperLAN), local = Spieler am Host-Gerät */
  async host(cb, max = 4, local = 1) {
    this.leave(); this.role = 'host'; this.clients = {}; this.inputs = {}; this.code = null; this.onUpdate = cb; this.max = max; this.hostLocal = local;
    if (this.isApp) {
      try { this.ip = await window.__TAURI__.core.invoke('lan_start'); }
      catch (e) { toast(String(e), 'warn'); this.role = null; if (cb) cb(); return; }
      this.server = '127.0.0.1:8765';
    } else { this.server = location.host; this.ip = location.hostname; }
    this.connect(() => this.send({ t: 'host' }));
  },
  /** Beitreten mit 1–2 lokalen Spielern: players = [{scheme, profile}] */
  join(code, cb, ip, players) {
    this.leave(); this.role = 'client'; this.onUpdate = cb; this.myId = null; this.lobby = null;
    ip = (ip || '').trim(); this.server = ip ? (ip.includes(':') ? ip : ip + ':8765') : location.host;
    players = (players && players.length ? players : [{ scheme: 'auto', profile: 0 }]).slice(0, 2);
    if (players.length === 2 && players.every(p => SCHEMES[p.scheme].type === 'touch')) { players[0].scheme = 'touchL'; players[1].scheme = 'touchR'; }
    touchSplit = players.some(p => p.scheme === 'touchL' || p.scheme === 'touchR');
    this.ctrls = players.map(p => new Controller(p.scheme)); this.kc = [0, 0];
    const looks = players.map(p => { const pr = Save.data.profiles[p.profile || 0]; return { name: pr.name, color: pr.color, color2: pr.color2, hat: pr.hat, lefty: pr.lefty }; });
    this.connect(() => this.send({ t: 'join', code: String(code).trim(), name: looks[0].name, color: looks[0].color, hat: looks[0].hat, players: looks }));
  },
  leave() { const ws = this.ws; this.role = null; this.ws = null; this.code = null; if (ws) try { ws.close(); } catch (e) { } },
  cleanLook(p) {
    p = p || {}; const col = c => /^#[0-9a-fA-F]{3,8}$/.test(c || '') ? c : '#ffffff';
    return { name: String(p.name || 'Gast').slice(0, 16), color: col(p.color), color2: col(p.color2 || p.color), hat: HATS.some(h => h.id === p.hat) ? p.hat : 'none', lefty: !!p.lefty };
  },
  onMsg(m) {
    switch (m.t) {
      case 'room': this.code = m.code; break;
      case 'joined': {
        const ps = (Array.isArray(m.players) && m.players.length ? m.players : [m]).slice(0, 2).map(p => this.cleanLook(p));
        if (this.playerCount() + ps.length > this.max) { this.send({ t: 'err', to: m.id, msg: 'Raum ist voll (max. ' + this.max + ' Spieler)' }); break; }
        this.clients[m.id] = { id: m.id, players: ps };
        toast(ps.map(p => p.name).join(' + ') + ' ist beigetreten', 'user'); this.sendLobby(); break;
      }
      case 'left': if (this.clients[m.id]) toast(this.clients[m.id].players.map(p => p.name).join(' + ') + ' hat verlassen', 'user'); delete this.clients[m.id]; this.sendLobby(); break;
      case 'in': this.inputs[m.id] = Array.isArray(m.d) ? m.d : [m.d]; break;
      case 'joinok': this.myId = m.id; break;
      case 'lobby': this.lobby = m; break;
      case 'err': toast(m.msg, 'warn'); if (this.role === 'client') { this.leave(); touchSplit = false; } else this.role = null; break;
      case 'hostleft': toast('Der Host hat das Spiel beendet', 'wifi'); this.role = null; G.running = false; G.client = false; touchSplit = false; showMain(); break;
      case 'map': this.clientMap(m); break;
      case 's': this.snap = m; break;
      case 'end': this.clientEnd(m); break;
    }
    if (this.onUpdate) this.onUpdate();
  },
  sendLobby() { this.broadcast({ t: 'lobby', max: this.max, names: [Save.data.profiles[0].name + ' (Host)', ...Object.values(this.clients).flatMap(c => c.players.map(p => p.name))] }); },
  /** LAN-Spieler-IDs haben die Form "Geräte-ID.Spielernummer" */
  takeInput(lanId) {
    const [id, k] = String(lanId).split('.').map(Number);
    const d = ((this.inputs[id] || [])[k || 0]) || { x: 0, y: 0, a: 0, k: 0 };
    const skl = (d.k || 0) !== (this.sklSeen[lanId] || 0); this.sklSeen[lanId] = d.k || 0;
    return { x: clamp(+d.x || 0, -1, 1), y: clamp(+d.y || 0, -1, 1), atk: !!d.a, skl, flick: d.f ? {} : null, auto: !!d.u, mouse: d.mx != null ? { x: +d.mx || 0, y: +d.my || 0 } : null };
  },
  lanSlots() { return Object.values(this.clients).flatMap(c => c.players.map((p, k) => ({ type: 'lan', lanId: c.id + '.' + k, lanProfile: p, weapon: 'random' }))); },
  /* --- Host --- */
  sendMap() { this.broadcast({ t: 'map', map: G.map, rules: G.rules, phys: Object.keys(Phys.presets).find(k => Phys.presets[k] === G.P) || 'modern' }); },
  hostFrame() {
    if (!G.running || G.paused) return;
    if (++this.frame % 2) return;
    const r = v => Math.round(v * 10) / 10, M = G.mode;
    this.broadcast({
      t: 's', tm: r(G.time),
      f: G.fighters.map(f => [f.id, f.name, f.color, f.hat, r(f.s), f.alive ? 1 : 0, Math.round(f.hp), f.maxHp, Math.round(f.dmgPct), f.team, f.dir, f.weapons.map(w => w.id), f.wAng.map(r),
      f.shielding ? 1 : 0, (f.st.freeze > 0 ? 1 : 0) | (f.st.stun > 0 ? 2 : 0) | (f.st.untouch > 0 ? 4 : 0), f.pts.flatMap(p => [Math.round(p.x), Math.round(p.y)]), f.bubble, f.shieldHits, f.tag || '', f.kills, f.charging ? r(f.charge) : 0, r(f.deadT), f.isBoss ? 1 : 0, (f.human || f.lanId != null) ? 1 : 0,
      f.color2, f.lefty ? 1 : 0, r(f.hpShowT || 0), f.lanId != null ? String(f.lanId) : '']),
      p: G.projs.map(p => [Math.round(p.x), Math.round(p.y), p.shape, p.color, p.r, r(p.ang || 0)]),
      su: G.summons.map(s => s.type === 'portal' ? ['portal', s.a.x, s.a.y, s.b.x, s.b.y] : [s.type, Math.round(s.x), Math.round(s.y), s.owner.color]),
      cr: G.blocks.map((b, i) => b.dead ? i : -1).filter(i => i >= 0),
      wl: G.blocks.filter(b => b.temp != null).map(b => [Math.round(b.x), Math.round(b.y), b.w, Math.round(b.h)]),
      bm: G.beams.map(b => [Math.round(b.x1), Math.round(b.y1), Math.round(b.x2), Math.round(b.y2), b.c, b.w, b.zig ? 1 : 0]),
      fx: G.fxQueue.splice(0, 80), hud: M && M.hudText ? M.hudText() : '',
      ban: M && M.banner && M.banner.t > 0 ? [M.banner.txt, M.banner.c || '#fff', r(M.banner.t)] : null,
      cd: M ? r(M.countdown || 0) : 0, sh: r(G.shake), oc: G.octo ? [G.octo.state, Math.round(G.octo.x || 0), Math.round(G.octo.h || 0)] : null
    });
    G.fxQueue.length = 0;
  },
  /* --- Mitspieler --- */
  clientMap(m) {
    G.rules = m.rules; G.P = Phys.presets[m.phys] || Phys.presets.modern; loadMap(m.map);
    G.fighters = []; resetWorld(); G.client = true; G.running = true; G.paused = false;
    G.mode = { banner: null, countdown: 0, hudText: () => '' };
    $('#overlay').classList.add('hidden'); hideMenus();
  },
  clientFrame(dt) {
    const now = performance.now();
    const d = this.ctrls.map((c, k) => {
      const inp = c.poll(now / 1000); if (inp.skl) this.kc[k]++;
      return { x: Math.round(inp.x * 100) / 100, y: Math.round(inp.y * 100) / 100, a: inp.atk ? 1 : 0, k: this.kc[k], f: inp.flick ? 1 : 0, u: inp.auto ? 1 : 0, mx: inp.mouse ? inp.mouse.x : undefined, my: inp.mouse ? inp.mouse.y : undefined };
    });
    const js = JSON.stringify(d);
    if (js !== this.lastIn || now - this.lastSend > 200) { this.send({ t: 'in', d }); this.lastIn = js; this.lastSend = now; }
    if (this.snap && this.snap !== this.lastSnap) { this.applySnap(this.snap); this.lastSnap = this.snap; }
    updParts(dt);
  },
  applySnap(s) {
    G.time = s.tm; updateBlocks(0);
    G.blocks = G.blocks.filter(b => b.temp == null);
    s.cr.forEach(i => { if (G.blocks[i]) G.blocks[i].dead = true; });
    for (const w of s.wl) G.blocks.push({ x: w[0], y: w[1], w: w[2], h: w[3], t: 'solid', temp: 1, wall: 1 });
    const mine = this.myId != null ? String(this.myId) + '.' : null;
    G.fighters = s.f.map(a => {
      const pts = []; for (let i = 0; i < 22; i += 2) pts.push({ x: a[15][i], y: a[15][i + 1] });
      const f = {
        id: a[0], name: a[1], color: a[2], hat: a[3], s: a[4], alive: !!a[5], hp: a[6], maxHp: a[7], dmgPct: a[8], team: a[9], dir: a[10],
        weapons: a[11].map(id => WMAP[id]).filter(Boolean), wAng: a[12], shielding: !!a[13], st: { freeze: a[14] & 1, stun: a[14] & 2, untouch: a[14] & 4 },
        pts, bubble: a[16], shieldHits: a[17], tag: a[18], kills: a[19], charging: a[20] > 0, charge: a[20], deadT: a[21], isBoss: !!a[22], human: !!a[23],
        color2: a[24], lefty: !!a[25], hands: a[25] ? [4, 6] : [6, 4], hpShowT: a[26], mine: mine && String(a[27]).startsWith(mine),
        x: pts[2].x, y: pts[2].y, swing: [null, null], mastery: [false, false], skCd: [{}, {}], wLv: [0, 0]
      };
      f.box = () => ({ l: f.x - 12 * f.s, r: f.x + 12 * f.s, t: f.y - 56 * f.s, b: f.y + 36 * f.s });
      return f;
    });
    G.projs = s.p.map(a => ({ x: a[0], y: a[1], shape: a[2], color: a[3], r: a[4], ang: a[5], t: 0 }));
    G.summons = s.su.map(a => a[0] === 'portal' ? { type: 'portal', a: { x: a[1], y: a[2] }, b: { x: a[3], y: a[4] } } : { type: a[0], x: a[1], y: a[2], owner: { color: a[3] } });
    for (const b of s.bm) G.beams.push({ x1: b[0], y1: b[1], x2: b[2], y2: b[3], c: b[4], w: b[5], zig: b[6], t: .12 });
    for (const e of s.fx) {
      if (e[0] === 'b') burst(e[1], e[2], e[3], e[4], e[5], e[6], e[7], e[8]);
      else if (e[0] === 'r') ringFx(e[1], e[2], e[3], e[4], e[5]);
      else if (e[0] === 't') fxText(e[1], e[2], e[3], e[4], e[5]);
    }
    G.shake = Math.max(G.shake, s.sh);
    G.mode.hudText = () => s.hud; G.mode.countdown = s.cd; G.mode.banner = s.ban ? { txt: s.ban[0], c: s.ban[1], t: s.ban[2] } : null;
    if (s.oc && G.octo) { G.octo.state = s.oc[0]; G.octo.x = s.oc[1]; G.octo.h = s.oc[2]; }
  },
  clientEnd(m) {
    addCoins(20); addXP(25); G.paused = true;
    showModal({
      title: m.title, icon: 'trophy', body: [el('p', {}, 'LAN-Duell-Bonus: +20 Münzen, +25 XP'), el('p', { class: 'sub' }, 'Warte auf die nächste Runde vom Host …')],
      buttons: [{ label: 'LAN verlassen', cls: 'red', fn: () => { Net.leave(); touchSplit = false; quitToMenu(); } }], noClose: true
    });
  }
};

// Tests für 1.7: Sprung halten, kein Rückstoß, Arm/Waffe folgt dem Stick (auch nach oben), Dash an der Kante, Countdown
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let fails = 0; const ok = (n, c, d) => { if (!c) fails++; console.log((c ? 'OK   ' : 'FAIL ') + n, d ? JSON.stringify(d) : ''); };
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(700);
  // eigener Kampf auf fester Karte, Eingabe direkt gesteuert
  const setup = (w = 'sword') => p.evaluate(w => {
    closeModal();
    startGame(new BattleMode({ slots: [{ type: 'human', team: 0, weapon: w, scheme: 'auto' }, { type: 'cpu', team: 1, weapon: 'sword', ai: 0 }], map: HAND_MAPS[0], rules: makeRules({}, 'normal'), rounds: 9 }));
    G.paused = false; const f = G.fighters[0], e = G.fighters[1];
    window._in = { x: 0, y: 0, atk: false, skl: false, flick: null, auto: true };
    f.ctrl = { scheme: 'auto', poll: () => Object.assign({}, _in) }; f.hp = f.maxHp = 9999; e.hp = e.maxHp = 9999; e.ai = 0;
    e.update = function () { this.vx = this.vy = 0; this.pose(); for (const q of this.pts) { q.x = q.px = q.tx; q.y = q.py = q.ty; } };
    f.x = 800; f.y = 560; e.x = 1150; e.y = 560;
    return G.mode.countdown;
  }, w);
  const step = (n, inp) => p.evaluate(([n, inp]) => { if (inp) Object.assign(_in, inp); for (let k = 0; k < n; k++) stepGame(1 / 60); const f = G.fighters[0]; return { x: Math.round(f.x), y: Math.round(f.y), vx: Math.round(f.vx), vy: Math.round(f.vy), ground: f.onGround, alive: f.alive, cd: Math.round(G.mode.countdown * 10) / 10 }; }, [n, inp || null]);

  // Countdown: nichts bewegt sich, Dash-Skill wird nicht ausgelöst
  await setup('katana');
  let r = await step(60, { x: 1, y: -1, skl: true });
  ok('Countdown: Figur bleibt stehen', Math.abs(r.x - 800) < 6 && r.cd > 0, r);
  await step(200, { x: 0, y: 0, skl: false });
  // Sprung halten: genau ein Sprung, kein Dauerhüpfen
  await p.evaluate(() => { G.fighters[0].x = 800; });
  await step(30, { y: 0 });
  let jumps = 0, wasGround = true;
  for (let k = 0; k < 120; k++) { const s = await step(1, { x: 0, y: -1 }); if (wasGround && !s.ground && s.vy < -300) jumps++; wasGround = s.ground; }
  ok('Stick oben halten = immer wieder hüpfen (Neuladen bei jeder Landung)', jumps >= 2, { jumps });
  // in der Luft: kein zusätzlicher Sprung, solange man selbst gesprungen ist (kein Fliegen)
  r = await p.evaluate(() => { const f = G.fighters[0]; let maxAir = 0, air = 0, airJ = 0, prevVy = 0;
    for (let k = 0; k < 240; k++) { stepGame(1 / 60); if (!f.onGround) { air++; if (prevVy > 50 && f.vy < -300) airJ++; } else air = 0; maxAir = Math.max(maxAir, air); prevVy = f.vy; }
    return { maxAir, airJ, y: Math.round(f.y) }; });
  ok('Kein Fliegen: kein Luftsprung beim Dauerhüpfen', r.airJ === 0, r);
  // Rettung: vom Rand gefallen (nicht selbst gesprungen), dann hoch halten = Luftsprung
  r = await p.evaluate(() => { const f = G.fighters[0]; _in.y = 0; for (let k = 0; k < 40; k++) stepGame(1 / 60);
    f.x = 1300; f.y = 500; f.vx = 0; f.vy = 300; f.onGround = false; f.chargeLock = false; f.airJumps = 1; _in.y = -1; let up = false;
    for (let k = 0; k < 40; k++) { stepGame(1 / 60); if (f.vy < -300) up = true; } _in.y = 0; return { up }; });
  ok('Rettung aus dem Fall: hoch halten nutzt den Luftsprung', r.up, r);
  // Stick nicht oben (losgelassen oder seitlich): nach der Landung kein weiterer Sprung
  for (const [nm, x, y] of [['losgelassen', 0, 0], ['seitlich', 1, 0], ['schräg unten', .7, .4]]) {
    r = await p.evaluate(([x, y]) => { const f = G.fighters[0]; f.x = 800; f.y = 560; f.vx = f.vy = 0; _in.x = 0; _in.y = 0; for (let k = 0; k < 60; k++) stepGame(1 / 60);
      _in.x = x; _in.y = y; let j = 0, was = f.onGround; for (let k = 0; k < 120; k++) { stepGame(1 / 60); if (f.x > 1200 || f.x < 400) f.x = 800; if (was && !f.onGround && f.vy < -300) j++; was = f.onGround; } _in.x = 0; _in.y = 0; return { jumps: j }; }, [x, y]);
    ok('Kein Sprung, wenn der Stick nicht nach oben zeigt (' + nm + ')', r.jumps === 0, r);
  }
  await step(60, { x: 0, y: 0 });

  // kein Rückstoß: Pistolenkugel macht Schaden, schiebt aber nicht weg
  await setup('sword'); await step(200, { x: 0, y: 0 });
  r = await p.evaluate(() => {
    const f = G.fighters[0], e = G.fighters[1]; f.st.untouch = 0; f.armA = -Math.PI / 2; f.wAng = [-Math.PI / 2, -Math.PI / 2]; f.x = 800; f.vx = 0; const x0 = f.x, hp0 = f.hp;
    for (let k = 0; k < 4; k++) { fireProj(e, WMAP.gun.attack.proj, f.x + 100, f.y - 20, Math.PI, WMAP.gun, 0); for (let j = 0; j < 20; j++) stepGame(1 / 60); }
    return { moved: Math.round(Math.abs(f.x - x0)), dmg: Math.round(hp0 - f.hp), dbg: { alive: f.alive, sh: f.shielding, st: Object.keys(f.st).filter(k => f.st[k] > 0), bubble: f.bubble, paused: G.paused, running: G.running, over: !!G.mode.over, cd: G.mode.countdown, teams: [f.team, e.team], y: Math.round(f.y), projs: G.projs.length } };
  });
  ok('Kleiner Rückstoß: Treffer schieben ein Stück, aber nicht weit', r.dmg > 0 && r.moved > 4 && r.moved < 220, r);
  // gegen den Beschuss weiterlaufen
  r = await p.evaluate(() => {
    const f = G.fighters[0], e = G.fighters[1]; f.weapons = [WMAP.bow]; f.x = 700; _in.x = 1; const x0 = f.x;   // Bogen: wehrt keine Kugeln ab
    for (let k = 0; k < 6; k++) { fireProj(e, WMAP.gun.attack.proj, f.x + 90, f.y - 20, Math.PI, WMAP.gun, 0); for (let j = 0; j < 10; j++) stepGame(1 / 60); }
    _in.x = 0; return { gained: Math.round(f.x - x0) };
  });
  ok('Unter Dauerbeschuss wird man gebremst (ohne Beschuss ca. 320)', r.gained < 290, r);
  // harter Nahkampftreffer: schleudert nicht über die Karte
  r = await p.evaluate(() => {
    const f = G.fighters[0], e = G.fighters[1]; f.x = 800; f.y = 560; f.vx = f.vy = 0; f.st.untouch = 0; for (let k = 0; k < 30; k++) stepGame(1 / 60);
    const x0 = f.x; hurt(f, 20, -700, -500, e, {}); hurt(f, 20, -700, -500, e, {}); let maxD = 0;
    for (let k = 0; k < 90; k++) { stepGame(1 / 60); maxD = Math.max(maxD, Math.abs(f.x - x0)); }
    return { maxD: Math.round(maxD), alive: f.alive };
  });
  ok('Harter Treffer schleudert nicht über die Karte', r.alive && r.maxD > 15 && r.maxD < 320, r);

  // Arm/Waffe folgt dem Stick – auch nach oben (nicht horizontal)
  for (const [nm, x, y] of [['nach oben', 0, -1], ['schräg oben rechts', .7, -.7], ['nach links', -1, 0], ['nach unten rechts', .7, .7]]) {
    await step(20, { x, y });
    r = await p.evaluate(([x, y]) => { const f = G.fighters[0], want = Math.atan2(y, x), d = Math.atan2(Math.sin(f.wAng[0] - want), Math.cos(f.wAng[0] - want)), h = f.pts[f.hands[0]], sh = f.pts[1];
      return { waffeGrad: Math.round(Math.abs(d) * 180 / Math.PI), armGrad: Math.round(Math.abs(Math.atan2(Math.sin(Math.atan2(h.y - sh.y, h.x - sh.x) - want), Math.cos(Math.atan2(h.y - sh.y, h.x - sh.x) - want))) * 180 / Math.PI) }; }, [x, y]);
    ok('Waffe und Arm zeigen ' + nm, r.waffeGrad < 12 && r.armGrad < 40, r);
  }
  await step(90, { x: 0, y: 0 });
  r = await p.evaluate(() => ({ grad: Math.round(G.fighters[0].wAng[0] * 180 / Math.PI) }));
  ok('Stick losgelassen: Arm hängt danach nach unten', Math.abs(r.grad - 90) < 12, r);

  // Dash an der Kante: bleibt auf der Plattform
  await setup('katana'); await step(200, { x: 0, y: 0 });
  r = await p.evaluate(() => {
    const f = G.fighters[0]; f.x = 1150; f.armA = 0; f.dir = 1; f.skCd = [{}, {}]; for (let k = 0; k < 10; k++) stepGame(1 / 60);
    _in.skl = true; stepGame(1 / 60); _in.skl = false; let minY = f.y;
    for (let k = 0; k < 90; k++) { stepGame(1 / 60); }
    return { x: Math.round(f.x), alive: f.alive, onPlatform: f.x < 1250 + 10 };
  });
  ok('Dash schießt nicht über die Kante ins Leere', r.alive && r.onPlatform, r);
  console.log('Fehler:', errs.length + fails, errs.slice(0, 5));
  await b.close();
})();

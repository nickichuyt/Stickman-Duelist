// Tests für 1.4/1.5: Ein-Stick-Steuerung, Auto-Steuerung, Controller-Abfrage, Sprungsteuerung, Skill-Puffer, Remapping, Touch-Bedienung
const { chromium } = require('playwright-core');
const FAKEPAD = `window.__pad = { buttons: Array.from({length: 17}, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0], index: 0, connected: true, id: 'Testpad' };
navigator.getGamepads = () => [window.__pad];`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox'] });
  const errs = []; const ok = (n, c, i) => console.log((c ? 'OK   ' : 'FAIL ') + n + (i != null ? '  ' + JSON.stringify(i) : ''));
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } }); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(FAKEPAD);
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(700); await p.evaluate(() => closeModal());
  // 1 Spieler: Auto, Tastatur + Controller gleichzeitig, keine Abfrage
  let r = await p.evaluate(() => {
    showSetup({ kind: 'battle', humans: 1 }); const S = SETUPS['battle:1']; const sch = S.slots[0].scheme;
    startFromSetup(S); G.mode.countdown = 0; const f = G.fighters[0];
    Keys.KeyD = true; stepGame(1 / 60); const kb = f.input.x; Keys.KeyD = false;
    __pad.axes[0] = -1; stepGame(1 / 60); const pad = f.input.x; __pad.axes[0] = 0;
    __pad.buttons[0].pressed = true; PadPrompt.check(); const prompt = PadPrompt.open; __pad.buttons[0].pressed = false; PadPrompt.check();
    return { sch, kb, pad, prompt };
  });
  ok('1 Spieler: Schema Auto', r.sch === 'auto', r); ok('Auto: Tastatur wirkt', r.kb === 1); ok('Auto: Controller wirkt', r.pad === -1); ok('Keine Controller-Abfrage bei einem Spieler', r.prompt == null);
  // 2 Spieler: Tastatur automatisch aufgeteilt, Controller wird abgefragt
  r = await p.evaluate(() => {
    quitToMenu(); Pads.assigned = {}; Pads.prev = {};
    showSetup({ kind: 'battle', humans: 2 }); const S = SETUPS['battle:2'];
    const before = S.slots.filter(s => s.type === 'human').map(s => s.scheme);
    __pad.buttons[2].pressed = true; PadPrompt.check(); const open = PadPrompt.open;
    __pad.buttons[2].pressed = false; __pad.axes[0] = 1; PadPrompt.check(); __pad.axes[0] = 0; PadPrompt.check();
    __pad.buttons[0].pressed = true; PadPrompt.check(); __pad.buttons[0].pressed = false; PadPrompt.check();
    const after = S.slots.filter(s => s.type === 'human').map(s => s.scheme);
    return { before, open, after, modal: !!document.querySelector('.modal') };
  });
  ok('2 Spieler: Tastatur automatisch aufgeteilt', r.before.join() === 'kb1,kb2', r.before);
  ok('Controller-Abfrage erscheint', r.open === 0); ok('Controller per Steuerkreuz/A Spieler 2 zugewiesen', r.after.join() === 'kb1,pad1', r.after);
  // Sprungsteuerung
  r = await p.evaluate(() => {
    const run = (holdFrames) => {
      quitToMenu(); startGame(new BattleMode({ slots: [{ type: 'human', scheme: 'kb1', team: 0, profile: 0, weapon: 'sword' }, { type: 'cpu', team: 1, look: randomLook(1), weapon: 'bow', ai: 0 }], map: HAND_MAPS[0], rules: makeRules({}, 'normal'), rounds: 3 }));
      const [f, e] = G.fighters; e.ai = 0; reviveF(f, [700, 600]); reviveF(e, [1100, 600]); G.mode.countdown = 0;
      for (let i = 0; i < 40; i++) stepGame(1 / 60);
      const y0 = f.y; let minY = f.y; Keys.KeyW = true;
      for (let i = 0; i < 90; i++) { if (i === holdFrames) Keys.KeyW = false; stepGame(1 / 60); minY = Math.min(minY, f.y); }
      Keys.KeyW = false; return Math.round(y0 - minY);
    };
    const full = run(60), short = run(22);
    // schnelles Fallen
    const fall = (down) => { quitToMenu(); startGame(new BattleMode({ slots: [{ type: 'human', scheme: 'kb1', team: 0, profile: 0, weapon: 'sword' }, { type: 'cpu', team: 1, look: randomLook(1), weapon: 'bow', ai: 0 }], map: HAND_MAPS[0], rules: makeRules({}, 'normal'), rounds: 3 }));
      const [f, e] = G.fighters; e.ai = 0; reviveF(f, [800, 100]); reviveF(e, [1100, 600]); G.mode.countdown = 0; f.y = 100; f.vy = 0; f.onGround = false;
      Keys.KeyS = down; for (let i = 0; i < 20; i++) stepGame(1 / 60); Keys.KeyS = false; return Math.round(f.y); };
    return { full, short, normalFall: fall(false), fastFall: fall(true) };
  });
  ok('Lang halten = hoher Sprung, kurz = niedriger', r.full > r.short * 1.4 && r.short > 40, r);
  ok('In der Luft runter = schneller fallen', r.fastFall > r.normalFall + 15, { normal: r.normalFall, schnell: r.fastFall });
  // Skill-Puffer
  r = await p.evaluate(() => {
    const f = G.fighters[0]; f.weapons = [WMAP.sword]; f.skCd = [{ 0: .2 }, {}]; f.sklBuf = 0; G.mode.countdown = 0;
    Keys.KeyG = true; stepGame(1 / 60); Keys.KeyG = false;
    for (let i = 0; i < 18; i++) stepGame(1 / 60);
    return { used: (f.skCd[0][0] || 0) > 1 };
  });
  ok('Skill-Druck wird gepuffert, bis der Skill bereit ist', r.used, r);
  // Remapping
  r = await p.evaluate(() => {
    setKey('kb1', 'atk', 'KeyX'); const f = G.fighters[0]; f.ctrl.scheme = 'kb1'; f.cd = [0, 0];
    Keys.KeyX = true; const inp = f.ctrl.poll(1); Keys.KeyX = false; const name = SCHEMES.kb1.name;
    setPadButton('atk', 5); __pad.buttons[5].pressed = true; const pr = Pads.read(__pad); __pad.buttons[5].pressed = false;
    resetKeymap('kb1'); resetKeymap('pad'); return { atk: inp.atk, name, padAtk: pr.atk, restored: SCHEMES.kb1.atk.join() };
  });
  ok('Tastatur umbelegt (Angriff auf X)', r.atk && r.name.includes('X Angriff'), r.name); ok('Controller-Taste umbelegt', r.padAtk); ok('Standard wiederhergestellt', r.restored === 'KeyF');
  await p.evaluate(() => { showSettings(); }); await p.waitForTimeout(300); await p.screenshot({ path: 'tests/shots/remap.png', fullPage: false });
  ok('Einstellungen zeigen Tastenbelegung', await p.evaluate(() => !!document.querySelector('#remapcard .remaprow')));
  // Touch
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
  const t = await ctx.newPage(); t.on('pageerror', e => errs.push('touch ' + e.message));
  await t.goto('http://localhost:8765/'); await t.waitForTimeout(700);
  await t.evaluate(() => { closeModal(); showSetup({ kind: 'battle', humans: 1 }); startFromSetup(SETUPS['battle:1']); G.mode.countdown = 0; });
  await t.waitForTimeout(300);
  const L = await t.evaluate(() => TouchUI.layout('all'));
  const touch = async (type, pts) => t.evaluate(([type, pts]) => {
    const cv = document.querySelector('#game'), mk = (p, i) => new Touch({ identifier: p.id ?? i, target: cv, clientX: p.x, clientY: p.y });
    const list = pts.map(mk); cv.dispatchEvent(new TouchEvent(type, { changedTouches: list, touches: type === 'touchend' ? [] : list, bubbles: true, cancelable: true }));
  }, [type, pts]);
  // --- Ein-Stick-Steuerung (Standard, 1.5) ---
  const prep = (ex, w) => t.evaluate(([ex, w]) => {
    const f = G.fighters[0], e = G.fighters[1]; f.weapons = [WMAP[w]]; f.skCd = [{}, {}]; G.mode.over = false;
    for (const o of G.fighters) if (!o.alive) reviveF(o, [f.x + 2000, f.y]);
    f.hp = f.maxHp = 9999; G.mode.countdown = 0;
    // nur ein Gegner, der fest an seiner Stelle schwebt (fällt nicht herunter, Runde endet nicht)
    G.fighters = [f, e]; e.ai = 0; e.alive = true;
    e.update = function () { this.vx = this.vy = 0; this.pose(); for (const p of this.pts) { p.x = p.px = p.tx; p.y = p.py = p.ty; } };
    e.x = f.x + ex; e.y = f.y; e.vx = e.vy = 0; e.hp = e.maxHp = 9999;
    window._sk = 0; if (!f._skw) { const o = f.skill.bind(f); f.skill = (...a) => { if (f.input.skl) _sk++; return o(...a); }; f._skw = 1; }
  }, [ex, w]);
  // Nahkampf (1.7): kein Schwung, Schaden bei Berührung in Armrichtung (Stick gehalten, Schritt für Schritt)
  const held = (ex, w, sx, sy, n) => t.evaluate(([ex, w, sx, sy, n]) => {
    const f = G.fighters[0], e = G.fighters[1]; G.paused = true; f.weapons = [WMAP[w]]; f.skCd = [{}, {}]; f.cd = [0, 0];
    const real = f.ctrl; f.ctrl = { scheme: 'auto', poll: () => ({ x: sx, y: sy, atk: false, skl: false, flick: null, auto: true }) };
    const x0 = f.x; for (const pr of G.projs) pr._seen = 1; let shots = 0, dirOk = true; window._bad = null;
    for (let k = 0; k < n; k++) { stepGame(1 / 60); f.x = x0; f.vx = 0; e.x = f.x + ex; e.y = f.y;
      for (const pr of G.projs) if (pr.owner === f && !pr._seen) { pr._seen = 1; shots++; const want = Math.atan2(sy, sx); const dv = Math.abs(Math.atan2(Math.sin(Math.atan2(pr.vy, pr.vx) - (sx || sy ? want : f.wAng[0])), Math.cos(Math.atan2(pr.vy, pr.vx) - (sx || sy ? want : f.wAng[0])))); if (dv > .5) { dirOk = false; window._bad = { proj: Math.atan2(pr.vy, pr.vx), want, wAng: f.wAng[0], aim: f.aim, shape: pr.shape, g: pr.g, k }; } } }
    f.ctrl = real; G.paused = false;
    return { hp: Math.round(e.hp), swing: !!f.swing[0], shots, dirOk, bad: window._bad || null, dbg: shots ? null : { alive: f.alive, cd: G.mode.countdown, wcd: f.cd, st: Object.keys(f.st).filter(k => f.st[k] > 0), sh: f.shielding, noAtk: !!G.mode.noAttack, w: f.weapons.map(x => x && x.id), inp: f.input } };
  }, [ex, w, sx, sy, n]);
  await prep(55, 'sword');
  r = await held(55, 'sword', .35, 0, 25);
  ok('Nahkampf: Waffe trifft bei Berührung, ohne Schwung', r.hp < 9999 && !r.swing, r);
  await prep(55, 'sword');
  r = await held(55, 'sword', -.35, 0, 25);
  ok('Nahkampf: kein Treffer, wenn der Arm wegzeigt', r.hp === 9999, r);
  await prep(400, 'gun');
  r = await held(400, 'gun', -.4, 0, 120);   // Gegner rechts, Stick nach links: schießt trotzdem (nach links)
  ok('Fernwaffe schießt immer, auch ohne Gegner in Schussrichtung, und zwar in Stick-/Handrichtung', r.shots >= 2 && r.dirOk, r);
  await prep(400, 'gun');
  r = await held(400, 'gun', 0, 0, 120);
  ok('Fernwaffe schießt auch bei losgelassenem Stick (in Handrichtung)', r.shots >= 2 && r.dirOk, r);
  await prep(900, 'sword');
  await touch('touchstart', [{ id: 7, x: L.joy.x + 200, y: L.joy.y - 100 }]); await touch('touchmove', [{ id: 7, x: L.joy.x + 90, y: L.joy.y }]); await t.waitForTimeout(200);
  r = await t.evaluate(() => ({ x: G.fighters[0].input.x, sk: _sk }));
  const moved = r.x > .9 && r.sk === 0;
  await touch('touchend', [{ id: 7, x: 0, y: 0 }]); await t.waitForTimeout(150);
  r = await t.evaluate(() => ({ sk: _sk, x: G.fighters[0].input.x }));
  ok('Ein-Stick: überall greifbar, halten = laufen, loslassen = Skill', moved && r.sk >= 1, r);
  // nach dem Loslassen: Arme fallen pendelnd nach unten (kurz über die Senkrechte hinaus) und hängen dann
  r = await t.evaluate(() => new Promise(res => { const f = G.fighters[0]; let maxA = -9; const t0 = performance.now(); const iv = setInterval(() => { maxA = Math.max(maxA, f.wAng[0]); if (performance.now() - t0 > 1500) { clearInterval(iv); const h = f.pts[f.hands[0]], sh = f.pts[1]; res({ endGrad: Math.round(f.wAng[0] * 180 / Math.PI), maxGrad: Math.round(maxA * 180 / Math.PI), handUnten: h.y > sh.y + 15 }); } }, 16); }));
  ok('Nach dem Loslassen fallen die Hände pendelnd nach unten', Math.abs(r.endGrad - 90) < 12 && r.maxGrad > 95 && r.handUnten, r);
  await prep(900, 'sword'); await touch('touchstart', [{ id: 8, x: L.joy.x, y: L.joy.y }]); await touch('touchmove', [{ id: 8, x: L.joy.x, y: L.joy.y + 80 }]); await t.waitForTimeout(250);
  r = await t.evaluate(() => ({ sh: G.fighters[0].shielding })); await touch('touchend', [{ id: 8, x: 0, y: 0 }]); await t.waitForTimeout(150);
  r.sk = await t.evaluate(() => _sk);
  ok('Ein-Stick: runter = Schild, danach kein Skill', r.sh && r.sk === 0, r);
  await t.screenshot({ path: 'tests/shots/touch-onestick.png' });
  // --- klassische Knöpfe (Einstellung aus) ---
  await prep(900, 'sword'); await t.evaluate(() => { Save.data.settings.oneStick = false; });
  await touch('touchstart', [{ id: 1, x: L.joy.x, y: L.joy.y }]); await touch('touchmove', [{ id: 1, x: L.joy.x + 80, y: L.joy.y }]);
  await touch('touchstart', [{ id: 2, x: L.atk.x, y: L.atk.y }]);
  await t.waitForTimeout(200);
  r = await t.evaluate(() => ({ x: G.fighters[0].input.x, atk: G.fighters[0].input.atk }));
  ok('Touch-Joystick bewegt, Angriffsknopf greift', r.x > .9 && r.atk, r);
  await t.screenshot({ path: 'tests/shots/touch-controls.png' });
  await touch('touchend', [{ id: 1, x: 0, y: 0 }, { id: 2, x: 0, y: 0 }]);
  // Verschieben
  await t.evaluate(() => { togglePause(); startTouchEdit(); }); await t.waitForTimeout(200);
  await touch('touchstart', [{ id: 5, x: L.atk.x, y: L.atk.y }]); await touch('touchmove', [{ id: 5, x: L.atk.x - 200, y: L.atk.y - 150 }]); await touch('touchend', [{ id: 5, x: 0, y: 0 }]);
  r = await t.evaluate(() => { const n = TouchUI.layout('all').atk; return { x: Math.round(n.x), y: Math.round(n.y), saved: !!(Save.data.settings.touchLayout.all || {}).atk }; });
  ok('Knopf im Pausenmodus verschoben und gespeichert', r.saved && Math.abs(r.x - (L.atk.x - 200)) < 3, r);
  await t.screenshot({ path: 'tests/shots/touch-edit.png' });
  console.log('Fehler:', errs.length, errs.slice(0, 5));
  await b.close();
})();

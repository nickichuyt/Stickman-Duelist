// Bild: Haltung der Nahkampfwaffen (Griff am hinteren Ende, Waffe zeigt nach vorne)
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(700);
  await p.evaluate(() => {
    closeModal();
    const ws = ['sword', 'spear', 'scythe', 'staff', 'katana', 'hammer'];
    startGame(new BattleMode({ slots: ws.map((w, i) => ({ type: 'cpu', team: i % 2, weapon: w, ai: 0 })), map: HAND_MAPS[0], rules: makeRules({}, 'normal'), rounds: 9 }));
    G.mode.countdown = 0;
    G.fighters.forEach((f, i) => { f.x = 430 + i * 150; f.y = 560; f.vx = f.vy = 0; });
    for (const f of G.fighters) f.update = (function (o) { return function (dt) { this.vx = 0; o.call(this, dt); }; })(f.update);
    for (let k = 0; k < 90; k++) stepGame(1 / 60);
    G.paused = true; render();
  });
  await p.waitForTimeout(200);
  await p.screenshot({ path: 'tests/shots/hold-weapons.png', clip: { x: 260, y: 330, width: 760, height: 200 } });
  console.log('Fehler:', errs.length, errs.slice(0, 3)); await b.close();
})();

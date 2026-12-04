// Bildschirmfotos der neuen Grafik: Menü, Arenen je Thema, Survival mit Zombies
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(1500);
  await p.evaluate(() => { closeModal(); }); await p.waitForTimeout(300);
  await p.screenshot({ path: 'tests/shots/art-menu.png' });
  const themes = (process.env.THEMES || 'sky,graveyard,neon,lava,forest,ice').split(',');
  for (const th of themes) {
    await p.evaluate(th => {
      closeModal();
      const map = Object.assign({}, HAND_MAPS[0], { theme: th });
      startGame(new BattleMode({ slots: [0, 1, 2, 3].map(i => ({ type: 'cpu', team: i, weapon: 'random', ai: 3 })), map, rules: makeRules({}, 'normal'), rounds: 9 }));
      G.paused = false; for (let i = 0; i < 150; i++) stepGame(1 / 60); render();
    }, th);
    await p.waitForTimeout(200); await p.screenshot({ path: `tests/shots/art-${th}.png` });
  }
  await p.evaluate(() => { startGame(new SurvivalMode({ slots: [{ type: 'cpu', team: 0, weapon: 'sword', ai: 4 }], arena: 1, base: false })); G.paused = false; for (let i = 0; i < 60 * 9; i++) stepGame(1 / 60); render(); });
  await p.waitForTimeout(200); await p.screenshot({ path: 'tests/shots/art-survival.png' });
  await p.evaluate(() => { closeModal(); showShop('weapons'); }); await p.waitForTimeout(600); await p.screenshot({ path: 'tests/shots/art-shop.png' });
  console.log('ERRORS', errs.length); errs.slice(0, 10).forEach(e => console.log(e));
  await b.close();
})();

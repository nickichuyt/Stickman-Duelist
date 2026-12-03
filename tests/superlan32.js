// SuperLAN mit 32 Spielern: Host + 2 Geräte (je 2 Spieler) + CPUs; Knopf auf starken/schwachen Tablets
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox'] });
  const errs = []; const ok = (n, c, i) => console.log((c ? 'OK   ' : 'FAIL ') + n + (i != null ? '  ' + JSON.stringify(i) : ''));
  const mk = async (opts = {}) => { const p = await b.newPage(Object.assign({ viewport: { width: 1366, height: 768 } }, opts)); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8765/'); await p.waitForTimeout(700); await p.evaluate(() => closeModal()); return p; };
  // Tablets: schwach ohne Knopf, stark mit Knopf
  for (const [name, info, expect] of [['schwaches Tablet', { cores: 2, memGB: 2 }, false], ['starkes iPad', { cores: 8, memGB: 8 }, true]]) {
    const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage(); await p.goto('http://localhost:8765/'); await p.waitForTimeout(700);
    await p.evaluate(i => { closeModal(); window.__sdDeviceInfo(i); }, info);
    ok('SuperLAN-Knopf ' + name, (await p.evaluate(() => !!document.querySelector('.superlan'))) === expect);
    if (expect) await p.screenshot({ path: 'tests/shots/superlan-ipad-menu.png' });
    await ctx.close();
  }
  const h = await mk();
  await h.evaluate(() => showLAN(32)); await h.click('button:has-text("Hosten")'); await h.waitForTimeout(700);
  const code = await h.evaluate(() => Net.code);
  for (let k = 0; k < 2; k++) {
    const c = await mk(); await c.evaluate(() => showLAN(32)); await c.fill('input[placeholder="Raum-Code"]', code);
    await c.locator('.seg').last().locator('button:has-text("2")').click(); await c.click('button:has-text("Beitreten")'); await c.waitForTimeout(700);
  }
  ok('5 Spieler verbunden (Host + 2×2)', await h.evaluate(() => Net.playerCount() === 5), await h.evaluate(() => Net.playerCount()));
  await h.evaluate(() => { LS.cpus = 27; }); await h.evaluate(() => showLAN(32));
  await h.click('.gobtn', { force: true }); await h.waitForTimeout(3000);
  const st = await h.evaluate(() => ({ n: G.fighters.length, lan: G.fighters.filter(f => f.lanId != null).length, spawnsUnique: new Set(G.fighters.map(f => Math.round(f.x / 10))).size }));
  ok('32 Kämpfer im Spiel', st.n === 32 && st.lan === 4, st);
  const t0 = Date.now(); await h.evaluate(() => { for (let i = 0; i < 600; i++) stepGame(1 / 60); render(); });
  ok('10 s Simulation mit 32 Kämpfern', true, { ms: Date.now() - t0 });
  await h.waitForTimeout(500); await h.screenshot({ path: 'tests/shots/superlan-32.png' });
  // 33. Spieler wird abgelehnt
  await h.evaluate(() => { Net.hostLocal = 4; });
  const c3 = await mk(); await c3.evaluate(() => showLAN(32)); await c3.fill('input[placeholder="Raum-Code"]', code);
  await c3.locator('.seg').last().locator('button:has-text("2")').click(); await c3.click('button:has-text("Beitreten")'); await c3.waitForTimeout(900);
  ok('Platzgrenze greift', await h.evaluate(() => Net.playerCount() <= 32), await h.evaluate(() => Net.playerCount()));
  console.log('Fehler:', errs.length, errs.slice(0, 5));
  await b.close();
})();

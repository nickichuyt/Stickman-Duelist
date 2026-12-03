// Screenshots aller Bildschirme (PC + Handy quer) und Fehler-Sammlung
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox'] });
  const errs = [];
  for (const [tag, vp, touch] of [['pc', { width: 1366, height: 768 }, false], ['phone', { width: 844, height: 390 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(tag + ' PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(tag + ' CONSOLE ' + m.text()); });
    await p.goto('http://localhost:8765/'); await p.waitForTimeout(1200);
    const LANG = process.env.LANG_SHOT || 'de'; await p.evaluate(l => { Save.data.settings.lang = l; setLang(l); showMain(); }, LANG);
    const shot = async n => { await p.waitForTimeout(450); await p.screenshot({ path: `tests/shots/${process.env.LANG_SHOT || 'de'}-${tag}-${n}.png` }); };
    await shot('daily');
    await p.evaluate(() => closeModal()); await shot('main');
    if (!touch) { await p.hover('.fourwrap'); await shot('main-superlan'); }
    await p.evaluate(() => showSetup({ kind: 'battle', humans: 2 })); await shot('setup2');
    await p.evaluate(() => { const S = SETUPS['battle:2']; S.teamMode = 'team'; applyPreset(S, '3v1'); S.slots[2].type = 'cpu'; S.slots[3].type = 'cpu'; showSetup(S.cfg); }); await shot('setup-team3v1');
    await p.evaluate(() => weaponDrawer(SETUPS['battle:2'], () => showSetup(SETUPS['battle:2'].cfg))); await shot('drawer-weapon');
    await p.evaluate(() => hatDrawer(SETUPS['battle:2'], () => showSetup(SETUPS['battle:2'].cfg))); await shot('drawer-head');
    await p.evaluate(() => colorDrawer(SETUPS['battle:2'], () => showSetup(SETUPS['battle:2'].cfg), 'color')); await shot('drawer-color');
    await p.evaluate(() => { closeDrawer(); Save.data.level = 12; showSetup({ kind: 'boss' }); }); await shot('boss');
    await p.evaluate(() => showMinigames()); await shot('minis');
    await p.evaluate(() => showModes()); await shot('modes');
    await p.evaluate(() => showShop('weapons')); await shot('shop');
    await p.evaluate(() => showShop('heads')); await shot('shop-heads');
    await p.evaluate(() => showUsername()); await shot('username');
    await p.evaluate(() => { closeModal(); showSettings(); }); await shot('settings');
    await p.evaluate(() => showLAN(16)); await shot('superlan');
    await p.evaluate(() => Editor.open()); await shot('editor');
    await p.evaluate(() => Editor.close(true));
    await p.evaluate(() => { startFromSetup(SETUPS['battle:2']); }); await p.waitForTimeout(2600);
    await p.evaluate(() => { const [a, b2] = G.fighters; hurt(b2, 30, 200, -200, a); hurt(a, 12, -100, -100, b2); a.st.untouch = 0; });
    await shot('ingame');
    await p.evaluate(() => togglePause()); await shot('pause');
    await ctx.close();
  }
  console.log('ERRORS', errs.length); errs.slice(0, 15).forEach(e => console.log(e));
  await b.close();
})();

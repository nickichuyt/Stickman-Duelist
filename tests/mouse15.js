// Tests für 1.5: Waffe zeigt zum Mauszeiger, Klick = Angriff/Skill, Controller übernimmt wieder
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let fails = 0; const ok = (n, c, d) => { if (!c) fails++; console.log((c ? 'OK   ' : 'FAIL ') + n, d ? JSON.stringify(d) : ''); };
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(700);
  await p.evaluate(() => { closeModal(); showSetup({ kind: 'battle', humans: 1 }); startFromSetup(SETUPS['battle:1']); G.mode.countdown = 0;
    const f = G.fighters[0]; f.weapons = [WMAP.sword]; f.hp = f.maxHp = 9999;
    for (const o of G.fighters.slice(1)) { o.ai = 0; o.update = function () { this.vx = this.vy = 0; this.pose(); for (const q of this.pts) { q.x = q.px = q.tx; q.y = q.py = q.ty; } }; o.x = f.x + 300; o.y = f.y; } });
  await p.waitForTimeout(300);
  // Zeiger links oberhalb des Spielers, obwohl der Gegner rechts steht
  const target = async (dx, dy) => {
    const s = await p.evaluate(([dx, dy]) => { const f = G.fighters[0]; return [((f.x + dx) * R.sc + R.ox) / R.dpr, ((f.pts[1].y + dy) * R.sc + R.oy) / R.dpr]; }, [dx, dy]);
    await p.mouse.move(s[0], s[1]); await p.waitForTimeout(350);
    return p.evaluate(([dx, dy]) => { const f = G.fighters[0], want = Math.atan2(dy, dx); const d = Math.atan2(Math.sin(f.wAng[0] - want), Math.cos(f.wAng[0] - want));
      return { diffGrad: Math.round(Math.abs(d) * 180 / Math.PI), dir: f.dir, aim: Math.round(f.aim * 100) / 100, mouse: !!f.input.mouse }; }, [dx, dy]);
  };
  let r = await target(-250, -180);
  ok('Waffenspitze zeigt zum Zeiger (links oben), Blick nach links', r.mouse && r.diffGrad < 25 && r.dir === -1, r);
  r = await target(260, 120);
  ok('Waffenspitze folgt dem Zeiger (rechts unten)', r.diffGrad < 25 && r.dir === 1, r);
  r = await target(0, -300);
  ok('Waffenspitze zeigt nach oben', r.diffGrad < 30, r);
  await p.mouse.down(); await p.waitForTimeout(120);
  r = await p.evaluate(() => ({ atk: G.fighters[0].input.atk })); await p.mouse.up();
  ok('Linksklick = Angriff', r.atk, r);
  await p.evaluate(() => { window._sk = 0; const f = G.fighters[0], o = f.skill.bind(f); f.skCd = [{}, {}]; f.skill = (...a) => { if (f.input.skl) _sk++; return o(...a); }; });
  await p.mouse.down({ button: 'right' }); await p.waitForTimeout(120); await p.mouse.up({ button: 'right' });
  r = await p.evaluate(() => ({ sk: _sk }));
  ok('Rechtsklick = Skill', r.sk >= 1, r);
  // LAN: Zeiger wird übertragen
  r = await p.evaluate(() => Net.takeInput.call({ inputs: { 3: [{ x: 0, y: 0, a: 0, k: 0, mx: 120, my: 340 }] }, sklSeen: {} }, '3.0'));
  ok('LAN überträgt Zeigerposition', r.mouse && r.mouse.x === 120 && r.mouse.y === 340, r);
  console.log('Fehler:', errs.length + fails, errs.slice(0, 5));
  await b.close();
})();

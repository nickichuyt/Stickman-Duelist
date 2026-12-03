// Bedien- und Regeltests: Tastatur, Sprung-Aufladung, 3-Treffer-Schild, Editor, LAN mit 2 Spielern pro Gerät
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox'] });
  const errs = []; const mk = async () => { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8765/'); await p.waitForTimeout(600); await p.evaluate(() => closeModal()); return p; };
  const ok = (name, cond, info) => console.log((cond ? 'OK   ' : 'FAIL ') + name + (info ? '  ' + JSON.stringify(info) : ''));
  const p = await mk();
  // Regeln direkt in der Simulation prüfen
  const r = await p.evaluate(() => {
    startGame(new BattleMode({ slots: [{ type: 'human', scheme: 'solo', team: 0, profile: 0, weapon: 'sword' }, { type: 'cpu', team: 1, look: randomLook(1), weapon: 'bow', ai: 0 }], map: HAND_MAPS[0], rules: makeRules({}, 'normal'), rounds: 3 }));
    const [f, e] = G.fighters; e.ai = 0; reviveF(f, [700, 600]); reviveF(e, [900, 600]); G.mode.countdown = 0;
    const step = n => { for (let i = 0; i < n; i++) stepGame(1 / 60); };
    step(60); const y0 = f.y, out = {};
    Keys.KeyW = true; step(12); Keys.KeyW = false; step(30); out.tapJumped = f.y < y0 - 20;           // 0,2 s antippen
    step(40); const y1 = f.y; Keys.KeyW = true; let minY = f.y, jumpedAtFrame = -1;
    for (let i = 0; i < 60; i++) { stepGame(1 / 60); if (f.y < y1 - 10 && jumpedAtFrame < 0) jumpedAtFrame = i; minY = Math.min(minY, f.y); }
    Keys.KeyW = false; out.fullJumped = minY < y1 - 100; out.jumpFrame = jumpedAtFrame;               // voll geladen -> automatisch
    step(90);
    reviveF(f, [700, 600]); step(30); Keys.KeyS = true; step(5);
    out.shieldOn = f.shielding; const hp0 = f.hp;
    hurt(f, 10, 100, 0, e); out.afterHit1 = f.shieldHits; hurt(f, 10, 100, 0, e); out.afterHit2 = f.shieldHits;
    hurt(f, 10, 100, 0, e); out.afterHit3 = f.shieldHits; out.broken = !f.shielding && f.shieldCD > 5; out.hpUnchanged = f.hp === hp0;
    Keys.KeyS = false; step(5); hurt(f, 10, 100, 0, e); out.hpShow = f.hpShowT > 0;
    return out;
  });
  ok('Kurzes Antippen springt nicht', !r.tapJumped, r); ok('Voll geladen springt automatisch', r.fullJumped && r.jumpFrame >= 20 && r.jumpFrame <= 35, { frame: r.jumpFrame });
  ok('Schild an', r.shieldOn); ok('Schild 3 -> 2 -> 1 -> zerstört', r.afterHit1 === 2 && r.afterHit2 === 1 && r.afterHit3 === 0 && r.broken, r);
  ok('Schild blockt Schaden', r.hpUnchanged); ok('HP über dem Kopf nach Treffer', r.hpShow);
  // Echte Tastatur über die Oberfläche
  await p.evaluate(() => { quitToMenu(); });
  await p.click('text=1 Spieler'); await p.waitForTimeout(300); await p.click('.gobtn', { force: true }); await p.waitForTimeout(2600);
  const x0 = await p.evaluate(() => G.fighters[0].x);
  await p.keyboard.down('KeyD'); await p.waitForTimeout(400);
  const kb = await p.evaluate(() => ({ inp: G.fighters[0].input.x, vx: Math.round(G.fighters[0].vx) }));
  await p.keyboard.up('KeyD');
  ok('Tastatur steuert Spieler', kb.inp === 1, kb);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok('Pause-Dialog', await p.evaluate(() => G.paused && !!document.querySelector('.modal')));
  // Editor: Rechteck ziehen, Startpunkte, Auswahl verschieben, speichern
  await p.evaluate(() => { G.pauseOpen = false; quitToMenu(); Editor.open(); }); await p.waitForTimeout(300);
  const nb = await p.evaluate(() => Editor.map.blocks.length);
  await p.mouse.move(500, 250); await p.mouse.down(); await p.mouse.move(700, 290, { steps: 5 }); await p.mouse.up();
  ok('Editor: Block gezeichnet', (await p.evaluate(() => Editor.map.blocks.length)) === nb + 1);
  await p.click('button[title="Auswählen"]'); await p.mouse.move(600, 270); await p.mouse.down(); await p.mouse.move(640, 330, { steps: 4 }); await p.mouse.up();
  ok('Editor: Auswahl verschoben', await p.evaluate(() => { const b = Editor.map.blocks[Editor.map.blocks.length - 1]; return !!Editor.sel && b.y > 280; }));
  await p.click('button[title="Speichern"]'); ok('Editor: gespeichert', await p.evaluate(() => Save.data.maps.length >= 1));
  await p.evaluate(() => Editor.close(true));
  // LAN: Host + Gerät mit 2 Spielern (SuperLAN)
  const h = await mk(), c = await mk();
  await h.evaluate(() => showLAN(16)); await h.click('button:has-text("Hosten")'); await h.waitForTimeout(700);
  const code = await h.evaluate(() => Net.code);
  await c.evaluate(() => showLAN(16)); await c.fill('input[placeholder="Raum-Code"]', code);
  await c.locator('.seg').last().locator('button:has-text("2")').click(); await c.click('button:has-text("Beitreten")'); await c.waitForTimeout(800);
  ok('SuperLAN: Gerät mit 2 Spielern beigetreten', await h.evaluate(() => Net.playerCount() === 3), await h.evaluate(() => Net.playerCount()));
  await h.click('.gobtn', { force: true }); await h.waitForTimeout(3200);
  await c.keyboard.down('KeyA'); await c.keyboard.down('ArrowRight'); await c.waitForTimeout(700); await c.keyboard.up('KeyA'); await c.keyboard.up('ArrowRight'); await c.waitForTimeout(300);
  const lan = await h.evaluate(() => G.fighters.filter(f => f.lanId != null).map(f => ({ id: f.lanId, x: Math.round(f.x) })));
  ok('SuperLAN: beide Spieler des Geräts im Spiel', lan.length === 2, lan);
  ok('Mitspieler sieht das Spiel', await c.evaluate(() => G.client && G.fighters.length === 3));
  await c.screenshot({ path: 'tests/shots/lan-client.png' });
  console.log('ERRORS', errs.length, errs.slice(0, 8));
  await b.close();
})();

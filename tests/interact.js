const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',headless:true,args:['--no-sandbox']});
  const errs=[]; const mk = async () => { const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8765/'); await p.waitForTimeout(400); return p; };
  // 1) Tastatur im Battle
  const p = await mk();
  await p.click('text=Battle'); await p.waitForTimeout(200);
  await p.screenshot({ path: 'tests/setup_click.png' });
  await p.evaluate(()=>{BS.map=0;}); await p.click('text=▶ Kampf starten'); await p.waitForTimeout(2600); await p.evaluate(()=>{G.fighters[1].ai=0; G.fighters[1].input={x:0,y:0};});
  const st = () => p.evaluate(() => { const f=G.fighters[0]; return {x:Math.round(f.x),y:Math.round(f.y),g:f.onGround,sh:f.shielding,cd:f.cd[0].toFixed(2),sk:JSON.stringify(f.skCd[0]),alive:f.alive,w:f.weapons[0].id}; });
  console.log('start', await st());
  await p.keyboard.down('KeyD'); await p.waitForTimeout(500); await p.keyboard.up('KeyD'); console.log('nach D', await st());
  await p.keyboard.down('KeyW'); await p.waitForTimeout(400); await p.keyboard.up('KeyW'); await p.waitForTimeout(120); console.log('Sprung', await st());
  await p.waitForTimeout(800);
  await p.keyboard.down('KeyS'); await p.waitForTimeout(300); console.log('Schild', await st()); await p.keyboard.up('KeyS');
  await p.keyboard.press('KeyF'); await p.waitForTimeout(50); console.log('Angriff', await st());
  await p.keyboard.press('KeyG'); await p.waitForTimeout(50); console.log('Skill', await st());
  await p.screenshot({ path: 'tests/live.png' });
  await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.screenshot({ path: 'tests/pause.png' });
  // 2) Editor per Maus
  await p.evaluate(() => { G.pauseOpen=false; quitToMenu(); Editor.open(); }); await p.waitForTimeout(300);
  await p.mouse.move(300, 300); await p.mouse.down(); await p.mouse.move(600, 340, { steps: 5 }); await p.mouse.up();
  await p.click('text=🔴 Startpunkt'); await p.mouse.click(350, 290); await p.mouse.click(550, 290);
  console.log('editor', await p.evaluate(() => ({ blocks: Editor.map.blocks.length, spawns: Editor.map.spawns.length })));
  await p.click('text=💾 Speichern'); await p.click('text=▶ Testen'); await p.waitForTimeout(1500);
  console.log('editor-test running', await p.evaluate(() => G.running && G.map.name));
  await p.screenshot({ path: 'tests/editortest.png' });
  // 3) LAN
  const h = await mk(), c = await mk();
  await h.click('text=LAN (Beta)'); await h.click('text=Spiel hosten'); await h.waitForTimeout(500);
  const code = await h.evaluate(() => Net.code); console.log('code', code);
  await c.click('text=LAN (Beta)'); await c.fill('input[placeholder="Raum-Code"]', code); await c.click('button:has-text("Beitreten")'); await c.waitForTimeout(500);
  console.log('clients', await h.evaluate(() => Object.keys(Net.clients)));
  await h.click('text=▶ LAN-Kampf starten'); await h.waitForTimeout(3000);
  await c.keyboard.down('KeyA'); await c.waitForTimeout(600); await c.keyboard.up('KeyA'); await c.keyboard.press('KeyF');
  await c.waitForTimeout(500);
  console.log('client sees', await c.evaluate(() => ({ running: G.running, client: G.client, n: G.fighters.length, names: G.fighters.map(f=>f.name+'@'+Math.round(f.x)), hud: G.mode.hudText() })));
  console.log('host lanfighter', await h.evaluate(() => G.fighters.filter(f=>f.lanId!=null).map(f=>[f.name, Math.round(f.x), f.cd[0].toFixed(2)])));
  await c.screenshot({ path: 'tests/lanclient.png' });
  console.log('ERRS', errs);
  await b.close();
})();

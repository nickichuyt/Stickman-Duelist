// Automatischer Rauchtest: lädt das Spiel, spielt alle Modi mit CPUs an, sammelt Fehler.
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',headless:true,args:['--no-sandbox']}); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(800);
  await p.screenshot({ path: 'tests/menu.png' });
  const run = async (name, code, secs) => {
    const r = await p.evaluate(({ code, secs }) => {
      try {
        eval(code);
        G.paused = false;
        const t0 = performance.now(); let steps = 0;
        for (let i = 0; i < secs * 60; i++) { if (G.paused) { G.paused = false; const o = document.querySelector('#overlay'); } stepGame(1 / 60); steps++; }
        render();
        return { ok: true, f: G.fighters.map(f => f.name + ':' + (f.alive ? Math.round(f.hp) : 'X') + '/' + f.weapons.map(w=>w.id).join('+')).join(' '), ms: Math.round(performance.now() - t0), projs: G.projs.length, hud: G.mode && G.mode.hudText ? G.mode.hudText() : '' };
      } catch (e) { return { ok: false, err: e.stack }; }
    }, { code, secs });
    console.log(name, JSON.stringify(r));
    await p.screenshot({ path: 'tests/' + name + '.png' });
  };
  const cpu = (n, mod='normal') => `startGame(new BattleMode({slots:[${Array.from({length:n},(_, i)=>`{type:'cpu',team:${i},weapon:'random',ai:${1+i%4}}`).join(',')}],map:'random',rules:makeRules({},'${mod}'),rounds:5}));`;
  await run('battle4', cpu(4), 40);
  for (const m of ['nohp','onehit','zerog','shields','double','giant','turbo']) await run('mod_'+m, cpu(4, m), 20);
  // jede Waffe einmal
  await run('allweapons', `window._w=PLAYABLE.map(w=>w.id); startGame(new BattleMode({slots:[{type:'cpu',team:0,weapon:'sword',ai:4},{type:'cpu',team:1,weapon:'bow',ai:4}],map:BATTLE_MAPS[0],rules:makeRules({},'normal'),rounds:99}));
     for(const id of _w){ for(const f of G.fighters){ if(!f.alive) reviveF(f,[800,600]); f.weapons=[WMAP[id]]; f.skCd=[{},{}]; } for(let k=0;k<90;k++){ for(const f of G.fighters){f.input.atk=true; f.skill();} stepGame(1/60);} }`, 5);
  await run('survival', `startGame(new SurvivalMode({slots:[{type:'cpu',team:0,weapon:'sword',ai:4}],arena:0,base:true}));`, 40);
  await run('survival2', `startGame(new SurvivalMode({slots:[{type:'cpu',team:0,weapon:'bazooka',ai:4},{type:'cpu',team:0,weapon:'katana',ai:4}],arena:2,base:false}));`, 30);
  await run('boss', `Save.data.level=12; startGame(new BossMode({slot:{type:'cpu',team:0,weapon:'hammer',ai:4}}));`, 40);
  for (const mg of MINIGAMES_IDS = ['soccer','metro','tetrisk','lava','king','sumo']) await run('mini_'+mg, `startGame(MINIGAMES.find(m=>m.id==='${mg}').make({slots:[0,1,2,3].map(i=>({type:'cpu',team:i,ai:3,weapon:'random'})),spiky:true}));`, 40);
  await run('octo', `startGame(new BattleMode({slots:[0,1,2,3].map(i=>({type:'cpu',team:i,ai:2,weapon:'random'})),map:HAND_MAPS[7],rules:makeRules({instantKO:false},'normal'),rounds:9}));`, 40);
  // Menüs durchklicken
  for (const fn of ['showMain()','showSetup({kind:"battle",humans:2})','showSetup({kind:"survival"})','showSetup({kind:"boss"})','showMinigames()','showSetup({kind:"mini",mini:"soccer"})','showModes()','showLAN(4)','showLAN(16)','showShop("weapons")','showShop("heads")','showShop("bgs")','showSettings()','showDaily()','showUsername()','showRecords()']) {
    await p.evaluate(c => { closeModal(); eval(c); }, fn); await p.waitForTimeout(150);
  }
  await p.screenshot({ path: 'tests/settings.png' });
  await p.evaluate(() => { closeModal(); showSetup({ kind: 'battle', humans: 1 }); }); await p.waitForTimeout(200); await p.screenshot({ path: 'tests/setup.png' });
  await p.evaluate(() => Editor.open()); await p.waitForTimeout(300); await p.screenshot({ path: 'tests/editor.png' });
  console.log('ERRORS', errs.length); errs.slice(0, 20).forEach(e => console.log(e));
  await b.close();
})();

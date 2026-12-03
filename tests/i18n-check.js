// Sprachprüfung: besucht alle Bildschirme/Dialoge/Modi in jeder Sprache und meldet Texte ohne Übersetzung.
// Aufruf: node tests/i18n-check.js [lang ...]   (Standard: en ru es zh)   – Ergebnis: tests/i18n-missing.json
const { chromium } = require('playwright-core');
const fs = require('fs');
(async () => {
  const langs = process.argv.slice(2).length ? process.argv.slice(2) : ['en', 'ru', 'es', 'zh'];
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox'] });
  const result = {}, errs = [];
  for (const lang of langs) {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
    p.on('pageerror', e => errs.push(lang + ' ' + e.message));
    await p.goto('http://localhost:8765/'); await p.waitForTimeout(700);
    await p.evaluate(l => { Save.data.settings.lang = l; setLang(l); I18N_MISSING.clear(); closeModal(); showMain(); }, lang);
    const steps = [
      'showMain()', 'showDaily()', 'showUsername()', 'showSettings()', 'showModes()', 'showRecords()', 'showShop("weapons")', 'showShop("heads")', 'showShop("bgs")',
      'showSetup({kind:"battle",humans:1})', 'showSetup({kind:"battle",humans:4})', 'showSetup({kind:"survival"})', 'Save.data.level=12; showSetup({kind:"boss"})',
      'showSetup({kind:"mod",mod:"nohp",humans:1})', 'weaponDrawer(SETUPS["battle:1"], ()=>{})', 'weaponDrawer(SETUPS["battle:1"], ()=>{}, "ranged")', 'weaponDrawer(SETUPS["battle:1"], ()=>{}, "special")',
      'hatDrawer(SETUPS["battle:1"], ()=>{})', 'colorDrawer(SETUPS["battle:1"], ()=>{}, "color")', 'colorDrawer(SETUPS["battle:1"], ()=>{}, "color2")', 'rulesDrawer(SETUPS["battle:1"], ()=>{})', 'mapDrawer(SETUPS["battle:1"], ()=>{}, BATTLE_MAPS)',
      'buyConfirm("Sense", 120, ()=>{})', 'showLAN(4)', 'showLAN(16)',
      ...[0, 1, 2, 3, 4, 5].map(i => `mgIndex=${i}; showMinigames()`), ...['soccer', 'metro', 'tetrisk', 'lava', 'king', 'sumo'].map(m => `showSetup({kind:"mini",mini:"${m}"})`),
      'showResults({title:"Spieler 1 gewinnt!", sub:"Blau: 3 · Gelb: 1", rw:{coins:30,xp:45}, again:()=>{}, againLabel:"Revanche"})',
      'Editor.open()', 'Editor.mode="select"; Editor.ui()', 'Editor.tool="arrow"; Editor.mode="draw"; Editor.ui()', 'Editor.tool="move"; Editor.ui()', 'Editor.themeDialog()', 'Editor.rename()', 'Editor.close(true); showMain()'
    ];
    for (const s of steps) { await p.evaluate(c => { try { closeModal(); eval(c); } catch (e) { console.error(e); } }, s); await p.waitForTimeout(120); }
    // Modi kurz spielen (Banner, HUD, Schadenstexte, Statusmeldungen)
    await p.evaluate(() => {
      const cpus = n => Array.from({ length: n }, (_, i) => ({ type: 'cpu', team: i, ai: 3, weapon: 'random', look: randomLook(i) }));
      const run = (mode, sec) => { startGame(mode); for (let i = 0; i < sec * 60; i++) { if (G.paused) { G.paused = false; closeModal(); } stepGame(1 / 60); render(); } };
      run(new BattleMode({ slots: cpus(4), map: 'random', rules: makeRules({}, 'normal'), rounds: 2 }), 25);
      for (const m of ['nohp', 'onehit', 'zerog', 'shields', 'double', 'giant', 'turbo']) run(new BattleMode({ slots: cpus(4), map: 'random', rules: makeRules({}, m), rounds: 2 }), 6);
      run(new SurvivalMode({ slots: [{ type: 'cpu', team: 0, ai: 4, look: randomLook(0), weapon: 'sword' }], arena: 0, base: true }), 30);
      Save.data.level = 12; run(new BossMode({ slot: { type: 'cpu', team: 0, ai: 4, look: randomLook(0), weapon: 'hammer' } }), 25);
      for (const mg of MINIGAMES) run(mg.make({ slots: cpus(4), spiky: true }), 15);
      run(new BattleMode({ slots: cpus(16), map: 'random', rules: makeRules({}, 'normal'), rounds: 1 }), 8);
      // Dialoge aus dem Spiel
      const sm = new SurvivalMode({ slots: [{ type: 'cpu', team: 0, ai: 4, look: randomLook(0) }], arena: 0, base: false }); startGame(sm); sm.wave = 3; showUpgradePick(sm);
      for (const u of SURV_UPS) tr(u.name);
      closeModal(); const bm = new BossMode({ slot: { type: 'cpu', team: 0, ai: 2, look: randomLook(0) } }); startGame(bm); showBossContinue(bm); closeModal();
      G.mode = new BattleMode({ slots: cpus(2), map: 'random', rules: makeRules({}, 'normal'), rounds: 1 }); G.running = true; G.mode.init(); togglePause(); closeModal(); G.pauseOpen = false;
      // alle Datennamen
      const all = [...WEAPONS.map(w => w.name), ...WEAPONS.flatMap(w => w.skills.map(s => s.name)), ...HATS.map(h => h.name), ...Object.values(THEMES).map(t => t.name), ...BGS.map(b => b.name),
        ...MODIFIERS.flatMap(m => [m.name, m.desc]), ...MINIGAMES.flatMap(m => [m.name, m.desc]), ...SURV_UPS.map(u => u.name), ...Object.values(Phys.presets).map(p => p.name),
        ...Object.values(SCHEMES).map(s => s.name), ...Object.values(CAT_NAMES), ...Object.values(ROLE_NAMES), ...TEAM_NAMES, ...BOSS_NAMES, ...BATTLE_MAPS.map(m => m.name), ...SURV_MAPS.map(m => m.name),
        SOCCER_MAP.name, MINI_MAPS[1].name, SUMO_MAP.name, 'Lavaflut', 'Tetrisk-Schacht', ...EDIT_TOOLS.map(t => t[2]), ...TYPES.map(t => t[2]), ...Object.values(SCHEME_SHORT),
        'Eingefroren!', 'Betäubt!', 'Geschrumpft!', 'Riesig!', 'Brennt!', 'Unberührbar!', 'Schwebt!', 'Schild zerstört!', 'K.O.!', 'RING-OUT!', 'Zerquetscht!', 'Vom Kraken geschnappt!', 'Relikte fallen!', 'Relikte zerfallen!',
        'Die Lava steigt!', 'Halte den Gipfel!', 'Rennen!', 'Unentschieden!', 'TOR für Blau!', 'Platz 1!', 'Brutalo', 'Zombie', 'Bomber', 'Krieger', 'Zombiehände'];
      all.forEach(x => tr(x));
    });
    result[lang] = [...await p.evaluate(() => [...I18N_MISSING])].sort();
    console.log(lang + ': ' + result[lang].length + ' fehlende Übersetzungen');
    await p.close();
  }
  fs.writeFileSync('tests/i18n-missing.json', JSON.stringify(result, null, 1));
  console.log('Seitenfehler:', errs.length, errs.slice(0, 5));
  await b.close();
})();

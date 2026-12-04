// Prüft das Befehlsprotokoll für den Swift/Metal-Renderer: eine JS-Attrappe wertet die Befehle aus wie Swift.
const { chromium } = require('playwright-core');
const MOCK = `
(() => {
  let cv, c;
  const col = v => { v = Math.round(v); const r = Math.floor(v / 16777216) % 256, g = Math.floor(v / 65536) % 256, b = Math.floor(v / 256) % 256, a = v % 256; return 'rgba(' + r + ',' + g + ',' + b + ',' + (a / 255) + ')'; };
  window.__stats = { frames: 0, cmds: 0, kinds: {} };
  const tex = {}; window.__stats.tex = 0;
  window.webkit = { messageHandlers: { sdTex: { postMessage(m) { const im = new Image(); im.onload = () => { tex[m.id] = im; window.__stats.tex++; }; im.src = m.data; } }, sdRender: { postMessage(a) {
    if (!cv) { cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;z-index:-1;width:100vw;height:100vh'; document.body.prepend(cv); c = cv.getContext('2d'); }
    if (cv.width !== innerWidth) { cv.width = innerWidth; cv.height = innerHeight; }
    c.setTransform(1,0,0,1,0,0); c.fillStyle = '#101024'; c.fillRect(0, 0, cv.width, cv.height);
    let i = 0; window.__stats.frames++;
    while (i < a.length) {
      const k = a[i]; window.__stats.kinds[k] = (window.__stats.kinds[k] || 0) + 1; window.__stats.cmds++;
      if (k === 0) { i += 3; }
      else if (k === 1) { const n = a[i + 2]; c.fillStyle = col(a[i + 1]); c.beginPath(); for (let j = 0; j < n; j++) c.lineTo(a[i + 3 + j * 2], a[i + 4 + j * 2]); c.fill(); i += 3 + n * 2; }
      else if (k === 2) { const n = a[i + 5]; c.strokeStyle = col(a[i + 1]); c.lineWidth = a[i + 2]; c.lineCap = c.lineJoin = a[i + 4] ? 'round' : 'butt'; c.beginPath(); for (let j = 0; j < n; j++) c.lineTo(a[i + 6 + j * 2], a[i + 7 + j * 2]); if (a[i + 3]) c.closePath(); c.stroke(); i += 6 + n * 2; }
      else if (k === 3) { c.fillStyle = col(a[i + 1]); c.beginPath(); c.arc(a[i + 2], a[i + 3], a[i + 4], 0, 7); c.fill(); i += 5; }
      else if (k === 5) { const g = c.createLinearGradient(0, a[i + 4], 0, a[i + 10]); g.addColorStop(0, col(a[i + 1])); g.addColorStop(1, col(a[i + 2])); c.fillStyle = g; c.beginPath(); for (let j = 0; j < 4; j++) c.lineTo(a[i + 3 + j * 2], a[i + 4 + j * 2]); c.fill(); i += 11; }
      else if (k === 6) {   // Viereck mit Bild: affine Abbildung Texturpixel → Bildschirm, Kacheln per Muster
        const im = tex[a[i + 1]];
        if (im) {
          const W = im.width, H = im.height, P = j => [a[i + 3 + j * 4], a[i + 4 + j * 4], a[i + 5 + j * 4], a[i + 6 + j * 4]];
          const p0 = P(0), p1 = P(1), p3 = P(3), du = (p1[2] - p0[2]) * W || 1, dv = (p3[3] - p0[3]) * H || 1;
          const A = (p1[0] - p0[0]) / du, B = (p1[1] - p0[1]) / du, Cc = (p3[0] - p0[0]) / dv, D = (p3[1] - p0[1]) / dv;
          const pat = c.createPattern(im, 'repeat'); pat.setTransform(new DOMMatrix([A, B, Cc, D, p0[0] - A * p0[2] * W - Cc * p0[3] * H, p0[1] - B * p0[2] * W - D * p0[3] * H]));
          c.globalAlpha = a[i + 2]; c.fillStyle = pat; c.beginPath(); for (let j = 0; j < 4; j++) c.lineTo(P(j)[0], P(j)[1]); c.fill(); c.globalAlpha = 1;
        }
        i += 19;
      }
      else { throw new Error('Unbekannter Befehl ' + k + ' an Position ' + i); }
    }
  } } } };
})();`;
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox'] });
  const errs = [];
  for (const mode of ['canvas', 'native']) {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
    p.on('pageerror', e => errs.push(mode + ' ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(mode + ' ' + m.text()); });
    if (mode === 'native') await p.addInitScript(MOCK);
    await p.goto('http://localhost:8765/'); await p.waitForTimeout(800);
    const shots = [['menu', 'closeModal(); showMain()'], ['fight', 'closeModal(); startGame(new BattleMode({ slots: [0,1,2,3].map(i => ({ type: "cpu", team: i, ai: 3, weapon: ["katana","bazooka","shuriken","scythe"][i], look: randomLook(i) })), map: HAND_MAPS[7], rules: makeRules({instantKO:false}, "normal"), rounds: 9 })); G.mode.countdown = 0;'], ['editor', 'G.running=false; Editor.open()']];
    for (const [n, code] of shots) {
      await p.evaluate(c => { Math.random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(); eval(c); }, code);
      await p.waitForTimeout(n === 'fight' ? 4000 : 1200);
      if (n === 'fight') await p.evaluate(() => { G.paused = true; });
      await p.waitForTimeout(300);
      await p.screenshot({ path: `tests/shots/native-${mode}-${n}.png` });
      if (n === 'fight') await p.evaluate(() => { G.paused = false; });
    }
    if (mode === 'native') console.log('Statistik:', JSON.stringify(await p.evaluate(() => ({ ...window.__stats, perFrame: Math.round(window.__stats.cmds / window.__stats.frames), nativeClass: document.documentElement.classList.contains('native') }))));
    await p.close();
  }
  console.log('Fehler:', errs.length, errs.slice(0, 5));
  await b.close();
})();

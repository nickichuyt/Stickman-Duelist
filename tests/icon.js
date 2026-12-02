// Rendert das App-Icon (1024x1024) mit der Grafik-Engine des Spiels.
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox'] });
  const p = await b.newPage();
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(400);
  const data = await p.evaluate(() => {
    const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, S, S); g.addColorStop(0, '#2a3570'); g.addColorStop(1, '#0d0f1a');
    c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, S, S, 200); c.fill();
    c.fillStyle = '#ffd34b33'; c.beginPath(); c.arc(S / 2, S * .45, 330, 0, TAU); c.fill();
    c.fillStyle = '#4b5b6a'; c.fillRect(150, 770, 724, 60); c.fillStyle = '#7ed957'; c.fillRect(150, 770, 724, 16);
    G.rules = {}; G.time = 0;
    const mk = (x, col, dir, w, ang) => { const f = new Fighter({ x, y: 0, color: col, weapons: [w], team: 0 }); f.onGround = true; f.dir = dir; f.wAng[0] = ang; f.vx = 0; f.pose(); for (const q of f.pts) { q.x = q.tx; q.y = q.ty; } return f; };
    c.save(); c.translate(S / 2, 580); c.scale(5.2, 5.2);
    drawFighter(c, mk(-45, '#3fa9ff', 1, 'katana', -1.1));
    drawFighter(c, mk(45, '#ff4b5c', -1, 'lasersword', Math.PI + 1.0));
    c.restore();
    return cv.toDataURL('image/png').split(',')[1];
  });
  require('fs').writeFileSync('src-tauri/app-icon.png', Buffer.from(data, 'base64'));
  await b.close();
})();

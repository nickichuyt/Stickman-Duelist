'use strict';
/* ===== CPU-Gegner ===== */
function incoming(f) {
  for (const p of G.projs) {
    if (p.team === f.team) continue;
    const dx = f.x - p.x, dy = f.y - 20 - p.y, d = Math.hypot(dx, dy);
    if (d < 230 && (dx * p.vx + dy * p.vy) > 0) return true;
  }
  for (const o of G.fighters) if (o.alive && o.team !== f.team && (o.swing[0] || o.swing[1]) && Math.hypot(o.x - f.x, o.y - f.y) < 130 * o.s) return true;
  return false;
}
function aiThink(f, dt) {
  const inp = f.input; inp.x = 0; inp.y = 0; inp.atk = false; inp.skl = false; inp.flick = null;
  f.aimOverride = null;
  const M = G.mode; if (M && M.countdown > 0) return;
  const lv = clamp(f.ai, 1, 4);
  f.aiT = (f.aiT || 0) - dt; f.aiShield = (f.aiShield || 0) - dt;
  let goal = M && M.aiGoal ? M.aiGoal(f) : null;
  if (!goal) {
    if (!f.aiTgt || !f.aiTgt.alive || f.aiT <= 0) { f.aiTgt = nearestEnemy(f, 99999); f.aiT = .7 + Math.random() * .6; }
    const t = f.aiTgt; if (t) goal = { x: t.x, y: t.y, f: t };
  }
  if (!goal) {
    const pl = nearestPlatform(f.x, f.y); if (pl && Math.abs(pl.x - f.x) > 30) inp.x = Math.sign(pl.x - f.x);
    return;
  }
  if (goal.aim != null) f.aimOverride = goal.aim;
  const w = f.weapons[0], melee = w.attack.t === 'melee';
  const range = goal.range || (melee ? w.attack.reach * f.s + 28 : (w.attack.t === 'beam' ? 480 : 420));
  const dx = goal.x - f.x, dy = goal.y - f.y, adx = Math.abs(dx);
  const zg = G.rules.zeroG;
  if (zg) {
    inp.x = clamp(dx / 150, -1, 1) * (adx > range * .6 ? 1 : -.3);
    inp.y = clamp(dy / 150, -1, 1);
    if (f.y < 120) inp.y = 1; if (f.y > G.map.h - 160) inp.y = -1; if (f.x < 140) inp.x = 1; if (f.x > G.map.w - 140) inp.x = -1;
  } else {
    let mx = 0;
    if (goal.exact) { if (adx > 14) mx = Math.sign(dx); }
    else if (adx > range * .75) mx = Math.sign(dx);
    else if (!melee && adx < range * .35) mx = -Math.sign(dx);
    else if (melee && adx < 25 && Math.abs(dy) > 70) mx = Math.sign(dx) || 1;
    const bot = f.y + 36 * f.s;
    if (mx !== 0 && f.onGround) {
      const ahead = f.x + mx * (24 * f.s + 34), gb = groundBelow(ahead, bot - 4, 360);
      if (!gb || gb.danger) {
        const g2 = groundBelow(f.x + mx * 280, bot - 200, 450);
        if (g2 && !g2.danger && goal.y < f.y + 150 && lv >= 2) f.aiWantJump = Math.abs(dy) > 80 ? 1 : .7;
        else mx = 0;
      }
    }
    if (mx !== 0 && f.onGround && solidAt(f.x + mx * (20 * f.s + 18), f.y)) f.aiWantJump = .8;
    if (f.onGround && dy < -90 && adx < 320 && Math.random() < dt * 3) f.aiWantJump = clamp(-dy / 320, .35, 1);
    if (M && M.aiExtra) { const r = M.aiExtra(f, mx); if (r != null) mx = r; }
    if (!f.onGround) {
      const gb = groundBelow(f.x, bot, 1300);
      if (!gb || gb.danger) {
        const p = nearestPlatform(f.x, f.y);
        if (p) { mx = Math.sign(p.x - f.x) || mx; if (f.vy > -60 && f.airJumps > 0) f.aiWantJump = .1; }
      }
    }
    inp.x = mx;
    f.aiCool = (f.aiCool || 0) - dt;
    if (f.aiWantJump > 0 && (f.onGround || f.airJumps > 0) && !f.aiJumping && f.aiCool <= 0) { f.aiJumping = f.onGround ? f.aiWantJump * .6 + .03 : .03; }
    f.aiWantJump = 0;
    if (f.aiJumping > 0) { inp.y = -1; f.aiJumping -= dt; if (f.aiJumping <= 0) { f.aiJumping = 0; f.aiCool = .12; } }
  }
  const react = [0, .15, .35, .6, .85][lv];
  if (f.aiShield > 0) { inp.y = 1; inp.x = 0; }
  else if (G.rules.shield && !zg && f.onGround && f.shieldE > 35 && !f.isBoss && incoming(f) && Math.random() < react * dt * 10) f.aiShield = .3 + Math.random() * .3;
  const d = Math.hypot(dx, dy);
  if (goal.f || goal.atk) {
    const vOk = melee ? Math.abs(dy) < 95 * f.s + 40 : true;
    if ((d < range * 1.15 && vOk && Math.random() < [0, .25, .5, .8, 1][lv] * dt * 12) || (goal.atk && d < range)) inp.atk = true;
    if (d < 520 && Math.random() < [0, .05, .12, .25, .4][lv] * dt * 3) inp.skl = true;
  }
}

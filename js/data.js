'use strict';
/* ===== Waffen, Hüte, Themes, Arenen ===== */
const C = { R: '#ff4b4b', B: '#4b8bff', L: '#b14bff', G: '#4bdc6a', Y: '#ffd34b' };
const PR = o => Object.assign({ spd: 750, dmg: 8, knock: 220, g: 0, r: 5, shape: 'dot', life: 1.6, n: 1, spread: 0 }, o);
const MEL = (reach, dmg, knock, cd, o) => Object.assign({ t: 'melee', reach, dmg, knock, cd, arc: 2.4, dur: .2 }, o || {});
const SHO = (cd, proj, o) => Object.assign({ t: 'shoot', cd, proj }, o || {});
const SK = (c, role, name, cd, act) => ({ c, role, name, cd, act });
const WEAPONS = [];
function wpn(id, name, cat, look, color, attack, skills, price) { WEAPONS.push({ id, name, cat, look, color, attack, skills, price: price == null ? 0 : price }); }

/* --- Nahkampf (23) --- */
wpn('sword', 'Schwert', 'melee', 'blade', '#dfe6ee', MEL(70, 12, 320, .38), [SK(C.R, 'Burst', 'Wirbelhieb', 4, { k: 'aoe', r: 110, dmg: 18, knock: 520 })]);
wpn('dualsaber', 'Doppelsäbel', 'melee', 'dblade', '#4cf', MEL(75, 9, 260, .26, { arc: 3.4 }), [SK(C.R, 'Burst', 'Säbelwirbel', 5, { k: 'aoe', r: 120, dmg: 14, knock: 450 }), SK(C.L, 'Mobility', 'Klingensprint', 4, { k: 'dash', spd: 1100, dmg: 14, dur: .22 })]);
wpn('katana', 'Katana', 'melee', 'katana', '#eef', MEL(80, 13, 300, .34), [SK(C.L, 'Mobility', 'Iai-Dash', 3.5, { k: 'dash', spd: 1300, dmg: 22, dur: .18 })]);
wpn('rapier', 'Rapier', 'melee', 'rapier', '#cce', MEL(92, 8, 200, .2, { arc: .5, dur: .13 }), [SK(C.Y, 'Pierce', 'Ausfall', 3, { k: 'dash', spd: 900, dmg: 16, dur: .15 }), SK(C.B, 'Stun', 'Entwaffnen', 6, { k: 'proj', p: PR({ spd: 900, dmg: 4, shape: 'wave', r: 12, color: '#9cf', st: ['stun', 1.2], life: .35 }) })], 60);
wpn('scythe', 'Sense', 'melee', 'scythe', '#b8f', MEL(95, 14, 380, .5, { arc: 3 }), [SK(C.L, 'Control', 'Seelenzug', 5, { k: 'pull', r: 380, force: 900 }), SK(C.R, 'AoE', 'Todeskreis', 7, { k: 'aoe', r: 150, dmg: 22, knock: 600 })], 120);
wpn('axe', 'Axt', 'melee', 'axe', '#ccc', MEL(70, 16, 420, .55), [SK(C.R, 'Burst', 'Axtwurf', 4, { k: 'proj', p: PR({ spd: 800, dmg: 20, knock: 500, g: .6, shape: 'axe', r: 10, spin: 1 }) })]);
wpn('hammer', 'Hammer', 'melee', 'hammer', '#999', MEL(75, 18, 600, .7), [SK(C.R, 'AoE', 'Erdbeben', 6, { k: 'slam', r: 200, dmg: 20, knock: 650, st: ['stun', .8] })]);
wpn('spear', 'Speer', 'melee', 'spear', '#da7', MEL(110, 11, 320, .42, { arc: .5, dur: .16 }), [SK(C.R, 'Poke', 'Speerwurf', 3.5, { k: 'proj', p: PR({ spd: 1100, dmg: 16, knock: 400, g: .3, shape: 'spear', r: 6 }) })], 40);
wpn('lance', 'Lanze', 'melee', 'lance', '#ccd', MEL(120, 13, 450, .6, { arc: .3, dur: .2 }), [SK(C.L, 'Mobility', 'Ansturm', 4, { k: 'dash', spd: 1200, dmg: 24, dur: .3 })], 80);
wpn('staff', 'Kampfstab', 'melee', 'staff', '#a76', MEL(95, 9, 380, .32, { arc: 3.6 }), [SK(C.Y, 'Mobility', 'Stabsprung', 3, { k: 'leap', v: 1100 }), SK(C.B, 'Stun', 'Fegen', 5, { k: 'aoe', r: 120, dmg: 8, knock: 300, st: ['stun', .7] })]);
wpn('dagger', 'Dolch', 'melee', 'dagger', '#ccc', MEL(45, 7, 150, .16, { arc: 1.5, dur: .1 }), [SK(C.L, 'Mobility', 'Schattenschritt', 3, { k: 'tele' }), SK(C.R, 'Poke', 'Dolchwurf', 2.5, { k: 'proj', p: PR({ spd: 1000, dmg: 10, shape: 'kunai', n: 3, spread: .2 }) })]);
wpn('nunchucks', 'Nunchakus', 'melee', 'nunchuck', '#666', MEL(60, 6, 180, .12, { arc: 4, dur: .1 }), [SK(C.R, 'Burst', 'Wirbelsturm', 5, { k: 'aoe', r: 100, dmg: 12, knock: 380, multi: 4 })], 50);
wpn('boxing', 'Boxhandschuhe', 'melee', 'glove', '#e33', MEL(40, 9, 520, .3, { arc: .4, dur: .12 }), [SK(C.R, 'Burst', 'Uppercut', 3.5, { k: 'aoe', r: 75, dmg: 14, knock: 900, up: 1 })]);
wpn('gauntlet', 'Panzerfaust', 'melee', 'gauntlet', '#aab', MEL(45, 12, 600, .42, { arc: .4, dur: .14 }), [SK(C.Y, 'Burst', 'Raketenfaust', 4, { k: 'proj', p: PR({ spd: 900, dmg: 16, knock: 700, shape: 'fist', r: 10 }) }), SK(C.B, 'Stun', 'Schockwelle', 6, { k: 'aoe', r: 130, dmg: 6, knock: 200, st: ['stun', 1.2] })], 100);
wpn('shieldw', 'Schild', 'melee', 'shield', '#48c', MEL(40, 8, 700, .45, { arc: .4 }), [SK(C.B, 'Untouchable', 'Bollwerk', 8, { k: 'self', st: 'untouch', d: 2.5 }), SK(C.R, 'Burst', 'Schildwurf', 4, { k: 'proj', p: PR({ spd: 800, dmg: 14, knock: 600, shape: 'disc', r: 12, ret: .5, pierce: 3, life: 2.5 }) })], 80);
wpn('saw', 'Kreissäge', 'melee', 'saw', '#ccc', MEL(55, 4, 120, .08, { arc: .2, dur: .08 }), [SK(C.R, 'Spread', 'Sägeblatt', 4, { k: 'proj', p: PR({ spd: 600, dmg: 18, shape: 'saw', r: 14, bounce: 4, life: 3 }) })], 120);
wpn('pickaxe', 'Spitzhacke', 'melee', 'pick', '#889', MEL(75, 15, 480, .55), [SK(C.R, 'AoE', 'Felsbrecher', 6, { k: 'slam', r: 230, dmg: 22, knock: 700 })], 60);
wpn('flail', 'Morgenstern', 'melee', 'flail', '#777', MEL(100, 15, 550, .6, { arc: 3.4, dur: .3 }), [SK(C.R, 'AoE', 'Kettensturm', 6, { k: 'aoe', r: 150, dmg: 16, knock: 600 })], 90);
wpn('lasersword', 'Laserschwert', 'melee', 'lsword', '#f33', MEL(85, 13, 330, .3), [SK(C.B, 'Control', 'Machtstoß', 5, { k: 'push', r: 320, force: 1000, dmg: 6 }), SK(C.R, 'Burst', 'Laserwurf', 4, { k: 'proj', p: PR({ spd: 800, dmg: 16, shape: 'lsaber', r: 10, ret: .45, pierce: 2, spin: 1, life: 2.5 }) })], 200);
wpn('yoyo', 'Jo-Jo', 'melee', 'yoyo', '#f6c', MEL(130, 7, 260, .35, { arc: .3, dur: .25 }), [SK(C.B, 'Control', 'Fesselschnur', 5, { k: 'proj', p: PR({ spd: 900, dmg: 6, shape: 'ball', r: 9, color: '#f6c', hook: 1, life: .5 }) })], 70);
wpn('boots', 'Kampfstiefel', 'melee', 'boot', '#842', MEL(50, 10, 450, .35), [SK(C.Y, 'Mobility', 'Raketensprung', 2.5, { k: 'leap', v: 1250 }), SK(C.R, 'AoE', 'Stampfer', 5, { k: 'slam', r: 150, dmg: 16, knock: 500 })], 40);
wpn('icecream', 'Eiscreme', 'melee', 'icecream', '#fbd', MEL(55, 8, 250, .3), [SK(C.B, 'Freeze', 'Gefrierkugel', 5, { k: 'proj', p: PR({ spd: 650, dmg: 6, shape: 'scoop', r: 10, g: .6, st: ['freeze', 1.8] }) })], 60);
wpn('lollipop', 'Lolli', 'melee', 'lollipop', '#f5a', MEL(70, 9, 300, .32), [SK(C.B, 'Stun', 'Zuckerschock', 5, { k: 'aoe', r: 120, dmg: 6, knock: 200, st: ['stun', 1.3] }), SK(C.G, 'Heal', 'Naschen', 9, { k: 'heal', amt: 25 })], 50);

/* --- Fernkampf (21) --- */
wpn('bow', 'Bogen', 'ranged', 'bow', '#a75', SHO(.6, PR({ spd: 1000, dmg: 11, knock: 260, g: .35, shape: 'arrow', r: 4 })), [SK(C.R, 'Spread', 'Pfeilhagel', 5, { k: 'rain', p: PR({ spd: 500, dmg: 9, g: 1, shape: 'arrow', r: 4 }), n: 7 }), SK(C.Y, 'Pierce', 'Durchschuss', 4, { k: 'proj', p: PR({ spd: 1500, dmg: 18, shape: 'arrow', pierce: 3, r: 5 }) })]);
wpn('crossbow', 'Armbrust', 'ranged', 'crossbow', '#864', SHO(.8, PR({ spd: 1300, dmg: 15, knock: 360, g: .15, shape: 'bolt' })), [SK(C.R, 'Spread', 'Fächerbolzen', 5, { k: 'proj', p: PR({ spd: 1200, dmg: 10, shape: 'bolt', n: 5, spread: .5 }) })], 40);
wpn('sniper', 'Scharfschützengewehr', 'ranged', 'rifle', '#556', SHO(1.4, PR({ spd: 2400, dmg: 22, knock: 450, shape: 'bullet', r: 3, pierce: 1 })), [SK(C.B, 'Stun', 'Betäubungsschuss', 6, { k: 'proj', p: PR({ spd: 2400, dmg: 10, shape: 'bullet', st: ['stun', 1.5] }) })], 150);
wpn('gun', 'Pistole', 'ranged', 'pistol', '#555', SHO(.28, PR({ spd: 1300, dmg: 6, knock: 140, shape: 'bullet', r: 3 })), [SK(C.R, 'Spread', 'Schrotladung', 4, { k: 'proj', p: PR({ spd: 1200, dmg: 6, shape: 'bullet', n: 6, spread: .6, life: .45 }) })]);
wpn('plasma', 'Plasmapistolen', 'ranged', 'plasma', '#4fd', SHO(.22, PR({ spd: 1000, dmg: 5, knock: 120, shape: 'plasma', r: 6, color: '#4fd' })), [SK(C.R, 'Burst', 'Plasmaladung', 5, { k: 'proj', p: PR({ spd: 700, dmg: 24, knock: 500, shape: 'plasma', r: 16, color: '#4fd', boom: 90 }) })], 130);
wpn('bazooka', 'Bazooka', 'ranged', 'tube', '#575', SHO(1.3, PR({ spd: 700, dmg: 18, knock: 200, shape: 'missile', r: 8, boom: 120 })), [SK(C.R, 'Homing', 'Bananenrakete', 6, { k: 'proj', p: PR({ spd: 500, dmg: 16, shape: 'banana', r: 9, homing: 4, boom: 130, life: 4 }) })], 120);
wpn('armcannon', 'Armkanone', 'ranged', 'cannon', '#5af', SHO(.9, PR({ spd: 900, dmg: 12, knock: 400, shape: 'plasma', r: 9, color: '#5af' })), [SK(C.R, 'Burst', 'Ladeschuss', 5, { k: 'proj', p: PR({ spd: 900, dmg: 28, knock: 800, shape: 'plasma', r: 18, color: '#5af', pierce: 2 }) })], 150);
wpn('bomb', 'Bombe', 'ranged', 'bomb', '#222', SHO(1.1, PR({ spd: 600, dmg: 22, knock: 0, g: 1, shape: 'bomb', r: 10, boom: 110, fuse: 1.2, bounce: 3, life: 3 })), [SK(C.R, 'AoE', 'Clusterbombe', 6, { k: 'proj', p: PR({ spd: 600, dmg: 14, g: 1, shape: 'bomb', r: 8, boom: 80, fuse: 1, bounce: 2, n: 3, spread: .5, life: 3 }) })]);
wpn('boomerang', 'Bumerang', 'ranged', 'boomerang', '#c94', SHO(.7, PR({ spd: 900, dmg: 10, knock: 300, shape: 'boomerang', r: 10, ret: .45, pierce: 9, life: 3, spin: 1 })), [SK(C.L, 'Control', 'Doppelbumerang', 5, { k: 'proj', p: PR({ spd: 900, dmg: 10, shape: 'boomerang', r: 10, ret: .5, pierce: 9, n: 2, spread: .6, life: 3, spin: 1 }) })], 40);
wpn('shuriken', 'Shuriken', 'ranged', 'star', '#bbb', SHO(.35, PR({ spd: 1100, dmg: 6, knock: 120, shape: 'star', r: 7, spin: 1 })), [SK(C.R, 'Spread', 'Sternenregen', 5, { k: 'proj', p: PR({ spd: 1000, dmg: 6, shape: 'star', r: 7, n: 8, spread: TAU, spin: 1 }) })]);
wpn('kunai', 'Kunai', 'ranged', 'kunai', '#aaa', SHO(.4, PR({ spd: 1200, dmg: 8, knock: 160, shape: 'kunai', g: .1 })), [SK(C.L, 'Mobility', 'Kunai-Teleport', 4, { k: 'proj', p: PR({ spd: 1100, dmg: 8, shape: 'kunai', teleOwner: 1 }) })], 60);
wpn('blades', 'Wurfklingen', 'ranged', 'blades', '#ddd', SHO(.45, PR({ spd: 900, dmg: 7, shape: 'blade', n: 2, spread: .15, bounce: 1, spin: 1 })), [SK(C.R, 'Spread', 'Klingenkreis', 6, { k: 'proj', p: PR({ spd: 700, dmg: 8, shape: 'blade', n: 10, spread: TAU, spin: 1 }) })], 70);
wpn('cards', 'Spielkarten', 'ranged', 'cards', '#fff', SHO(.4, PR({ spd: 1000, dmg: 5, shape: 'card', n: 3, spread: .3 })), [SK(C.L, 'Status', 'Joker', 6, { k: 'proj', p: PR({ spd: 800, dmg: 8, shape: 'card', r: 9, st: ['rand', 2.5] }) })], 80);
wpn('slingshot', 'Schleuder', 'ranged', 'slingshot', '#a63', SHO(.5, PR({ spd: 950, dmg: 8, knock: 300, g: .8, shape: 'rock', r: 6 })), [SK(C.B, 'Stun', 'Kopfnuss', 5, { k: 'proj', p: PR({ spd: 1000, dmg: 10, g: .5, shape: 'rock', r: 9, st: ['stun', 1.2] }) })], 20);
wpn('snowball', 'Schneeball', 'ranged', 'snowball', '#eef', SHO(.5, PR({ spd: 850, dmg: 5, knock: 200, g: .8, shape: 'snow', r: 8 })), [SK(C.B, 'Freeze', 'Eisblock', 6, { k: 'proj', p: PR({ spd: 800, dmg: 6, g: .5, shape: 'snow', r: 14, st: ['freeze', 2] }) })]);
wpn('thunderbolt', 'Donnerkeil', 'ranged', 'bolt', '#ff4', SHO(.7, PR({ spd: 1400, dmg: 9, knock: 250, shape: 'lightning', r: 6, color: '#ff4', st: ['stun', .3] })), [SK(C.Y, 'AoE', 'Gewitter', 7, { k: 'summon', what: 'cloud' })], 140);
wpn('fan', 'Fächer', 'ranged', 'fan', '#f8a', SHO(.6, PR({ spd: 900, dmg: 3, knock: 500, shape: 'wind', r: 16, life: .45, pierce: 9 })), [SK(C.B, 'Control', 'Orkan', 5, { k: 'push', r: 420, force: 1300, dmg: 5 })], 50);
wpn('flashlight', 'Taschenlampe', 'ranged', 'torch', '#ffa', { t: 'beam', cd: .9, dmg: 7, knock: 150, len: 600, st: ['slow', 1] }, [SK(C.B, 'Stun', 'Blendlicht', 6, { k: 'aoe', r: 220, dmg: 0, knock: 100, st: ['stun', 1.4] })], 60);
wpn('laptop', 'Laptop', 'ranged', 'laptop', '#8ac', SHO(.5, PR({ spd: 850, dmg: 6, shape: 'code', r: 7, color: '#3f6', homing: 1.5 })), [SK(C.L, 'Summon', 'Drohne', 8, { k: 'summon', what: 'turret' }), SK(C.B, 'Size', 'Schrumpf.exe', 6, { k: 'proj', p: PR({ spd: 800, dmg: 4, shape: 'code', r: 9, color: '#3f6', st: ['shrink', 5] }) })], 160);
wpn('shell', 'Panzer-Muschel', 'ranged', 'shell', '#2b5', SHO(.9, PR({ spd: 700, dmg: 12, knock: 350, shape: 'shell', r: 11, bounce: 5, life: 4, g: 1 })), [SK(C.R, 'Homing', 'Stachelpanzer', 7, { k: 'proj', p: PR({ spd: 550, dmg: 20, shape: 'shell', r: 13, color: '#36f', homing: 3, life: 4, boom: 100 }) })], 90);
wpn('football', 'Football', 'ranged', 'football', '#a52', SHO(.7, PR({ spd: 950, dmg: 9, knock: 420, g: .7, shape: 'football', r: 9, bounce: 2 })), [SK(C.R, 'Burst', 'Weitwurf', 5, { k: 'proj', p: PR({ spd: 1300, dmg: 16, knock: 800, g: .4, shape: 'football', r: 11 }) })], 30);

/* --- Spezial / Hybrid (23) --- */
wpn('portalgun', 'Portalkanone', 'special', 'portal', '#f80', SHO(.6, PR({ spd: 1100, dmg: 5, shape: 'orb', color: '#f80', r: 7 })), [SK(C.L, 'Mobility', 'Portal', 6, { k: 'summon', what: 'portal' }), SK(C.B, 'Control', 'Portalfalle', 8, { k: 'proj', p: PR({ spd: 900, dmg: 4, shape: 'orb', r: 10, color: '#38f', portalHit: 1 }) })], 180);
wpn('magnet', 'Magnet', 'special', 'magnet', '#e33', SHO(.6, PR({ spd: 900, dmg: 6, shape: 'bolt', color: '#ccc' })), [SK(C.B, 'Control', 'Anziehung', 4, { k: 'pull', r: 500, force: 1000 }), SK(C.R, 'Control', 'Abstoßung', 4, { k: 'push', r: 350, force: 1100, dmg: 4 })], 110);
wpn('grapple', 'Enterhaken', 'special', 'hook', '#777', MEL(60, 8, 250, .35), [SK(C.L, 'Mobility', 'Enterhaken', 3, { k: 'proj', p: PR({ spd: 1400, dmg: 6, shape: 'hook', r: 7, hook: 2, life: .5 }) }), SK(C.B, 'Control', 'Heranziehen', 4, { k: 'proj', p: PR({ spd: 1400, dmg: 6, shape: 'hook', r: 7, hook: 1, life: .5 }) })], 90);
wpn('guitar', 'Gitarre', 'special', 'guitar', '#c33', MEL(70, 13, 450, .45), [SK(C.Y, 'Spread', 'Power-Akkord', 5, { k: 'proj', p: PR({ spd: 700, dmg: 9, shape: 'note', r: 9, n: 5, spread: .8, color: '#ff4' }) }), SK(C.B, 'Stun', 'Feedback', 7, { k: 'aoe', r: 180, dmg: 6, knock: 300, st: ['stun', 1] })], 100);
wpn('harp', 'Harfe', 'special', 'harp', '#fc6', SHO(.5, PR({ spd: 700, dmg: 6, shape: 'note', r: 8, homing: 2.5, color: '#fc6' })), [SK(C.G, 'Heal', 'Heilende Melodie', 8, { k: 'heal', amt: 30, team: 1 }), SK(C.B, 'Stun', 'Schlaflied', 7, { k: 'proj', p: PR({ spd: 600, dmg: 2, shape: 'note', r: 12, color: '#acf', st: ['stun', 2] }) })], 150);
wpn('paintbrush', 'Pinsel', 'special', 'brush', '#36f', MEL(65, 9, 300, .3), [SK(C.L, 'Summon', 'Farbmine', 5, { k: 'summon', what: 'mine' }), SK(C.B, 'Control', 'Farbwelle', 5, { k: 'proj', p: PR({ spd: 800, dmg: 6, shape: 'wave', r: 16, color: '#f3a', st: ['slow', 2], pierce: 9, life: .6 }) })], 80);
wpn('atom', 'Atom', 'special', 'atom', '#6ef', SHO(.6, PR({ spd: 800, dmg: 7, shape: 'orb', r: 6, color: '#6ef', homing: 1 })), [SK(C.L, 'Control', 'Schwarzes Loch', 8, { k: 'summon', what: 'hole' }), SK(C.R, 'AoE', 'Kernspaltung', 7, { k: 'aoe', r: 160, dmg: 20, knock: 650 })], 220);
wpn('potion', 'Trank', 'special', 'potion', '#7f4', SHO(.8, PR({ spd: 650, dmg: 10, g: 1, shape: 'potion', r: 8, boom: 70, st: ['slow', 2], color: '#7f4' })), [SK(C.G, 'Heal', 'Heiltrank', 8, { k: 'heal', amt: 35 }), SK(C.B, 'Size', 'Wachstumstrank', 9, { k: 'self', st: 'grow', d: 6 })], 90);
wpn('scepter', 'Zepter', 'special', 'scepter', '#fd4', SHO(.55, PR({ spd: 900, dmg: 8, shape: 'orb', r: 7, color: '#fd4' })), [SK(C.B, 'Size', 'Schrumpfzauber', 6, { k: 'proj', p: PR({ spd: 900, dmg: 3, shape: 'orb', r: 10, color: '#f6f', st: ['shrink', 5] }) }), SK(C.L, 'Summon', 'Diener', 9, { k: 'summon', what: 'minion', n: 2 })], 170);
wpn('trident', 'Dreizack', 'special', 'trident', '#3cc', MEL(105, 12, 380, .45, { arc: .5 }), [SK(C.R, 'Spread', 'Dreifachwurf', 5, { k: 'proj', p: PR({ spd: 1000, dmg: 11, shape: 'spear', n: 3, spread: .3, g: .3 }) }), SK(C.B, 'Control', 'Flutwelle', 7, { k: 'push', r: 400, force: 1000, dmg: 8 })], 120);
wpn('anchor', 'Anker', 'special', 'anchor', '#667', MEL(85, 17, 650, .75), [SK(C.R, 'Control', 'Ankerwurf', 5, { k: 'proj', p: PR({ spd: 900, dmg: 14, shape: 'anchor', r: 12, g: .6, hook: 1 }) })], 100);
wpn('battleaxe', 'Streitaxt', 'special', 'baxe', '#aaa', MEL(90, 20, 600, .8, { arc: 3 }), [SK(C.R, 'Burst', 'Berserker', 8, { k: 'self', st: 'haste', d: 4 }), SK(C.R, 'AoE', 'Spalter', 6, { k: 'slam', r: 200, dmg: 24, knock: 700 })], 150);
wpn('hoverboard', 'Hoverboard', 'special', 'board', '#3af', MEL(60, 10, 450, .4), [SK(C.Y, 'Mobility', 'Kickflip', 3, { k: 'dash', spd: 1200, dmg: 14, dur: .3 }), SK(C.Y, 'Mobility', 'Schweben', 6, { k: 'self', st: 'float', d: 3 })], 130);
wpn('lightwheels', 'Lichtreifen', 'special', 'wheel', '#0ff', SHO(.6, PR({ spd: 800, dmg: 9, shape: 'ring', r: 11, color: '#0ff', bounce: 3, g: 1, life: 3, spin: 1 })), [SK(C.Y, 'Mobility', 'Lichtspur', 4, { k: 'dash', spd: 1400, dmg: 18, dur: .25 })], 120);
wpn('lantern', 'Laterne', 'special', 'lantern', '#fa3', SHO(.7, PR({ spd: 650, dmg: 8, shape: 'fireball', r: 9, color: '#fa3', st: ['burn', 2] })), [SK(C.L, 'Summon', 'Irrlichter', 7, { k: 'proj', p: PR({ spd: 350, dmg: 8, shape: 'wisp', r: 8, color: '#aef', homing: 4, n: 3, spread: 1.2, life: 4 }) })], 90);
wpn('snowflake', 'Schneeflocke', 'special', 'flake', '#bef', SHO(.45, PR({ spd: 850, dmg: 5, shape: 'ice', r: 6, st: ['slow', 1.5], color: '#bef' })), [SK(C.B, 'Freeze', 'Blizzard', 7, { k: 'aoe', r: 180, dmg: 6, knock: 200, st: ['freeze', 1.8] })], 110);
wpn('soap', 'Seife', 'special', 'soap', '#ccf', SHO(.5, PR({ spd: 400, dmg: 4, shape: 'bubble', r: 12, life: 2.5, g: -.05, color: '#bdf' })), [SK(C.B, 'Control', 'Riesenblase', 7, { k: 'proj', p: PR({ spd: 300, dmg: 4, shape: 'bubble', r: 24, life: 3, trap: 1, color: '#bdf' }) }), SK(C.Y, 'Mobility', 'Rutschpartie', 4, { k: 'dash', spd: 1000, dmg: 8, dur: .35 })], 60);
wpn('spring', 'Sprungfeder', 'special', 'spring', '#ccc', MEL(55, 8, 700, .45, { arc: .4 }), [SK(C.Y, 'Mobility', 'Superfeder', 3, { k: 'leap', v: 1400 }), SK(C.L, 'Summon', 'Federfalle', 6, { k: 'summon', what: 'springtrap' })], 50);
wpn('umbrella', 'Regenschirm', 'special', 'umbrella', '#d33', MEL(70, 9, 350, .35), [SK(C.B, 'Untouchable', 'Schirm auf', 7, { k: 'self', st: 'untouch', d: 2 }), SK(C.Y, 'Mobility', 'Gleitflug', 6, { k: 'self', st: 'float', d: 3 })], 70);
wpn('wrench', 'Schraubenschlüssel', 'special', 'wrench', '#99a', MEL(65, 12, 420, .42), [SK(C.L, 'Summon', 'Geschützturm', 9, { k: 'summon', what: 'turret' }), SK(C.R, 'Burst', 'Schlüsselwurf', 4, { k: 'proj', p: PR({ spd: 900, dmg: 14, shape: 'wrench', r: 9, g: .5, spin: 1 }) })], 110);
wpn('shovel', 'Schaufel', 'special', 'shovel', '#886', MEL(75, 11, 420, .45), [SK(C.L, 'Summon', 'Erdwall', 7, { k: 'summon', what: 'wall' }), SK(C.R, 'Spread', 'Dreckwurf', 4, { k: 'proj', p: PR({ spd: 800, dmg: 5, shape: 'rock', n: 5, spread: .6, g: .8, st: ['slow', 1] }) })], 60);
wpn('basketball', 'Basketball', 'special', 'bball', '#e72', SHO(.6, PR({ spd: 900, dmg: 9, knock: 350, g: 1, shape: 'bball', r: 10, bounce: 4, life: 3 })), [SK(C.R, 'Burst', 'Slam Dunk', 6, { k: 'slam', r: 170, dmg: 20, knock: 650, leap: 1 })], 40);
wpn('firelance', 'Feuerlanze', 'special', 'flance', '#f60', MEL(125, 15, 500, .55, { arc: .3, st: ['burn', 2] }), [SK(C.R, 'Burst', 'Feuersturm', 5, { k: 'dash', spd: 1300, dmg: 26, dur: .3, st: ['burn', 2] }), SK(C.R, 'AoE', 'Flammenring', 7, { k: 'aoe', r: 170, dmg: 18, knock: 500, st: ['burn', 3] })], -1);
/* versteckt: Zombiehände */
wpn('claws', 'Zombiehände', 'hidden', 'claw', '#7c5', MEL(45, 8, 260, .6), []);
const WMAP = Object.fromEntries(WEAPONS.map(w => [w.id, w]));
const PLAYABLE = WEAPONS.filter(w => w.cat !== 'hidden');
const CAT_NAMES = { melee: 'Nahkampf', ranged: 'Fernkampf', special: 'Spezial' };
const ROLE_NAMES = { Burst: 'Burst', Poke: 'Poke', Homing: 'Zielsuchend', Spread: 'Streuung', AoE: 'Flächenschaden', Control: 'Kontrolle', Freeze: 'Einfrieren', Stun: 'Betäubung', Size: 'Größe', Untouchable: 'Unberührbar', Summon: 'Beschwörung', Mobility: 'Mobilität', Heal: 'Heilung', Pierce: 'Durchschlag', Status: 'Status' };
const UPG_COST = [60, 120, 200, 280, 320]; // Summe 980
function wLevel(id) { return Save.data.wlv[id] || 0; }

/* ===== Kosmetik ===== */
const HATS = [
  { id: 'none', name: 'Kein Hut', price: 0 }, { id: 'cap', name: 'Kappe', price: 0 }, { id: 'ninja', name: 'Stirnband', price: 80 },
  { id: 'antenna', name: 'Antenne', price: 60 }, { id: 'phones', name: 'Kopfhörer', price: 90 }, { id: 'helmet', name: 'Helm', price: 100 },
  { id: 'tophat', name: 'Zylinder', price: 120 }, { id: 'cat', name: 'Katzenohren', price: 120 }, { id: 'mask', name: 'Maske', price: 140 },
  { id: 'horns', name: 'Hörner', price: 150 }, { id: 'visor', name: 'Visier', price: 150 }, { id: 'wizard', name: 'Zauberhut', price: 160 },
  { id: 'pumpkin', name: 'Kürbiskopf', price: 180 }, { id: 'halo', name: 'Heiligenschein', price: 200 }, { id: 'viking', name: 'Wikingerhelm', price: 220 },
  { id: 'crown', name: 'Krone', price: 300 }];
const THEMES = {
  sky: { name: 'Himmel', sky: ['#5fb4f5', '#d8f1ff'], block: '#5b6b7a', top: '#7ed957', deco: 'clouds' },
  sunset: { name: 'Sonnenuntergang', sky: ['#ff7e5f', '#feb47b'], block: '#5a3d5c', top: '#ff9a76', deco: 'hills' },
  night: { name: 'Nacht', sky: ['#0b1026', '#2b3a67'], block: '#2e3557', top: '#7a8cff', deco: 'stars' },
  lava: { name: 'Vulkan', sky: ['#2a0a05', '#7a1f0a'], block: '#3b2a26', top: '#ff7b2e', deco: 'embers' },
  ocean: { name: 'Ozean', sky: ['#1b5c8f', '#8fd3ff'], block: '#6b5a3f', top: '#e8d49a', deco: 'clouds' },
  ice: { name: 'Eis', sky: ['#a8d8ff', '#f0fbff'], block: '#7aa7c7', top: '#ffffff', deco: 'snow' },
  neon: { name: 'Neon', sky: ['#120024', '#3a0060'], block: '#1d1d3a', top: '#ff2bd6', deco: 'grid' },
  forest: { name: 'Wald', sky: ['#4a7c59', '#c9e4a0'], block: '#4a3b2a', top: '#6fbf4a', deco: 'trees' },
  desert: { name: 'Wüste', sky: ['#f6c56b', '#fff1c7'], block: '#b5803d', top: '#e8c27a', deco: 'hills' },
  cave: { name: 'Höhle', sky: ['#15151c', '#2c2c3a'], block: '#3e3e4e', top: '#8a8aa8', deco: 'none' },
  graveyard: { name: 'Friedhof', sky: ['#1d1f2e', '#4b3f5e'], block: '#3b3540', top: '#6d8a5a', deco: 'stars' },
  stadium: { name: 'Stadion', sky: ['#0f2a14', '#2f6f3a'], block: '#cfd6cf', top: '#ffffff', deco: 'crowd' },
  sakura: { name: 'Kirschblüte', sky: ['#ffc3d8', '#fff0f5'], block: '#6b4a5a', top: '#ff8fb8', deco: 'petals' },
  storm: { name: 'Gewitter', sky: ['#20242c', '#4a5260'], block: '#3a3f4a', top: '#9aa3b5', deco: 'rain' }
};
const BGS = [{ id: 'auto', name: 'Arena-Standard', price: 0 }, { id: 'sunset', name: 'Sonnenuntergang', price: 100 }, { id: 'night', name: 'Sternennacht', price: 100 },
{ id: 'neon', name: 'Neon', price: 150 }, { id: 'sakura', name: 'Kirschblüte', price: 150 }, { id: 'storm', name: 'Gewitter', price: 150 }, { id: 'ice', name: 'Eiswelt', price: 120 }];

/* ===== Arenen ===== */
const B = (x, y, w, h, t = 'solid', ex) => Object.assign({ x, y, w, h, t }, ex || {});
const LQ = (x, y, w, h, t = 'water') => ({ x, y, w, h, t });
function MAP(name, theme, blocks, liquids, spawns, ex) { return Object.assign({ name, theme, w: 1600, h: 900, blocks, liquids: liquids || [], spawns }, ex || {}); }

const HAND_MAPS = [
  MAP('Schwebende Insel', 'sky', [B(350, 600, 900, 50), B(150, 430, 220, 24), B(1230, 430, 220, 24), B(680, 320, 240, 24)], [], [[450, 600], [1150, 600], [260, 430], [1340, 430]]),
  MAP('Lavagrube', 'lava', [B(100, 620, 450, 280), B(1050, 620, 450, 280), B(650, 450, 300, 24), B(250, 400, 150, 20), B(1200, 400, 150, 20)], [LQ(550, 690, 500, 210, 'lava')], [[250, 620], [1350, 620], [800, 450], [480, 620]]),
  MAP('Hafenbecken', 'ocean', [B(150, 600, 350, 40), B(1100, 600, 350, 40), B(650, 500, 300, 24, 'move', { mx: 250, per: 6 }), B(700, 300, 200, 20)], [LQ(0, 720, 1600, 180)], [[300, 600], [1300, 600], [420, 600], [1180, 600]]),
  MAP('Eistempel', 'ice', [B(200, 650, 1200, 60, 'ice'), B(200, 450, 250, 24, 'ice'), B(1150, 450, 250, 24, 'ice'), B(740, 610, 120, 40, 'jump'), B(650, 300, 300, 24, 'ice')], [], [[400, 650], [1200, 650], [320, 450], [1270, 450]]),
  MAP('Stachelkäfig', 'cave', [B(100, 780, 1400, 60), B(60, 100, 40, 740), B(1500, 100, 40, 740), B(100, 100, 1400, 30, 'spike'), B(500, 720, 60, 60, 'crate'), B(1040, 720, 60, 60, 'crate'), B(770, 720, 60, 60, 'crate'), B(600, 520, 400, 24)], [], [[300, 780], [1300, 780], [800, 520], [660, 780]]),
  MAP('Laserfabrik', 'neon', [B(150, 680, 1300, 50), B(560, 200, 10, 480, 'laser', { per: 3.5, off: 0 }), B(1030, 200, 10, 480, 'laser', { per: 3.5, off: 1.75 }), B(250, 480, 200, 22, 'move', { my: 110, per: 4 }), B(1150, 480, 200, 22, 'move', { my: 110, per: 4, ph: 2 }), B(700, 420, 200, 22)], [], [[300, 680], [1300, 680], [800, 420], [800, 680]]),
  MAP('Portalbrücke', 'sunset', [B(100, 600, 450, 50), B(1050, 600, 450, 50), B(460, 530, 40, 70, 'portal', { id: 1 }), B(1100, 530, 40, 70, 'portal', { id: 1 }), B(650, 420, 300, 22)], [], [[250, 600], [1350, 600], [800, 420], [350, 600]]),
  MAP('Kraken-See', 'ocean', [B(200, 560, 300, 30), B(1100, 560, 300, 30), B(650, 450, 300, 30), B(700, 250, 200, 20)], [LQ(0, 700, 1600, 200)], [[350, 560], [1250, 560], [800, 450], [800, 250]], { features: ['octopus'] }),
  MAP('Turmspitze', 'desert', [B(650, 700, 300, 200), B(350, 560, 180, 24), B(1070, 560, 180, 24), B(150, 420, 150, 24), B(1300, 420, 150, 24), B(720, 380, 160, 20)], [], [[700, 700], [900, 700], [440, 560], [1160, 560]]),
  MAP('Trampolinpark', 'sky', [B(200, 700, 1200, 40), B(250, 660, 120, 40, 'jump'), B(1230, 660, 120, 40, 'jump'), B(740, 660, 120, 40, 'jump'), B(500, 420, 160, 22), B(940, 420, 160, 22), B(720, 250, 160, 22)], [], [[450, 700], [1100, 700], [580, 420], [1020, 420]]),
  MAP('Kistenlager', 'forest', [B(150, 700, 1300, 60), B(400, 640, 60, 60, 'crate'), B(460, 640, 60, 60, 'crate'), B(430, 580, 60, 60, 'crate'), B(1080, 640, 60, 60, 'crate'), B(1140, 640, 60, 60, 'crate'), B(1110, 580, 60, 60, 'crate'), B(650, 450, 300, 22)], [], [[250, 700], [1350, 700], [800, 700], [800, 450]]),
  MAP('Wolkenpfad', 'night', [B(200, 600, 250, 24, 'move', { my: 100, per: 5 }), B(675, 520, 250, 24, 'move', { mx: 150, per: 6 }), B(1150, 600, 250, 24, 'move', { my: 100, per: 5, ph: 2.5 }), B(700, 250, 200, 20), B(675, 760, 250, 24)], [], [[325, 600], [1275, 600], [800, 520], [800, 760]])
];
const ARENA_NAMES = ['Kristallgipfel', 'Rostbrücke', 'Mondkrater', 'Pilzwald', 'Sturmdeck', 'Glutkessel', 'Nebelhafen', 'Tempelruine', 'Schrottplatz', 'Bambusdach', 'Wüstenturm', 'Gletscherspalte', 'Neonhalle', 'Sumpfsteg', 'Uhrwerk', 'Wolkenschloss', 'Korallenriff', 'Minenschacht', 'Dachterrasse', 'Vulkanrand', 'Eisenhütte', 'Kirschgarten', 'Leuchtturm', 'Gewölbe', 'Sternwarte', 'Zugdach', 'Schwebefelsen', 'Kaktustal', 'Frostfeste'];
function genArena(i) {
  const r = seeded(7919 * (i + 3)), ri = (a, b) => Math.floor(a + r() * (b - a + 1)), rp = a => a[Math.floor(r() * a.length)];
  const kind = rp(['island', 'lava', 'water', 'twin', 'box', 'island', 'water']);
  const theme = kind === 'lava' ? 'lava' : kind === 'water' ? rp(['ocean', 'night', 'sunset', 'storm']) : rp(['sky', 'sunset', 'night', 'neon', 'forest', 'desert', 'ice', 'cave', 'sakura', 'graveyard']);
  const blocks = [], liquids = [], mains = [];
  const gt = theme === 'ice' ? 'ice' : 'solid';
  if (kind === 'island') { const w = ri(700, 1000), y = ri(570, 660); mains.push(B(800 - w / 2, y, w, ri(40, 90), gt)); }
  else if (kind === 'lava' || kind === 'water') {
    const fy = ri(640, 700), gap = ri(260, 440), lw = 800 - gap / 2 - 80;
    mains.push(B(80, fy, lw, 900 - fy, gt), B(800 + gap / 2, fy, lw, 900 - fy, gt));
    liquids.push(LQ(kind === 'water' ? 0 : 800 - gap / 2, fy + 50, kind === 'water' ? 1600 : gap, 900 - fy - 50, kind));
  } else if (kind === 'twin') { const y = ri(580, 650), w = ri(430, 540); mains.push(B(150, y, w, 50, gt), B(1450 - w, y, w, 50, gt)); }
  else { mains.push(B(100, 760, 1400, 80, gt)); blocks.push(B(60, 150, 40, 690), B(1500, 150, 40, 690)); if (r() < .5) blocks.push(B(100, 150, 1400, 24, 'spike')); }
  blocks.push(...mains);
  const n = ri(3, 6);
  for (let k = 0, tries = 0; k < n && tries < 60; tries++) {
    const w = ri(140, 280), x = ri(150, 1450 - w), y = ri(270, 520);
    if (blocks.some(b => x < b.x + b.w + 60 && x + w + 60 > b.x && y < b.y + b.h + 90 && y + 22 + 90 > b.y)) continue;
    const roll = r();
    if (roll < .15) blocks.push(B(x, y, w, 22, 'move', r() < .5 ? { mx: ri(80, 160), per: ri(4, 7) } : { my: ri(60, 110), per: ri(4, 7) }));
    else blocks.push(B(x, y, w, 22, roll < .27 ? 'ice' : 'solid'));
    k++;
  }
  const m0 = mains[0];
  if (r() < .35) blocks.push(B(m0.x + m0.w / 2 - 50, m0.y - 30, 100, 30, 'jump'));
  if (r() < .3 && kind !== 'box') { blocks.push(B(m0.x + 30, m0.y - 60, 50, 60, 'crate')); blocks.push(B(m0.x + m0.w - 80, m0.y - 60, 50, 60, 'crate')); }
  if (r() < .25 && blocks.length > 4) { const p = blocks.filter(b => b.h === 22 && b.t !== 'move'); if (p.length >= 2) { blocks.push(B(p[0].x + p[0].w / 2 - 20, p[0].y - 70, 40, 70, 'portal', { id: 1 }), B(p[1].x + p[1].w / 2 - 20, p[1].y - 70, 40, 70, 'portal', { id: 1 })); } }
  if (r() < .2 && kind !== 'box') blocks.push(B(ri(500, 1100), 120, 10, m0.y - 120, 'laser', { per: ri(3, 5), off: r() * 3 }));
  if (r() < .25) blocks.push(B(m0.x, m0.y - 14, 40, 14, 'spike'), B(m0.x + m0.w - 40, m0.y - 14, 40, 14, 'spike'));
  const spawns = [];
  if (mains.length === 1) [.2, .8, .38, .62].forEach(f => spawns.push([m0.x + m0.w * f, m0.y]));
  else mains.forEach(m => [.35, .7].forEach(f => spawns.push([m.x + m.w * f, m.y])));
  const sp = [spawns[0], spawns[spawns.length - 1], spawns[1], spawns[spawns.length - 2]];
  return MAP(ARENA_NAMES[i % ARENA_NAMES.length], theme, blocks, liquids, sp, { features: kind === 'water' && r() < .35 ? ['octopus'] : [] });
}
const BATTLE_MAPS = [...HAND_MAPS];
for (let i = 0; i < 29; i++) BATTLE_MAPS.push(genArena(i));

const SURV_MAPS = [
  MAP('Festungshof', 'sunset', [B(0, 760, 1600, 140), B(-40, -400, 40, 1300), B(1600, -400, 40, 1300), B(250, 560, 250, 24), B(1100, 560, 250, 24), B(650, 400, 300, 24), B(100, 700, 60, 60, 'crate'), B(1440, 700, 60, 60, 'crate')], [], [[700, 760], [900, 760]], { enemySpawns: [[80, 200], [1520, 200]], base: [800, 760] }),
  MAP('Friedhof', 'graveyard', [B(0, 760, 1600, 140), B(-40, -400, 40, 1300), B(1600, -400, 40, 1300), B(300, 700, 50, 60), B(1250, 700, 50, 60), B(500, 520, 200, 22), B(900, 520, 200, 22), B(700, 340, 200, 22), B(150, 420, 150, 22), B(1300, 420, 150, 22)], [], [[700, 760], [900, 760]], { enemySpawns: [[80, 200], [1520, 200], [800, -100]], base: [800, 760] }),
  MAP('Vulkanbasis', 'lava', [B(0, 760, 620, 140), B(980, 760, 620, 140), B(-40, -400, 40, 1300), B(1600, -400, 40, 1300), B(700, 620, 200, 24), B(300, 540, 200, 22), B(1100, 540, 200, 22), B(700, 380, 200, 22)], [LQ(620, 800, 360, 100, 'lava')], [[450, 760], [1150, 760]], { enemySpawns: [[80, 200], [1520, 200]], base: [300, 760] })
];
const SOCCER_MAP = MAP('Fußballstadion', 'stadium', [B(0, 780, 1600, 120), B(-40, -600, 40, 1500), B(1600, -600, 40, 1500), B(0, -40, 1600, 40), B(0, 540, 110, 20), B(1490, 540, 110, 20), B(600, 450, 400, 20)], [], [[400, 780], [1200, 780], [250, 780], [1350, 780]], { goals: [{ x: 0, y: 560, w: 90, h: 220 }, { x: 1510, y: 560, w: 90, h: 220 }] });
function metroMap(seed) {
  const r = seeded(seed), blocks = [B(-40, -200, 40, 1200)], spawns = [];
  const LEN = 5200;
  const obst = []; let x = 500;
  while (x < LEN - 400) { obst.push([x, Math.floor(r() * 4)]); x += 280 + Math.floor(r() * 320); }
  for (let i = 0; i < 4; i++) {
    const fy = 200 + i * 225;
    blocks.push(B(0, fy, LEN + 400, 20));
    spawns.push([60, fy]);
    for (const [ox, k] of obst) {
      if (k === 0) blocks.push(B(ox, fy - 44, 30, 44));
      else if (k === 1) blocks.push(B(ox, fy - 10, 140, 10, 'arrow', { ang: 0 }));
      else if (k === 2) blocks.push(B(ox, fy - 8, 140, 8, 'brake'));
      else blocks.push(B(ox, fy - 16, 60, 16, 'spike'));
    }
    blocks.push(B(LEN, fy - 120, 10, 120, 'finish'));
  }
  return MAP('Metro-Strecke', 'night', blocks, [], spawns, { w: LEN + 400, h: 900, follow: true, finish: LEN });
}
const MINI_MAPS = [SOCCER_MAP, metroMap(1)];

/* ===== Survival-Upgrades ===== */
const SURV_UPS = [
  { name: '+20% Schaden', f: p => p.mods.dmg *= 1.2 },
  { name: '+30 Max-HP & volle Heilung', f: p => { p.maxHp += 30; p.hp = p.maxHp; } },
  { name: '+15% Lauftempo', f: p => p.mods.speed *= 1.15 },
  { name: '-15% Abklingzeiten', f: p => p.mods.cd *= .85 },
  { name: 'Lebensraub +8%', f: p => p.mods.lifesteal += .08 },
  { name: 'Regeneration +2 HP/s', f: p => p.mods.hpRegen += 2 },
  { name: '+1 Luftsprung', f: p => p.mods.airJ += 1 },
  { name: 'Standfest (-25% Rückstoß)', f: p => p.mods.knockRes *= 1.33 },
  { name: 'Volle Heilung', f: p => p.hp = p.maxHp },
  { name: 'Zweitwaffe (zufällig)', f: p => { p.weapons[1] = pick(PLAYABLE.filter(w => w.price >= 0)); p.wLv[1] = 0; } },
  { name: 'Neue Hauptwaffe (zufällig)', f: p => { p.weapons[0] = pick(PLAYABLE.filter(w => w.price >= 0)); } },
  { name: 'Schutzblase (3 Treffer)', f: p => p.bubble += 3 }
];

'use strict';
/* ===== Oberfläche: Menüs, Match-Setup, Seitenleisten, Dialoge, Hauptschleife =====
   Alle Symbole sind selbst gezeichnet (icons.js / Canvas) – keine Emojis, keine Werbung. */
const scr = () => $('#screen'), ov = () => $('#overlay');
const isDesktop = !isTouch;
const SUPERLAN_MAX = 32;
/* SuperLAN-Host braucht Leistung: PC immer, iPad/Handy nur mit genug Kernen und Arbeitsspeicher (Info kommt aus Swift) */
function strongDevice() { if (isDesktop) return true; const d = window.__sdDevice; return !!(d && d.cores >= 6 && d.memGB >= 5.5); }
window.__sdDeviceInfo = info => { window.__sdDevice = info; if (scr().classList.contains('menu') && !scr().classList.contains('hidden')) showMain(); };

/* ---------- Grundbausteine ---------- */
function screen(cls, ...kids) {
  closeDrawer(); stopStage();
  const s = scr(); s.className = cls || ''; s.innerHTML = ''; s.classList.remove('hidden'); ov().classList.add('hidden');
  s.append(...kids.flat().filter(Boolean)); s.scrollTop = 0;
}
function hideMenus() { scr().classList.add('hidden'); closeModal(); closeDrawer(); stopStage(); }
function coinPill() { return el('div', { class: 'coinpill' }, icon('coin', 30), el('b', { class: 'coinval' }, String(Save.data.coins))); }
function refreshCoins() { document.querySelectorAll('.coinval').forEach(e => e.textContent = String(Save.data.coins)); }
const _addCoins = addCoins; addCoins = n => { _addCoins(n); refreshCoins(); };
/* Knopf mit gemaltem Bild rechts (falls vorhanden) */
function withArt(btn, key) { if (Art.has(key)) { btn.classList.add('hasart'); btn.prepend(el('i', { class: 'bart', style: `background-image:url(${Art.url(key)})` })); } return btn; }
function bigBtn(ic, label, cls, fn, extra) { return el('button', { class: 'bigbtn ' + cls, onclick: e => { Sfx.play('click'); fn(e); } }, ic ? (typeof ic === 'string' ? icon(ic, 44) : ic) : null, el('span', { class: 'bl' }, label), extra || null); }
function iconBtn(ic, title, fn, cls = '', size = 34) { return el('button', { class: 'iconbtn ' + cls, title, onclick: e => { Sfx.play('click'); fn(e); }, html: ICON(ic, size) }); }
function topBar(title, back = showMain, extra) {
  return el('div', { class: 'topbar' }, iconBtn('back', 'Zurück', back, 'back'), el('h1', { class: 'stitle' }, title), el('div', { class: 'tb-right' }, extra || null, coinPill()));
}
function seg(options, value, onChange, cls = '') {
  return el('div', { class: 'seg ' + cls }, options.map(([v, label]) => el('button', { class: v === value ? 'on' : '', onclick: () => { Sfx.play('click'); onChange(v); } }, label)));
}
function toggle(label, on, fn, ic) {
  return el('label', { class: 'tgl' }, ic ? icon(ic, 26) : null, el('span', {}, label), el('input', { type: 'checkbox', checked: on, onchange: e => fn(e.target.checked) }), el('i', {}));
}

/* ---------- Dialoge (Modals) ---------- */
function showModal(o) {
  const m = ov(); m.innerHTML = ''; m.classList.remove('hidden');
  const close = () => { closeModal(); if (o.onClose) o.onClose(); };
  const box = el('div', { class: 'modal' + (o.wide ? ' wide' : '') },
    o.noClose ? null : el('button', { class: 'xbtn', title: 'Schließen', onclick: close, html: ICON('close', 40) }),
    o.icon ? el('div', { class: 'mhead', html: ICON(o.icon, 64) }) : null,
    o.title ? el('h2', {}, o.title) : null, el('div', { class: 'mbody' }, ...(o.body || [])),
    o.buttons && o.buttons.length ? el('div', { class: 'mbtns' }, o.buttons.map(b => el('button', { class: 'btn ' + (b.cls || ''), disabled: b.disabled ? true : null, onclick: () => { Sfx.play('click'); if (!b.keep) closeModal(); if (b.fn) b.fn(); } }, b.icon ? icon(b.icon, 24) : null, el('span', {}, b.label), b.price != null ? el('span', { class: 'price' }, icon('coin', 22), String(b.price)) : null))) : null);
  m.append(box); return box;
}
function closeModal() { const m = ov(); m.classList.add('hidden'); m.innerHTML = ''; }

/* ---------- Seitenleiste (Drawer) ---------- */
function openDrawer(title, content, onClose) {
  closeDrawer();
  const d = el('div', { class: 'drawer', id: 'drawer' },
    el('div', { class: 'dhead' }, el('h3', {}, title), coinPill(), el('button', { class: 'xbtn sm', title: 'Schließen', onclick: () => { closeDrawer(); if (onClose) onClose(); }, html: ICON('close', 36) })),
    el('div', { class: 'dbody' }, content));
  document.body.append(d); requestAnimationFrame(() => d.classList.add('open'));
}
function closeDrawer() { const d = $('#drawer'); if (d) d.remove(); }

/* ---------- Menü-Hintergrund: CPU-Kampf in Dauerschleife ---------- */
class DemoMode extends BattleMode {
  constructor() {
    const slots = [0, 1, 2, 3].map(i => ({ type: 'cpu', team: i, ai: 3, weapon: 'random', look: randomLook(i) }));
    super({ slots, map: 'random', pool: HAND_MAPS, rules: makeRules({}, 'normal'), rounds: 999 }); this.demo = true;
  }
  newRound() { super.newRound(); this.banner = null; this.countdown = 0; }
  hudFighters() { return []; } hudText() { return ''; } onKill() { }
  finish() { this.score = {}; this.done = false; this.newRound(); }
}
function startDemo() {
  if (G.running && G.mode && G.mode.demo) return;
  G.mode = new DemoMode(); G.rules = G.mode.rules; G.P = Phys.presets.modern; G.fighters = []; resetWorld(); G.ball = null; G.base = null; G.time = 0;
  G.running = true; G.paused = false; G.client = false; G.mode.init();
}
function quitToMenu() { G.running = false; G.paused = false; G.client = false; touchSplit = false; closeModal(); showMain(); }

/* ---------- Looks ---------- */
const PALETTE = ['#3fa9ff', '#1f6fd1', '#00e5ff', '#4bdc6a', '#1f9d48', '#b6f03c', '#ffd34b', '#ff9a3c', '#ff5b2e', '#ff4b5c', '#c41f3a', '#ff6bd6',
  '#c56bff', '#7a3cff', '#ffffff', '#c9d3e6', '#7d8597', '#2b2f3a', '#111111', '#8a5a2b', '#f3d9b1', '#7cc35a', '#e0b070', '#5a2db0'];
function randomLook(i) { const c = pick(PALETTE); return { color: c, color2: Math.random() < .6 ? c : pick(PALETTE), hat: pick(HATS).id, lefty: Math.random() < .2, weapon: 'random', name: 'CPU ' + ((i || 0) + 1) }; }
function lookOf(slot) { return slot.type === 'human' ? Save.data.profiles[slot.profile] : slot.look; }

/* ---------- Hauptmenü ---------- */
function bestScore() { return Math.max(0, ...Save.data.survBest); }
function levelBadge(lv) {
  return el('div', { class: 'lvbadge', html: `<svg viewBox="0 0 64 64" width="54" height="54"><path d="M32 3l25 14v30L32 61 7 47V17z" fill="#ffd34b" stroke="#14122a" stroke-width="4" stroke-linejoin="round"/><path d="M32 11l18 10v22L32 53 14 43V21z" fill="#f5b81c"/><text x="32" y="41" text-anchor="middle" font-size="${lv > 99 ? 16 : 22}" font-weight="900" font-family="Arial Black,sans-serif" fill="#14122a">${lv}</text></svg>` });
}
function showMain() {
  Editor.active = false; startDemo();
  const d = Save.data, p = d.profiles[0], need = xpNeed(d.level), lv = d.level, daily = dailyState();
  const pw = ids => el('span', { class: 'pwicons' }, ids.map(id => weaponIcon(WMAP[id], 40)));
  const four = withArt(bigBtn(null, '4 Spieler', 'pc red', () => showSetup({ kind: 'battle', humans: 4 }), pw(['hammer', 'axe', 'spear', 'bow'])), 'card-4p');
  const right = el('div', { class: 'm-right' },
    withArt(bigBtn(null, '1 Spieler', 'pc blue', () => showSetup({ kind: 'battle', humans: 1 }), pw(['katana'])), 'card-1p'),
    withArt(bigBtn(null, '2 Spieler', 'pc green', () => showSetup({ kind: 'battle', humans: 2 }), pw(['sword', 'lasersword'])), 'card-2p'),
    withArt(bigBtn(null, '3 Spieler', 'pc yellow', () => showSetup({ kind: 'battle', humans: 3 }), pw(['scythe', 'trident', 'gun'])), 'card-3p'),
    el('div', { class: 'fourwrap' + (isDesktop ? '' : ' show') }, strongDevice() ? el('button', { class: 'superlan', title: 'SuperLAN – bis zu 32 Spieler', onclick: () => { Sfx.play('click'); showLAN(SUPERLAN_MAX); } }, icon('superlan', 30), el('span', {}, 'SuperLAN')) : null, four));
  screen('menu',
    el('div', { class: 'm-tl' },
      el('div', { class: 'avatar' }, fighterPreview(p, 84, p.weapon)),
      el('div', { class: 'pinfo' },
        el('div', { class: 'pname' }, el('b', {}, p.name), iconBtn('pencil', 'Namen ändern', showUsername, 'mini', 26)),
        el('div', { class: 'lvrow' }, levelBadge(lv), el('div', { class: 'xp' }, el('i', { style: `width:${Math.min(100, 100 * d.xp / need)}%` }), el('span', {}, d.xp + ' / ' + need + ' XP'))))),
    el('div', { class: 'm-tr' }, coinPill(), iconBtn('gear', 'Einstellungen', showSettings, 'round', 40)),
    el('div', { class: 'm-title' }, el('h1', { class: 'logo' }, el('span', {}, 'STICKMAN'), el('span', {}, 'DUELIST')),
      el('div', { class: 'best' }, el('span', { class: 'laurel', html: ICON('laurel', 70) }), el('div', { class: 'bestin' }, icon('crown', 34), el('small', {}, 'BESTWERT'), el('b', {}, String(bestScore()))))),
    el('div', { class: 'm-left' },
      withArt(bigBtn('shop', 'Shop', 'green', () => showShop('weapons')), 'card-shop'),
      withArt(bigBtn('gift', 'Daily Gifts', 'pink', showDaily, daily.claimable ? el('i', { class: 'dotnew' }) : null), 'card-daily'),
      withArt(bigBtn('flask', 'Battle-Modi', 'purple', showModes), 'card-modes')),
    right,
    el('div', { class: 'm-bottom' },
      el('div', { class: 'mb-l' }, withArt(bigBtn('map', 'Map-Editor', 'teal', () => Editor.open()), 'card-editor'), withArt(bigBtn('gamepad', 'Minispiele', 'purple', showMinigames), 'card-mini')),
      el('div', { class: 'mb-r' }, withArt(bigBtn('boss', 'Boss-Kampf', 'red' + (lv < 12 ? ' locked' : ''), () => lv >= 12 ? showSetup({ kind: 'boss' }) : toast('Boss-Kampf wird ab Level 12 freigeschaltet (du bist Level ' + lv + ')', 'lock'), lv < 12 ? el('span', { class: 'lockb' }, icon('lock', 26), 'Lv 12') : null), 'card-boss'),
        withArt(bigBtn('zombie', 'Survival', 'green', () => showSetup({ kind: 'survival' })), 'card-survival'))));
}

/* ---------- Sprachauswahl ---------- */
function langPicker(onChange) {
  return el('div', { class: 'langs' }, LANGS.map(([k, n]) => el('button', {
    class: 'langbtn' + (curLang() === k ? ' on' : ''), title: n,
    onclick: () => { Sfx.play('click'); Save.data.settings.lang = k; Save.save(); setLang(k); if (onChange) onChange(); }
  }, el('span', { class: 'icw', html: FLAG(k, 30) }), el('span', { html: n }))));
}
/* ---------- Name-Dialog ---------- */
function showUsername() {
  const p = Save.data.profiles[0], cost = Save.data.nameChanges ? 100 : 0; let v = /^Spieler \d$/.test(p.name) ? tr(p.name) : p.name;
  showModal({
    title: 'Spielername', icon: 'user', body: [el('input', { type: 'text', class: 'bigin', value: v, maxlength: 16, oninput: e => v = e.target.value }), el('p', { class: 'sub' }, cost ? 'Eine Namensänderung kostet 100 Münzen.' : 'Die erste Namensänderung ist kostenlos.'),
      el('h3', { class: 'langh' }, 'Sprache'), langPicker(() => { showMain(); showUsername(); })],
    buttons: [{ label: 'Bestätigen', cls: 'gold', price: cost || null, disabled: Save.data.coins < cost, fn: () => {
      v = v.trim().slice(0, 16); if (!v || v === p.name || v === tr(p.name)) return;
      addCoins(-cost); p.name = v; Save.data.nameChanges++; Save.save(); toast('Name geändert: ' + v, 'check'); showMain();
    } }]
  });
}

/* ---------- Daily Gifts ---------- */
function showDaily() {
  const st = dailyState(), d = Save.data;
  const cards = DAILY.map((r, i) => {
    const day = i + 1, claimed = st.claimable ? day < st.day : day <= st.day, today = st.claimable && day === st.day;
    const owned = r.weapon && d.unlocked.includes(r.weapon) && !(claimed && !today);
    const art = r.weapon && !owned ? weaponIcon(WMAP[r.weapon], 70) : el('div', { class: 'coinstack', html: ICON('coin', 52) });
    const label = r.weapon && !owned ? WMAP[r.weapon].name : '+' + (r.coins || r.alt);
    return el('div', { class: 'daycard' + (claimed && !today ? ' done' : '') + (today ? ' today' : '') }, el('div', { class: 'dayh' }, 'TAG ' + day), art, el('b', {}, label), claimed && !today ? el('div', { class: 'dchk', html: ICON('check', 34) }) : null);
  });
  showModal({
    title: 'Tägliche Belohnungen', icon: 'gift', wide: true, body: [el('div', { class: 'days' }, cards), el('p', { class: 'sub' }, 'Komm jeden Tag wieder – nach Tag 5 beginnt die Serie von vorn. Verpasst du einen Tag, startest du bei Tag 1.')],
    buttons: st.claimable ? [{ label: 'Tag ' + st.day + ' abholen', cls: 'gold', icon: 'gift', fn: () => { const t = claimDaily(); toast(t, 'gift'); showMain(); } }] : [{ label: 'Morgen wieder', cls: 'sec', disabled: true }]
  });
}

/* ---------- Einheitliches Match-Setup ---------- */
const SCHEME_CYCLE = ['auto', 'kb1', 'kb2', 'kb3', 'kb4', 'pad1', 'pad2', 'pad3', 'pad4', 'touch'];
const SCHEME_SHORT = { auto: 'Auto', touchL: 'Touch L', touchR: 'Touch R', solo: 'Tastatur', kb1: 'WASD', kb2: 'Pfeile', kb3: 'IJKL', kb4: 'Num', pad1: 'Pad 1', pad2: 'Pad 2', pad3: 'Pad 3', pad4: 'Pad 4', touch: 'Touch' };
const TYPES = [['off', 0, 'Aus'], ['human', 0, 'Spieler'], ['cpu', 1, 'CPU leicht'], ['cpu', 2, 'CPU mittel'], ['cpu', 3, 'CPU schwer']];
const SETUPS = {};
/* Steuerung automatisch: 1 Spieler = alles gleichzeitig; mehrere = Tastatur aufteilen bzw. Touch-Hälften; Controller per Abfrage */
function defScheme(i, humans) {
  if (humans <= 1) return 'auto';
  if (Devices.keyboard) return ['kb1', 'kb2', 'kb3', 'kb4'][i];
  if (humans === 2 && isTouch) return ['touchL', 'touchR'][i];
  return 'pad' + (i + 1);
}
let CUR_SETUP = null;
function mkSlots(humans, total) {
  return [0, 1, 2, 3].map(i => ({ type: i < humans ? 'human' : (i < total ? 'cpu' : 'off'), ai: 2, scheme: defScheme(i, humans), team: i, profile: i, look: randomLook(i) }));
}
function setupFor(cfg) {
  const key = cfg.kind + ':' + (cfg.humans || cfg.mod || cfg.mini || '');
  if (!SETUPS[key]) {
    const s = { cfg, sel: 0, teamMode: 'ffa', map: 'random', rounds: 3, mod: cfg.mod || 'normal', physics: Save.data.settings.physics, rules: { gravity: Save.data.settings.gravity, instantKO: Save.data.settings.instantKO, shield: Save.data.settings.shield }, arena: 0, base: false, spiky: false };
    if (cfg.kind === 'battle') s.slots = mkSlots(cfg.humans, Math.max(2, cfg.humans));
    else if (cfg.kind === 'boss') s.slots = mkSlots(1, 1).slice(0, 1);
    else if (cfg.kind === 'survival') { s.slots = mkSlots(1, 1).slice(0, 2); }
    else s.slots = mkSlots(1, 2);
    if (cfg.mini === 'soccer') { s.teamMode = 'team'; s.slots.forEach((x, i) => x.team = i % 2); }
    SETUPS[key] = s;
  }
  const s = SETUPS[key]; s.cfg = cfg; return s;
}
function showSetup(cfg) {
  const S = setupFor(cfg), k = cfg.kind, mg = cfg.mini && MINIGAMES.find(m => m.id === cfg.mini); CUR_SETUP = S;
  autoSchemes(S);
  const isBoss = k === 'boss', isSurv = k === 'survival';
  const fixedWeapon = mg && (mg.id === 'metro' || mg.id === 'sumo');
  const re = () => showSetup(cfg);
  const slots = S.slots;
  if (S.sel >= slots.length) S.sel = 0;
  const title = isBoss ? 'KAPITEL ' + Save.data.boss.chapter : isSurv ? 'SURVIVAL' : mg ? mg.name.toUpperCase() : cfg.mod && cfg.mod !== 'normal' ? (MODIFIERS.find(m => m.id === cfg.mod).name).toUpperCase() : 'BATTLE';
  const back = cfg.kind === 'mini' ? showMinigames : cfg.kind === 'mod' ? showModes : showMain;
  // Stick-Reiter
  const tabs = el('div', { class: 'sticktabs' }, slots.map((s, i) => el('button', { class: (S.sel === i ? 'on ' : '') + (s.type === 'off' ? 'off' : ''), style: `--tc:${S.teamMode === 'team' ? TEAM_COLORS[s.team] : (lookOf(s) || {}).color || '#888'}`, onclick: () => { S.sel = i; re(); } }, 'Stick ' + (i + 1))));
  // Team/FFA
  const teamRow = (!isBoss && !isSurv && mg?.id !== 'soccer' && mg?.id !== 'metro') ? el('div', { class: 'teamrow' },
    seg([['ffa', 'Jeder gegen jeden'], ['team', 'Teams']], S.teamMode, v => { S.teamMode = v; if (v === 'ffa') slots.forEach((x, i) => x.team = i); else applyPreset(S, '2v2'); re(); }),
    S.teamMode === 'team' ? seg([['2v2', '2 gegen 2'], ['3v1', '3 gegen 1'], ['1v3', '1 gegen 3']], S.preset, v => { applyPreset(S, v); re(); }, 'small') : null) : null;
  // Bühne
  const stage = el('div', { class: 'stage' });
  const cv = el('canvas', { class: 'stagecv' }); stage.append(cv);
  const under = el('div', { class: 'under' }, slots.map((s, i) => {
    const ti = TYPES.findIndex(t => t[0] === s.type && (s.type !== 'cpu' || t[1] === s.ai));
    const allowed = TYPES.map((t, j) => j).filter(j => {
      const t = TYPES[j];
      if (isBoss) return t[0] === 'human';
      if (isSurv) return i === 0 ? t[0] !== 'off' : true;
      return i < 2 ? t[0] !== 'off' : true;
    });
    const cyc = d => { const pos = allowed.indexOf(ti < 0 ? allowed[0] : ti); const nt = TYPES[allowed[(pos + d + allowed.length) % allowed.length]]; s.type = nt[0]; if (nt[0] === 'cpu') s.ai = nt[1]; S.sel = i; if (S.teamMode === 'team' && S.preset) applyPreset(S, S.preset); re(); };
    return el('div', { class: 'slotctl' + (s.type === 'off' ? ' off' : '') },
      allowed.length > 1 ? el('div', { class: 'typesel' }, el('button', { onclick: () => cyc(-1), html: ICON('left', 18) }), el('span', {}, TYPES[ti < 0 ? 1 : ti][2]), el('button', { onclick: () => cyc(1), html: ICON('right', 18) })) : el('div', { class: 'typesel' }, el('span', {}, TYPES[ti < 0 ? 1 : ti][2])),
      s.type === 'human' ? el('button', { class: 'schemebtn', title: SCHEMES[s.scheme].name, onclick: () => { s.scheme = SCHEME_CYCLE[(SCHEME_CYCLE.indexOf(s.scheme) + 1) % SCHEME_CYCLE.length]; s.manual = true; re(); } }, icon(SCHEMES[s.scheme].type === 'pad' ? 'gamepad' : SCHEMES[s.scheme].type === 'touch' ? 'hand' : SCHEMES[s.scheme].type === 'auto' ? 'bolt' : 'keyboard', 20), SCHEME_SHORT[s.scheme]) : null,
      S.teamMode === 'team' && s.type !== 'off' ? el('button', { class: 'teamdot', title: 'Team ' + TEAM_NAMES[s.team], style: `background:${TEAM_COLORS[s.team]}`, onclick: () => { s.team = (s.team + 1) % 4; S.preset = null; re(); } }) : null);
  }));
  stage.append(under);
  const sel = slots[S.sel], look = sel && sel.type !== 'off' ? lookOf(sel) : null;
  const side = (ic, label, fn, extra) => el('button', { class: 'sidebtn' + (look ? '' : ' dis'), onclick: () => { if (!look) return toast('Stick ' + (S.sel + 1) + ' ist ausgeschaltet', 'info'); Sfx.play('click'); fn(); } }, extra || icon(ic, 40), el('span', {}, label));
  const leftCol = el('div', { class: 'sidecol l' },
    fixedWeapon ? null : side('sword', 'Waffe', () => weaponDrawer(S, re), look && look.weapon && look.weapon !== 'random' && WMAP[look.weapon] ? weaponIcon(WMAP[look.weapon], 44) : null),
    side('head', 'Kopf', () => hatDrawer(S, re)),
    side('drop', 'Farbe 1', () => colorDrawer(S, re, 'color'), el('span', { class: 'swatchic', style: `background:${look ? look.color : '#888'}` })));
  const rightCol = el('div', { class: 'sidecol r' },
    side('drop', 'Farbe 2', () => colorDrawer(S, re, 'color2'), el('span', { class: 'swatchic round', style: `background:${look ? look.color2 : '#888'}` })),
    side('hand', look && look.lefty ? 'Linkshänder' : 'Rechtshänder', () => { look.lefty = !look.lefty; Save.save(); re(); }, el('span', { class: 'handic' + (look && look.lefty ? ' flip' : ''), html: ICON('hand', 40) })),
    side('dice', 'Zufall', () => { randomizeLook(look, sel); Save.save(); re(); }));
  // Unten: Arena / Regeln / GO
  const bottom = el('div', { class: 'setupbottom' });
  if (!isBoss) bottom.append(arenaPicker(S, re, isSurv ? SURV_MAPS : (mg ? null : null)));
  if (!isBoss && !mg && !isSurv) bottom.append(bigBtn('gear', 'Regeln', 'sec small', () => rulesDrawer(S, re)));
  if (isSurv) bottom.append(toggle('Basis verteidigen', S.base, v => { S.base = v; }, 'crystal'));
  if (mg && mg.id === 'soccer') bottom.append(toggle('Stachelball', S.spiky, v => { S.spiky = v; }, 'ball'));
  const go = el('button', { class: 'gobtn', onclick: () => { Sfx.play('click'); startFromSetup(S); } }, 'GO!');
  const bossBar = isBoss ? el('div', { class: 'bossbar' }, [0, 1, 2, 3, 4].map(i => el('span', { class: 'bdot' + (i < Save.data.boss.fight ? ' done' : i === Save.data.boss.fight ? ' cur' : ''), html: ICON(i === 4 ? 'crown' : i < Save.data.boss.fight ? 'check' : 'skull', 30) })), el('small', {}, 'Kampf ' + (Save.data.boss.fight + 1) + ' von 5')) : null;
  screen('setup', topBar(title, back), bossBar, teamRow, tabs, el('div', { class: 'stagewrap' }, leftCol, stage, rightCol), el('div', { class: 'gorow' }, bottom, go));
  startStage(cv, S, isBoss);
}
/* Schemata automatisch nachziehen, wenn sich die Zahl der Spieler ändert (eigene Wahl bleibt erhalten) */
function autoSchemes(S) {
  const hs = S.slots.filter(s => s.type === 'human');
  hs.forEach((s, i) => { if (!s.manual || (hs.length > 1 && s.scheme === 'auto')) s.scheme = defScheme(i, hs.length); });
}
function applyPreset(S, p) {
  S.preset = p; const act = S.slots.filter(s => s.type !== 'off');
  const pat = { '2v2': [0, 0, 1, 1], '3v1': [0, 0, 0, 1], '1v3': [0, 1, 1, 1] }[p];
  act.forEach((s, i) => s.team = pat[i] != null ? pat[i] : i % 2);
}
function randomizeLook(look, slot) {
  const own = Save.data.hats, pool = slot.type === 'human' ? weaponPool(true) : PLAYABLE.filter(w => w.price >= 0);
  look.color = pick(PALETTE); look.color2 = Math.random() < .5 ? look.color : pick(PALETTE);
  look.hat = slot.type === 'human' ? pick(own) : pick(HATS).id; look.weapon = pick(pool).id; look.lefty = Math.random() < .25;
}
function arenaPicker(S, re, list) {
  const maps = list || [...BATTLE_MAPS, ...Save.data.maps];
  const isSurv = !!list;
  const idx = isSurv ? S.arena : S.map;
  const cur = idx === 'random' ? null : maps[idx];
  const stepM = d => {
    if (isSurv) { S.arena = (S.arena + d + maps.length) % maps.length; }
    else { const n = maps.length + 1, pos = S.map === 'random' ? 0 : S.map + 1, np = (pos + d + n) % n; S.map = np === 0 ? 'random' : np - 1; }
    re();
  };
  const thumb = cur ? mapThumb(cur, 128, 72) : el('div', { class: 'rndthumb', html: ICON('dice', 44) });
  return el('div', { class: 'arenapick' },
    el('button', { class: 'arrowbtn', onclick: () => stepM(-1), html: ICON('left', 24) }),
    el('div', { class: 'arenacur', onclick: () => isSurv ? null : mapDrawer(S, re, maps) }, thumb, el('div', {}, el('small', {}, 'ARENA'), el('b', {}, cur ? cur.name : 'Zufällig'), isSurv ? el('small', {}, 'Rekord: Welle ' + (Save.data.survBest[S.arena] || 0)) : null)),
    el('button', { class: 'arrowbtn', onclick: () => stepM(1), html: ICON('right', 24) }));
}
function mapDrawer(S, re, maps) {
  openDrawer('Arena wählen', el('div', { class: 'dgrid maps2' },
    el('div', { class: 'ditem' + (S.map === 'random' ? ' sel' : ''), onclick: () => { S.map = 'random'; closeDrawer(); re(); } }, el('div', { class: 'rndthumb big', html: ICON('dice', 56) }), el('span', {}, 'Zufällig')),
    maps.map((m, i) => el('div', { class: 'ditem' + (S.map === i ? ' sel' : ''), onclick: () => { S.map = i; closeDrawer(); re(); } }, mapThumb(m, 160, 90), el('span', {}, m.name)))));
}
function rulesDrawer(S, re) {
  const r = S.rules;
  openDrawer('Regeln', el('div', { class: 'rules' },
    toggle('Schwerkraft', r.gravity, v => r.gravity = v, 'grav'),
    toggle('Instant-KO bei Wasser/Lava', r.instantKO, v => r.instantKO = v, 'lava'),
    toggle('Energieschild (aus = Ducken)', r.shield, v => r.shield = v, 'shield'),
    el('label', { class: 'fld' }, icon('flask', 26), el('span', {}, 'Modifikator'), el('select', { onchange: e => { S.mod = e.target.value; } }, MODIFIERS.map(m => el('option', { value: m.id, selected: S.mod === m.id ? 'selected' : null }, m.name)))),
    el('label', { class: 'fld' }, icon('trophy', 26), el('span', {}, 'Siege zum Gewinnen'), el('select', { onchange: e => S.rounds = +e.target.value }, [1, 2, 3, 5, 7].map(n => el('option', { value: n, selected: S.rounds === n ? 'selected' : null }, n)))),
    el('label', { class: 'fld' }, icon('bolt', 26), el('span', {}, 'Physik'), el('select', { onchange: e => S.physics = e.target.value }, Object.entries(Phys.presets).map(([kk, p]) => el('option', { value: kk, selected: S.physics === kk ? 'selected' : null }, p.name))))), re);
}
/* Waffen-Seitenleiste: Spieler wählen aus freigeschalteten Waffen (gesperrte direkt kaufen), CPUs aus allen */
function weaponDrawer(S, re, cat = 'melee') {
  const slot = S.slots[S.sel], look = lookOf(slot), human = slot.type === 'human', d = Save.data;
  const card = w => {
    const own = !human || d.unlocked.includes(w.id), selected = look.weapon === w.id;
    return el('div', { class: 'ditem w' + (selected ? ' sel' : '') + (own ? '' : ' locked'), onclick: () => {
      if (own) { look.weapon = w.id; Save.save(); closeDrawer(); re(); return; }
      if (w.price < 0) return toast('Evolution: Lanze im Shop auf Level 5 bringen', 'lock');
      buyConfirm(w.name, w.price, () => { d.unlocked.push(w.id); look.weapon = w.id; Save.save(); weaponDrawer(S, re, cat); re(); });
    } }, weaponIcon(w, 64), el('span', {}, w.name), own ? el('div', { class: 'skdots' }, w.skills.map(s => el('i', { style: `background:${s.c}` }))) : el('div', { class: 'pricetag' }, w.price < 0 ? icon('lock', 18) : icon('coin', 18), w.price < 0 ? 'Evo' : String(w.price)));
  };
  openDrawer('Waffe – Stick ' + (S.sel + 1), [
    el('div', { class: 'dtabs' }, ['melee', 'ranged', 'special'].map(c => el('button', { class: c === cat ? 'on' : '', onclick: () => weaponDrawer(S, re, c) }, CAT_NAMES[c]))),
    el('div', { class: 'dgrid' },
      el('div', { class: 'ditem w' + (look.weapon === 'random' ? ' sel' : ''), onclick: () => { look.weapon = 'random'; Save.save(); closeDrawer(); re(); } }, el('div', { class: 'rndthumb', html: ICON('dice', 52) }), el('span', {}, 'Zufall')),
      PLAYABLE.filter(w => w.cat === cat).map(card))]);
}
function hatDrawer(S, re) {
  const slot = S.slots[S.sel], look = lookOf(slot), human = slot.type === 'human', d = Save.data;
  openDrawer('Kopf – Stick ' + (S.sel + 1), el('div', { class: 'dgrid' }, HATS.map(h => {
    const own = !human || d.hats.includes(h.id);
    return el('div', { class: 'ditem' + (look.hat === h.id ? ' sel' : '') + (own ? '' : ' locked'), onclick: () => {
      if (own) { look.hat = h.id; Save.save(); closeDrawer(); re(); return; }
      buyConfirm(h.name, h.price, () => { d.hats.push(h.id); look.hat = h.id; Save.save(); hatDrawer(S, re); re(); });
    } }, fighterPreview({ color: look.color, color2: look.color2, hat: h.id, lefty: look.lefty }, 84, 'none'), el('span', {}, h.name), own ? null : el('div', { class: 'pricetag' }, icon('coin', 18), String(h.price)));
  })));
}
function colorDrawer(S, re, key) {
  const look = lookOf(S.slots[S.sel]);
  openDrawer((key === 'color' ? 'Farbe 1 (Körper)' : 'Farbe 2 (Kopf)') + ' – Stick ' + (S.sel + 1), [
    el('div', { class: 'palette' }, PALETTE.map(c => el('button', { class: 'pcol' + (look[key] === c ? ' sel' : ''), style: `background:${c}`, onclick: () => { look[key] = c; if (key === 'color' && S.slots[S.sel].type === 'human' && look.color2 === look.color) look.color2 = c; Save.save(); closeDrawer(); re(); } }))),
    el('label', { class: 'fld' }, icon('palette', 28), el('span', {}, 'Eigene Farbe'), el('input', { type: 'color', value: look[key], onchange: e => { look[key] = e.target.value; Save.save(); re(); } }))]);
}
function buyConfirm(name, price, fn) {
  showModal({ title: name + ' kaufen?', icon: 'shop', body: [el('p', {}, Save.data.coins >= price ? 'Für ' + price + ' Münzen freischalten?' : 'Dir fehlen ' + (price - Save.data.coins) + ' Münzen.')], buttons: [{ label: 'Kaufen', cls: 'gold', price, disabled: Save.data.coins < price, fn: () => { addCoins(-price); Sfx.play('coin'); fn(); toast(name + ' freigeschaltet!', 'check'); } }, { label: 'Abbrechen', cls: 'sec' }] });
}
function startFromSetup(S) {
  const cfg = S.cfg, k = cfg.kind;
  if (S.teamMode === 'team' && S.preset) applyPreset(S, S.preset);
  const built = S.slots.map((s, i) => s.type === 'off' ? null : s.type === 'human'
    ? { type: 'human', scheme: s.scheme, team: s.team, profile: s.profile, idx: i }
    : { type: 'cpu', ai: s.ai, team: s.team, look: s.look, weapon: s.look.weapon, idx: i }).filter(Boolean);
  if (S.teamMode === 'ffa') built.forEach((s, i) => s.team = i);
  const hs = built.filter(s => s.type === 'human');
  if (hs.length > 1) hs.forEach((s, i) => { if (s.scheme === 'solo' || s.scheme === 'auto') s.scheme = defScheme(i, hs.length); });
  const used = {}; for (const s of hs) { if (used[s.scheme] && SCHEMES[s.scheme].type !== 'touch') return toast('Zwei Spieler nutzen dieselbe Steuerung – unter dem Stick umschalten', 'warn'); used[s.scheme] = 1; }
  if (hs.filter(s => SCHEMES[s.scheme].type === 'touch').length > 1) { const t = hs.filter(s => SCHEMES[s.scheme].type === 'touch'); t[0].scheme = 'touchL'; t[1].scheme = 'touchR'; touchSplit = true; } else touchSplit = false;
  if (k === 'boss') return startGame(new BossMode({ slot: built[0] }));
  if (k === 'survival') return startGame(new SurvivalMode({ slots: built.map(s => Object.assign(s, { team: 0 })), arena: S.arena, base: S.base }));
  if (built.length < 2) return toast('Mindestens 2 Kämpfer nötig', 'warn');
  if (new Set(built.map(s => s.team)).size < 2) return toast('Alle sind im selben Team – Teamfarben ändern', 'warn');
  const maps = [...BATTLE_MAPS, ...Save.data.maps];
  if (k === 'mini') {
    const mg = MINIGAMES.find(m => m.id === cfg.mini);
    if (mg.id === 'soccer') built.forEach((s, i) => s.team = s.team % 2);
    return startGame(mg.make({ slots: built, spiky: S.spiky, physics: Save.data.settings.physics }));
  }
  startGame(new BattleMode({ slots: built, map: S.map === 'random' ? 'random' : maps[S.map], rules: makeRules(S.rules, S.mod), rounds: S.rounds, physics: S.physics }));
}

/* ---------- Figuren-Bühne (Canvas, animiert) ---------- */
let stageRAF = 0;
function stopStage() { cancelAnimationFrame(stageRAF); stageRAF = 0; }
function startStage(cv, S, isBoss) {
  stopStage();
  const c = cv.getContext('2d'); let figs = [], sig = '';
  const build = () => {
    const act = S.slots.map((s, i) => ({ s, i, look: s.type === 'off' ? null : lookOf(s) }));
    const nsig = JSON.stringify(act.map(a => a.look && [a.look.color, a.look.color2, a.look.hat, a.look.lefty, a.look.weapon, a.s.type])) + S.sel;
    if (nsig === sig) return; sig = nsig;
    const oldR = G.rules; G.rules = {};
    figs = act.map(a => a.look ? { i: a.i, f: new Fighter({ x: 0, y: 0, color: a.look.color, color2: a.look.color2, hat: a.look.hat, lefty: a.look.lefty, weapons: [WMAP[a.look.weapon] ? a.look.weapon : 'sword'], team: 0 }), rnd: !WMAP[a.look.weapon] } : { i: a.i, f: null });
    if (isBoss) figs.push({ i: -1, boss: true, f: new Fighter({ x: 0, y: 0, color: '#3a1218', color2: '#5a1a22', hat: 'horns', weapons: ['battleaxe'], team: 1, scale: 1.6 }) });
    G.rules = oldR;
  };
  cv.onclick = e => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, n = figs.length, w = r.width / n;
    const k = Math.floor(x / w); if (figs[k] && figs[k].i >= 0) { S.sel = figs[k].i; showSetup(S.cfg); }
  };
  const loop = t => {
    stageRAF = requestAnimationFrame(loop);
    if (!cv.isConnected) return stopStage();
    const W2 = cv.clientWidth, H2 = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(W2 * dpr) || cv.height !== Math.round(H2 * dpr)) { cv.width = Math.round(W2 * dpr); cv.height = Math.round(H2 * dpr); }
    build();
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W2, H2);
    const n = figs.length, cw = W2 / n, maxS = isBoss ? 1.6 : 1, sc = Math.min(H2 / (190 * maxS + 50), cw / (120 * maxS)), gy = H2 * .8;
    c.fillStyle = '#14122a66'; c.beginPath(); c.ellipse(W2 / 2, gy + 6, W2 * .46, 16, 0, 0, TAU); c.fill();
    const oldR = G.rules, oldT = G.time; G.rules = {}; G.time = t / 1000;
    figs.forEach((o, k) => {
      const cx = cw * (k + .5);
      const selected = o.i === S.sel;
      if (selected) { c.save(); c.globalAlpha = .35 + .15 * Math.sin(t / 250); c.fillStyle = '#ffd34b'; c.beginPath(); c.ellipse(cx, gy + 4, 46 * sc, 12 * sc, 0, 0, TAU); c.fill(); c.restore(); }
      if (!o.f) { c.save(); c.globalAlpha = .4; c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.setLineDash([8, 8]); c.beginPath(); c.arc(cx, gy - 70 * sc, 24 * sc, 0, TAU); c.stroke(); c.restore(); return; }
      const f = o.f; f.dir = cx < W2 / 2 ? 1 : -1; if (n === 1) f.dir = 1;
      f.onGround = true; f.vx = 0; f.charging = false; f.wAng[0] = f.dir > 0 ? -.9 - Math.sin(t / 600 + k) * .15 : Math.PI + .9 + Math.sin(t / 600 + k) * .15;
      f.x = 0; f.y = 0; f.pose(); for (const p of f.pts) { p.x = p.tx; p.y = p.ty + (p === f.pts[0] || p === f.pts[1] ? Math.sin(t / 400 + k) * 1.5 : 0); }
      c.save(); c.translate(cx, gy - 36 * sc * f.baseScale); c.scale(sc, sc);
      if (o.boss) { c.globalAlpha = .95; }
      drawFighter(c, f);
      c.restore();
      if (o.boss) { const qy = gy - 122 * sc * f.baseScale; c.font = '900 40px Arial Black, sans-serif'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = '#14122a'; c.strokeText('?', cx, qy); c.fillStyle = '#ff4b5c'; c.fillText('?', cx, qy); }
      if (o.rnd) { c.save(); c.translate(cx + 30 * sc, gy - 110 * sc); c.font = '900 15px Arial Black, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffd34b'; c.strokeStyle = '#14122a'; c.lineWidth = 4; c.strokeText('?', 0, 0); c.fillText('?', 0, 0); c.restore(); }
    });
    G.rules = oldR; G.time = oldT;
  };
  stageRAF = requestAnimationFrame(loop);
}

/* ---------- Minispiele (Karussell) ---------- */
let mgIndex = 0;
function miniArt(m) {
  const map = { soccer: SOCCER_MAP, metro: MINI_MAPS[1], tetrisk: MAP('', 'neon', [B(100, 820, 1400, 80), B(450, 720, 100, 100, 'relic'), B(700, 620, 50, 200, 'relic'), B(1000, 720, 150, 100, 'relic')], [], []), lava: MAP('', 'lava', [B(200, 700, 1200, 60), B(300, 520, 250, 22), B(1000, 420, 250, 22), B(650, 300, 250, 22)], [LQ(0, 760, 1600, 140, 'lava')], []), king: HAND_MAPS[8], sumo: SUMO_MAP }[m.id];
  const cv = mapThumb(map, 480, 270);
  const c = cv.getContext('2d');
  if (m.id === 'tetrisk') { c.setTransform(.3, 0, 0, .3, 0, 0); for (const [x, y, col] of [[450, 720, '#4dd'], [700, 620, '#e94'], [1000, 720, '#a4e'], [800, 200, '#4d4']]) { c.fillStyle = col; c.fillRect(x, y, 100, 100); c.strokeStyle = '#0006'; c.lineWidth = 6; c.strokeRect(x, y, 100, 100); } c.setTransform(1, 0, 0, 1, 0, 0); }
  return cv;
}
function showMinigames() {
  const n = MINIGAMES.length; mgIndex = (mgIndex + n) % n;
  const card = (m, pos) => el('div', { class: 'mgcard ' + pos, onclick: () => { if (pos === 'cur') showSetup({ kind: 'mini', mini: m.id }); else { mgIndex += pos === 'prev' ? -1 : 1; showMinigames(); } } },
    el('div', { class: 'mgart' }, miniArt(m), el('span', { class: 'mgic', html: ICON(m.ico, 64) })), el('h2', {}, m.name), el('p', {}, m.desc), pos === 'cur' ? el('div', { class: 'mgplay' }, icon('play', 26), 'Spielen') : null);
  screen('minis', topBar('MINISPIELE'),
    el('div', { class: 'carousel' },
      el('button', { class: 'arrowbtn big', onclick: () => { mgIndex--; showMinigames(); }, html: ICON('left', 44) }),
      el('div', { class: 'cards' }, card(MINIGAMES[(mgIndex - 1 + n) % n], 'prev'), card(MINIGAMES[mgIndex], 'cur'), card(MINIGAMES[(mgIndex + 1) % n], 'next')),
      el('button', { class: 'arrowbtn big', onclick: () => { mgIndex++; showMinigames(); }, html: ICON('right', 44) })),
    el('div', { class: 'pager' }, MINIGAMES.map((m, i) => el('i', { class: i === mgIndex ? 'on' : '', onclick: () => { mgIndex = i; showMinigames(); } }))));
}

/* ---------- Battle-Modi (Karten) ---------- */
function showModes() {
  const best = Save.data.survBest;
  const card = (ic, name, desc, fn, badge, cls = '') => el('div', { class: 'modecard ' + cls, onclick: () => { Sfx.play('click'); fn(); } }, badge ? el('span', { class: 'newb' }, badge) : null, el('div', { class: 'mcic', html: ICON(ic, 72) }), el('h3', {}, name), el('p', {}, desc));
  screen('modes', topBar('BATTLE-MODI'),
    el('div', { class: 'modegrid' },
      MODIFIERS.filter(m => m.id !== 'normal').map(m => card(m.ico, m.name, m.desc, () => showSetup({ kind: 'mod', mod: m.id, humans: 1 }), m.id === 'giant' ? 'Neu!' : null)),
      card('wifi', 'LAN-Duell', 'Bis zu 4 Spieler auf verschiedenen Geräten im selben WLAN.', () => showLAN(4)),
      card('trophy', 'Rekorde', SURV_MAPS.map((m, i) => m.name + ': Welle ' + (best[i] || 0)).join(' · ') + ' · Boss: Kapitel ' + Save.data.boss.chapter, () => showRecords(), null, 'rec')));
}
function showRecords() {
  const d = Save.data;
  showModal({ title: 'Rekorde', icon: 'trophy', body: [el('table', { class: 'rectab' },
    SURV_MAPS.map((m, i) => el('tr', {}, el('td', {}, icon('zombie', 26)), el('td', {}, 'Survival – ' + m.name), el('td', {}, 'Welle ' + (d.survBest[i] || 0)))),
    el('tr', {}, el('td', {}, icon('boss', 26)), el('td', {}, 'Boss-Kampf'), el('td', {}, 'Kapitel ' + d.boss.chapter + ', Kampf ' + (d.boss.fight + 1))),
    el('tr', {}, el('td', {}, icon('trophy', 26)), el('td', {}, 'Siege'), el('td', {}, String(d.stats.wins))),
    el('tr', {}, el('td', {}, icon('skull', 26)), el('td', {}, 'K.O.s'), el('td', {}, String(d.stats.kos))),
    el('tr', {}, el('td', {}, icon('swords', 26)), el('td', {}, 'Gespielte Matches'), el('td', {}, String(d.stats.games))))] });
}

/* ---------- Shop ---------- */
function showShop(tab) {
  const d = Save.data;
  const tabs = el('div', { class: 'dtabs big' }, [['weapons', 'Waffen'], ['heads', 'Köpfe'], ['bgs', 'Hintergründe']].map(([k, n]) => el('button', { class: k === tab ? 'on' : '', onclick: () => showShop(k) }, n)));
  let grid;
  if (tab === 'weapons') {
    grid = el('div', {}, ['melee', 'ranged', 'special'].map(cat => [el('h3', { class: 'shoph' }, CAT_NAMES[cat]), el('div', { class: 'shopgrid' }, PLAYABLE.filter(w => w.cat === cat).map(w => {
      const own = d.unlocked.includes(w.id), lv = wLevel(w.id), mast = d.mastery[w.id] || 0;
      const a = w.attack, info = a.t === 'melee' ? `Nahkampf · ${a.dmg} Schaden` : a.t === 'beam' ? `Strahl · ${a.dmg} Schaden` : `Geschoss · ${a.proj.dmg}${a.proj.n > 1 ? '×' + a.proj.n : ''} Schaden`;
      const act = [];
      if (!own) act.push(w.price < 0 ? el('div', { class: 'pricetag' }, icon('lock', 18), 'Lanze Lv 5') : el('button', { class: 'btn gold small', disabled: d.coins < w.price ? true : null, onclick: () => buyConfirm(w.name, w.price, () => { d.unlocked.push(w.id); Save.save(); showShop(tab); }) }, icon('coin', 20), String(w.price)));
      else {
        act.push(el('div', { class: 'stars' }, [0, 1, 2, 3, 4].map(i => el('span', { class: i < lv ? 'on' : '', html: ICON('star', 18) })), lv >= 5 ? el('b', {}, 'EVO') : null));
        if (lv < 5) act.push(el('button', { class: 'btn small', disabled: d.coins < UPG_COST[lv] ? true : null, onclick: () => {
          addCoins(-UPG_COST[lv]); d.wlv[w.id] = lv + 1; Sfx.play('coin');
          if (lv + 1 === 5) { toast(w.name + ' hat sich weiterentwickelt!', 'star'); if (w.id === 'lance' && !d.unlocked.includes('firelance')) { d.unlocked.push('firelance'); toast('Neue Evolutionswaffe: Feuerlanze!', 'bolt'); } }
          Save.save(); showShop(tab);
        } }, 'Upgrade', icon('coin', 18), String(UPG_COST[lv])));
        act.push(el('div', { class: 'mast' }, el('small', {}, 'Meisterschaft ' + Math.min(mast, 25) + '/25'), el('div', { class: 'prog' }, el('i', { style: `width:${Math.min(100, mast * 4)}%` }))));
        if (mast >= 25) act.push(toggle('Meister-Optik', d.masteryOn[w.id] !== false, v => { d.masteryOn[w.id] = v; Save.save(); }));
      }
      return el('div', { class: 'shopcard' + (own ? '' : ' locked') }, weaponIcon(w, 72), el('h4', {}, w.name), el('small', {}, info), el('div', { class: 'skdots' }, w.skills.map(s => el('i', { style: `background:${s.c}`, title: s.name + ' (' + (ROLE_NAMES[s.role] || s.role) + ')' }))), el('div', { class: 'sact' }, act));
    }))]));
  } else if (tab === 'heads') {
    grid = el('div', { class: 'shopgrid' }, HATS.filter(h => h.id !== 'none').map(h => {
      const own = d.hats.includes(h.id), p = d.profiles[0];
      return el('div', { class: 'shopcard' + (own ? '' : ' locked') }, fighterPreview({ color: p.color, color2: p.color2, hat: h.id, lefty: p.lefty }, 96, 'none'), el('h4', {}, h.name),
        own ? el('div', { class: 'owned', html: ICON('check', 28) }) : el('button', { class: 'btn gold small', disabled: d.coins < h.price ? true : null, onclick: () => buyConfirm(h.name, h.price, () => { d.hats.push(h.id); Save.save(); showShop(tab); }) }, icon('coin', 20), String(h.price)));
    }));
  } else {
    grid = el('div', { class: 'shopgrid' }, BGS.map(b => {
      const own = d.bgs.includes(b.id), th = THEMES[b.id];
      return el('div', { class: 'shopcard' + (own ? '' : ' locked') }, el('div', { class: 'bgprev', style: th ? `background:linear-gradient(${th.sky[0]},${th.sky[1]})` : '' }, th ? null : icon('map', 40)), el('h4', {}, b.name),
        own ? el('button', { class: 'btn small ' + (d.bg === b.id ? 'gold' : 'sec'), onclick: () => { d.bg = b.id; Save.save(); showShop(tab); } }, d.bg === b.id ? 'Aktiv' : 'Auswählen')
          : el('button', { class: 'btn gold small', disabled: d.coins < b.price ? true : null, onclick: () => buyConfirm(b.name, b.price, () => { d.bgs.push(b.id); Save.save(); showShop(tab); }) }, icon('coin', 20), String(b.price)));
    }));
  }
  screen('shop', topBar('SHOP'), tabs, el('p', { class: 'sub center' }, tab === 'weapons' ? 'Upgrades kosten zusammen 980 Münzen pro Waffe (Level 5 = Evolution) und lassen sich in den Einstellungen für faire Duelle abschalten. Meister-Optik ist rein kosmetisch.' : tab === 'heads' ? 'Köpfe, Hüte und Masken für alle Sticks.' : 'Hintergrund für alle Arenen.'), grid);
}

/* ---------- Einstellungen ---------- */
function showSettings() {
  const s = Save.data.settings, set = (k, v) => { s[k] = v; Save.save(); };
  let armed = false;
  screen('settings', topBar('EINSTELLUNGEN'), el('div', { class: 'setgrid' },
    el('div', { class: 'card wide' }, el('h3', {}, 'Sprache'), langPicker(showSettings)),
    el('div', { class: 'card' }, el('h3', {}, 'Match-Regeln (Standard)'),
      toggle('Schwerkraft', s.gravity, v => set('gravity', v), 'grav'), toggle('Instant-KO bei Wasser/Lava', s.instantKO, v => set('instantKO', v), 'lava'), toggle('Energieschild (aus = Ducken)', s.shield, v => set('shield', v), 'shield'),
      el('label', { class: 'fld' }, icon('bolt', 26), el('span', {}, 'Physik-Profil'), el('select', { onchange: e => set('physics', e.target.value) }, Object.entries(Phys.presets).map(([k, p]) => el('option', { value: k, selected: s.physics === k ? 'selected' : null }, p.name)))),
      el('p', { class: 'sub' }, 'Die Retro-Profile halten ältere Physik- und Balancing-Stände spielbar.')),
    el('div', { class: 'card' }, el('h3', {}, 'Spiel'),
      toggle('Ein-Stick-Steuerung', s.oneStick !== false, v => set('oneStick', v), 'gamepad'),
      toggle('Waffen-Upgrades im Kampf', s.upgrades, v => set('upgrades', v), 'star'), toggle('Schadenszahlen', s.dmgNums, v => set('dmgNums', v), 'info'),
      NativeRender.available() ? toggle('Natives Rendering (Swift/Metal)', s.nativeRender !== false, v => set('nativeRender', v), 'bolt') : null,
      el('label', { class: 'fld' }, icon('volume', 26), el('span', {}, 'Lautstärke'), el('input', { type: 'range', min: 0, max: 1, step: .05, value: s.volume, oninput: e => { set('volume', +e.target.value); Sfx.play('click'); } })),
      el('button', { class: 'btn red', onclick: e => { if (!armed) { armed = true; e.currentTarget.lastChild.textContent = tr('Wirklich alles löschen? Nochmal tippen'); return; } Save.reset(); toast('Spielstand zurückgesetzt', 'trash'); showMain(); } }, icon('trash', 22), el('span', {}, 'Spielstand zurücksetzen'))),
    remapCard(),
    el('div', { class: 'card wide' }, el('h3', {}, 'Steuerung'),
      el('table', { class: 'keys' }, Object.values(SCHEMES).map(v => el('tr', {}, el('td', {}, icon(v.type === 'pad' ? 'gamepad' : v.type === 'touch' ? 'hand' : 'keyboard', 24)), el('td', {}, v.name)))),
      el('p', { class: 'sub' }, 'Steuerung wird automatisch erkannt: Spielst du allein, funktionieren Tastatur, Controller und Touch gleichzeitig. Bei mehreren Spielern wird die Tastatur aufgeteilt; wer einen Controller benutzt, wird gefragt, welcher Spieler er ist.'), el('p', { class: 'sub' }, 'Ein-Stick-Steuerung (Touch und Controller): Der Stick lenkt deinen ausgestreckten Waffenarm, die Waffe sitzt am hinteren Ende in der Hand und trifft, sobald sie einen Gegner berührt. Fernwaffen schießen ständig in die Richtung, in die Hand und Waffe zeigen. Stick loslassen = Skill in die zuletzt gehaltene Richtung, danach fallen die Arme herunter. Stick oben halten = immer wieder springen, runter = Schild. Treffer schieben ein kleines Stück zurück.'), el('p', { class: 'sub' }, 'Maus (PC): Die Waffe zeigt mit der Spitze immer zum Mauszeiger. Linksklick = Angriff, Rechtsklick = Skill.'), el('p', { class: 'sub' }, 'Springen: Hoch oder Sprung-Knopf halten – voll geladen springst du automatisch, früh loslassen ergibt einen kürzeren Sprung. In der Luft: runter = schneller fallen. Am Boden: runter = Energieschild (3 Treffer). Ein Skill-Druck wird kurz gemerkt, bis ein Skill bereit ist. Touch-Knöpfe lassen sich im Pausemenü verschieben.'))));
}

/* ---------- Tastenbelegung (Remapping) ---------- */
let REMAP_TAB = 'solo';
function remapCard() {
  const tabs = [['solo', 'Allein'], ['kb1', 'Spieler 1'], ['kb2', 'Spieler 2'], ['kb3', 'Spieler 3'], ['kb4', 'Spieler 4'], ['pad', 'Controller']];
  const isPad = REMAP_TAB === 'pad', pm = padMap();
  const rows = (isPad ? PAD_ACTIONS : KB_ACTIONS).map(([a, label]) => {
    const cur = isPad ? pm[a].map(i => PAD_NAMES[i] || ('Taste ' + i)) : SCHEMES[REMAP_TAB][a].map(keyLabel);
    return el('div', { class: 'remaprow' }, el('span', { class: 'ra' }, label), el('span', { class: 'keys' }, cur.map(k => el('kbd', { html: k.replace(/</g, '&lt;') }))),
      el('button', { class: 'btn small', onclick: () => captureKey(REMAP_TAB, a, label) }, icon('pencil', 16), el('span', {}, 'Ändern')));
  });
  return el('div', { class: 'card wide', id: 'remapcard' }, el('h3', {}, 'Tasten belegen'),
    el('div', { class: 'dtabs' }, tabs.map(([k, n]) => el('button', { class: k === REMAP_TAB ? 'on' : '', onclick: () => { REMAP_TAB = k; refreshRemap(); } }, n))),
    el('div', { class: 'remaplist' }, rows),
    el('div', { class: 'row' }, el('span', { class: 'sub' }, isPad ? 'Gilt für alle Controller. Steuerkreuz links/rechts und Stick bewegen immer.' : 'Allein = Steuerung, wenn nur ein Spieler am Gerät spielt.'),
      el('button', { class: 'btn sec small', onclick: () => { resetKeymap(REMAP_TAB); refreshRemap(); toast('Standardbelegung wiederhergestellt', 'reroll'); } }, icon('reroll', 16), el('span', {}, 'Standard'))));
}
function refreshRemap() { const c = $('#remapcard'); if (c) c.replaceWith(remapCard()); }
function captureKey(id, action, label) {
  const isPad = id === 'pad'; let raf = 0;
  const done = () => { document.removeEventListener('keydown', onKey, true); cancelAnimationFrame(raf); closeModal(); refreshRemap(); };
  const onKey = e => {
    e.preventDefault(); e.stopPropagation();
    if (e.code === 'Escape') return done();
    if (isPad) return;
    const clash = KB_ACTIONS.find(([a]) => a !== action && SCHEMES[id][a].includes(e.code));
    setKey(id, action, e.code); done();
    toast(tr(label) + ': ' + keyLabel(e.code) + (clash ? ' – ' + tr('auch belegt für') + ' ' + tr(clash[1]) : ''), clash ? 'warn' : 'check');
  };
  document.addEventListener('keydown', onKey, true);
  if (isPad) {
    const held = Pads.pressedButton();
    const poll = () => { const b = Pads.pressedButton(); if (b >= 0 && b !== held) { setPadButton(action, b); done(); toast(tr(label) + ': ' + (PAD_NAMES[b] || b), 'check'); return; } raf = requestAnimationFrame(poll); };
    raf = requestAnimationFrame(poll);
  }
  showModal({ title: label, icon: isPad ? 'gamepad' : 'keyboard', body: [el('p', {}, isPad ? 'Drücke jetzt die gewünschte Controller-Taste …' : 'Drücke jetzt die gewünschte Taste …'), el('p', { class: 'sub' }, 'Esc = abbrechen')],
    buttons: [{ label: 'Abbrechen', cls: 'sec', fn: () => done() }], onClose: () => done() });
}

/* ---------- LAN & SuperLAN ---------- */
const LS = { map: 'random', mod: 'normal', teams: 'ffa', cpus: 0, local: 1, joinPlayers: 1, ip: '', code: '' };
function showLAN(max) {
  const isSuper = max > 4, title = isSuper ? 'SUPERLAN' : 'LAN-DUELL';
  const back = () => { Net.leave(); touchSplit = false; isSuper ? showMain() : showModes(); };
  if (!Net.available()) {
    return screen('lan', topBar(title, back), el('div', { class: 'card center narrow' }, icon('info', 56),
      el('p', {}, 'Für LAN muss das Spiel über den mitgelieferten Server laufen oder als App gestartet sein.'),
      el('p', {}, 'Am PC: ', el('code', {}, 'start.sh'), ' oder ', el('code', {}, 'python3 server.py'), ' im Spielordner starten. Andere Geräte öffnen ', el('code', {}, 'http://<IP>:8765'), '.'),
      el('p', { class: 'sub' }, 'Alle anderen Modi funktionieren komplett offline.')));
  }
  const render = () => {
    if (G.running && !(G.mode && G.mode.demo)) return;
    if (Net.role === 'host') {
      const total = Net.playerCount(), cl = Object.values(Net.clients);
      const local = Save.data.profiles.slice(0, Net.hostLocal);
      return screen('lan', topBar(title, back), el('div', { class: 'lanhost' },
        el('div', { class: 'card' }, el('small', {}, 'RAUM-CODE'), el('div', { class: 'bigcode' }, Net.code || '····'),
          el('p', {}, Net.isApp ? 'Mitspieler öffnen die App → LAN → Beitreten mit IP ' : 'Mitspieler öffnen im Browser ', el('b', {}, Net.isApp ? (Net.ip || '…') : location.host), Net.isApp ? ' und dem Code.' : ' → LAN → Beitreten.'),
          el('p', { class: 'sub' }, 'Jedes Gerät bringt 1–2 Spieler mit. Platz: ' + total + ' / ' + max)),
        el('div', { class: 'card' }, el('h3', {}, 'Spieler'),
          el('div', { class: 'plist' },
            local.map((p, i) => el('div', { class: 'pl' }, el('i', { style: `background:${p.color}` }), p.name, el('small', {}, i === 0 && Net.hostLocal === 1 ? 'Host' : 'Host · ' + SCHEME_SHORT['kb' + (i + 1)]))),
            cl.flatMap(c => c.players.map(p => el('div', { class: 'pl' }, el('i', { style: `background:${p.color}` }), p.name, el('small', {}, 'Gerät ' + c.id)))),
            Array.from({ length: Math.min(LS.cpus, max - total) }, (_, i) => el('div', { class: 'pl cpu' }, icon('cpu', 20), 'CPU ' + (i + 1)))),
          el('div', { class: 'row' }, el('span', {}, 'Spieler an diesem PC'), seg([1, 2, 3, 4].map(n => [n, String(n)]), Net.hostLocal, v => { if (Net.playerCount() - Net.hostLocal + v > max) return toast('Raum wäre zu voll', 'warn'); Net.hostLocal = v; render(); }, 'small'))),
        el('div', { class: 'card' }, el('h3', {}, 'Match'),
          el('label', { class: 'fld' }, icon('map', 26), el('span', {}, 'Arena'), el('select', { onchange: e => LS.map = e.target.value }, el('option', { value: 'random' }, 'Zufall (ausgewählte Arenen)'), HAND_MAPS.map((m, i) => el('option', { value: i, selected: LS.map == i ? 'selected' : null }, m.name)))),
          el('label', { class: 'fld' }, icon('flask', 26), el('span', {}, 'Modus'), el('select', { onchange: e => LS.mod = e.target.value }, MODIFIERS.map(m => el('option', { value: m.id, selected: LS.mod === m.id ? 'selected' : null }, m.name)))),
          el('label', { class: 'fld' }, icon('team', 26), el('span', {}, 'Teams'), el('select', { onchange: e => LS.teams = e.target.value }, [['ffa', 'Jeder gegen jeden'], ['2', '2 Teams'], ['4', '4 Teams']].map(([v, n]) => el('option', { value: v, selected: LS.teams === v ? 'selected' : null }, n)))),
          el('label', { class: 'fld' }, icon('cpu', 26), el('span', {}, 'CPUs auffüllen'), el('select', { onchange: e => { LS.cpus = +e.target.value; render(); } }, Array.from({ length: max }, (_, n) => el('option', { value: n, selected: LS.cpus === n ? 'selected' : null }, n)))),
          el('button', { class: 'gobtn', onclick: startLanMatch.bind(null, max) }, 'GO!'))));
    }
    if (Net.role === 'client') {
      const lob = Net.lobby;
      return screen('lan', topBar(title, back), el('div', { class: 'card center narrow' }, icon(Net.myId ? 'check' : 'wifi', 56),
        el('h3', {}, Net.myId ? 'Verbunden!' : 'Verbinde …'),
        lob ? el('div', { class: 'plist' }, lob.names.map(n => el('div', { class: 'pl' }, icon('user', 20), n))) : null,
        el('p', { class: 'sub' }, 'Warte, bis der Host startet. Steuerung: ' + Net.ctrls.map(c => SCHEMES[c.scheme].name).join(' + '))));
    }
    screen('lan', topBar(title, back), el('div', { class: 'lanchoice' },
      (isSuper ? strongDevice() : (isDesktop || Net.isApp)) ? el('div', { class: 'card' }, icon('superlan', 64), el('h3', {}, 'Raum hosten'), el('p', {}, isSuper ? 'Bis zu 32 Spieler. Dieses Gerät berechnet das Spiel.' : 'Bis zu 4 Spieler. Dieses Gerät berechnet das Spiel.'),
        el('div', { class: 'row' }, el('span', {}, 'Spieler an diesem Gerät'), seg([1, 2, 3, 4].slice(0, isSuper ? 4 : 2).map(n => [n, String(n)]), LS.local, v => { LS.local = v; render(); }, 'small')),
        el('button', { class: 'btn gold', onclick: () => Net.host(render, max, LS.local) }, icon('play', 22), el('span', {}, 'Hosten'))) : null,
      el('div', { class: 'card' }, icon('wifi', 64), el('h3', {}, 'Beitreten'),
        el('input', { type: 'text', class: 'bigin', placeholder: 'IP des Hosts', value: LS.ip || (Net.isApp ? (localStorage.getItem('sd_lan_ip') || '') : location.host), oninput: e => LS.ip = e.target.value }),
        el('input', { type: 'text', class: 'bigin', placeholder: 'Raum-Code', value: LS.code, inputmode: 'numeric', oninput: e => LS.code = e.target.value }),
        el('div', { class: 'row' }, el('span', {}, 'Spieler an diesem Gerät'), seg([[1, '1'], [2, '2']], LS.joinPlayers, v => { LS.joinPlayers = v; render(); }, 'small')),
        el('p', { class: 'sub' }, LS.joinPlayers === 2 ? (isTouch ? 'Zwei Spieler am Handy: linke und rechte Bildschirmhälfte.' : 'Spieler 1: WASD + F/G · Spieler 2: Pfeile + . / -') : (isTouch ? 'Steuerung: Touch-Joystick' : 'Steuerung: WASD/Pfeile + F/J, Skill G/K')),
        el('button', { class: 'btn gold', onclick: () => {
          const ip = (LS.ip || (Net.isApp ? localStorage.getItem('sd_lan_ip') || '' : location.host)).trim();
          if (!LS.code.trim()) return toast('Bitte den Raum-Code eingeben', 'warn');
          if (Net.isApp && !ip) return toast('Bitte die IP des Hosts eingeben', 'warn');
          if (Net.isApp) localStorage.setItem('sd_lan_ip', ip);
          const players = LS.joinPlayers === 2 ? [0, 1].map(i => ({ scheme: defScheme(i, 2), profile: i })) : [{ scheme: 'auto', profile: 0 }];
          Net.join(LS.code, render, Net.isApp ? ip : (ip === location.host ? '' : ip), players);
        } }, icon('right', 22), el('span', {}, 'Beitreten')))));
  };
  render();
}
function startLanMatch(max) {
  const local = Array.from({ length: Net.hostLocal }, (_, i) => ({ type: 'human', scheme: defScheme(i, Net.hostLocal), profile: i }));
  const slots = [...local, ...Net.lanSlots()];
  for (let i = 0; i < LS.cpus && slots.length < max; i++) slots.push({ type: 'cpu', ai: 2, look: randomLook(i), weapon: 'random' });
  if (slots.length < 2) return toast('Noch keine Mitspieler verbunden', 'warn');
  const nt = LS.teams === 'ffa' ? 0 : +LS.teams;
  slots.forEach((s, i) => s.team = nt ? i % nt : i);
  startGame(new BattleMode({ slots, map: LS.map === 'random' ? 'random' : HAND_MAPS[+LS.map], pool: HAND_MAPS, rules: makeRules({ gravity: true, instantKO: Save.data.settings.instantKO, shield: true }, LS.mod), rounds: 3, physics: 'modern' }));
}

/* ---------- Ergebnis-, Upgrade-, Boss- und Pausen-Dialoge ---------- */
function showResults(o) {
  const m = G.mode, fromEd = m && m.cfg && m.cfg.fromEditor;
  showModal({
    title: o.title, icon: 'trophy', noClose: true, body: [o.sub ? el('p', {}, o.sub) : null, o.rw ? el('div', { class: 'reward' }, icon('coin', 34), el('b', {}, '+' + o.rw.coins), icon('star', 34), el('b', {}, '+' + o.rw.xp + ' XP')) : null].filter(Boolean),
    buttons: [o.again ? { label: o.againLabel || 'Nochmal', cls: 'green', icon: 'reroll', fn: o.again } : null, fromEd ? { label: 'Zum Editor', icon: 'map', fn: () => { G.running = false; Editor.open(fromEd); } } : null, { label: 'Hauptmenü', cls: 'sec', icon: 'home', fn: quitToMenu }].filter(Boolean)
  });
}
function showUpgradePick(mode) {
  G.paused = true; let pi = 0;
  const draw = () => {
    const p = mode.players[pi], opts = shuffle(SURV_UPS.slice()).slice(0, 3);
    showModal({
      title: 'Welle ' + mode.wave + ' geschafft!', icon: 'check', noClose: true, wide: true,
      body: [el('p', {}, el('b', { style: `color:${p.color}` }, p.name), ' wählt ein Upgrade:'), el('div', { class: 'upgs' }, opts.map(u => el('button', { class: 'upg', onclick: () => {
        u.f(p); Sfx.play('coin'); toast(p.name + ': ' + u.name, 'star'); pi++;
        if (pi >= mode.players.length) { closeModal(); G.paused = false; mode.afterPick(); } else draw();
      } }, icon('star', 40), el('b', {}, u.name))))],
      buttons: [{ label: 'Neu würfeln', cls: 'gold', icon: 'reroll', price: 10, keep: true, disabled: Save.data.coins < 10, fn: () => { addCoins(-10); draw(); } }]
    });
  };
  draw();
}
function showBossContinue(mode) {
  G.paused = true;
  showModal({
    title: 'Du wurdest besiegt!', icon: 'skull', noClose: true, body: [el('p', {}, 'Boss-HP: ' + Math.max(0, Math.round(mode.boss.hp)) + ' / ' + mode.boss.maxHp)],
    buttons: [{ label: 'Weiterkämpfen', cls: 'gold', price: 30, disabled: Save.data.coins < 30, fn: () => mode.revive() }, { label: 'Aufgeben', cls: 'sec', fn: () => mode.lose() }]
  });
}
function togglePause() {
  if (!G.running || !G.mode || G.mode.demo || G.mode.done) return;
  if (G.pauseOpen) { G.pauseOpen = false; G.paused = false; closeModal(); return; }
  if (!ov().classList.contains('hidden')) return;
  G.pauseOpen = true; G.paused = true; const m = G.mode;
  showModal({
    title: 'Pause', icon: 'pause', onClose: () => { G.pauseOpen = false; G.paused = false; },
    buttons: [{ label: 'Weiter', cls: 'green', icon: 'play', fn: () => { G.pauseOpen = false; G.paused = false; } },
    { label: 'Neustart', icon: 'reroll', fn: () => { G.pauseOpen = false; startGame(new m.constructor(m.cfg)); } },
    m.cfg && m.cfg.fromEditor ? { label: 'Zum Editor', icon: 'map', fn: () => { G.pauseOpen = false; G.running = false; Editor.open(m.cfg.fromEditor); } } : null,
    TouchUI.active().length ? { label: 'Steuerung verschieben', icon: 'move', fn: startTouchEdit } : null,
    { label: 'Hauptmenü', cls: 'sec', icon: 'home', fn: () => { G.pauseOpen = false; if (Net.role) Net.leave(); quitToMenu(); } }].filter(Boolean)
  });
}
window.onGameKey = e => {
  if (e.code !== 'Escape' || Editor.active) return;
  if ($('#drawer')) return closeDrawer();
  if (G.client) { Net.leave(); quitToMenu(); return; }
  if (G.mode && G.mode.demo) { if (!ov().classList.contains('hidden')) closeModal(); return; }
  togglePause();
};

/* ---------- Touch-Steuerung verschieben (aus dem Pausemenü) ---------- */
function startTouchEdit() {
  TouchUI.edit = true; G.paused = true; G.pauseOpen = false; closeModal();
  const bar = el('div', { id: 'touchedit' }, el('span', {}, 'Ziehe Joystick und Knöpfe an die gewünschte Stelle'),
    el('button', { class: 'btn sec small', onclick: () => { TouchUI.resetLayout(); } }, icon('reroll', 18), el('span', {}, 'Zurücksetzen')),
    el('button', { class: 'btn gold small', onclick: () => { TouchUI.edit = false; Save.save(); bar.remove(); togglePause(); } }, icon('check', 18), el('span', {}, 'Fertig')));
  document.body.append(bar);
}

/* ---------- Controller-Zuordnung: „Welcher Spieler bist du?“ ---------- */
const PadPrompt = {
  open: null, sel: 0, nav: 0,
  /** lokale Spieler im aktuellen Zusammenhang (Spiel, Match-Setup, LAN-Mitspieler) */
  players() {
    if (G.client && Net.ctrls && Net.ctrls.length > 1) return Net.ctrls.map((c, k) => ({ name: Save.data.profiles[k].name, color: Save.data.profiles[k].color, get: () => c.scheme, set: sc => { c.scheme = sc; } }));
    if (G.running && G.mode && !G.mode.demo && !G.client) {
      const fs = G.fighters.filter(f => f.ctrl);
      return fs.map(f => ({ name: f.name, color: f.color, get: () => f.ctrl.scheme, set: sc => { f.ctrl.scheme = sc; const cs = G.mode.cfg && G.mode.cfg.slots && G.mode.cfg.slots.find(x => x.idx === f.slot.idx && x.type === 'human'); if (cs) cs.scheme = sc; } }));
    }
    const S = CUR_SETUP;
    if (S && scr().classList.contains('setup') && !scr().classList.contains('hidden')) return S.slots.filter(x => x.type === 'human').map(x => { const l = lookOf(x); return { name: l.name, color: l.color, get: () => x.scheme, set: sc => { x.scheme = sc; x.manual = true; showSetup(S.cfg); } }; });
    return [];
  },
  check() {
    if (this.open != null) return this.tick();
    if (Editor.active) return;
    for (const i of Pads.activity()) {
      if (Pads.assigned[i]) continue;
      const ps = this.players(); if (ps.length < 2) continue;    // allein: Controller funktioniert automatisch
      if (ps.some(p => p.get() === 'pad' + (i + 1))) { Pads.assigned[i] = true; continue; }
      this.show(i, ps); break;
    }
  },
  show(i, ps) {
    this.open = i; this.sel = 0; this.ps = ps; this.wasPaused = G.paused; if (G.running) G.paused = true;
    this.render();
  },
  render() {
    const i = this.open;
    showModal({ title: tr('Controller {0} erkannt').replace('{0}', i + 1), icon: 'gamepad', noClose: true,
      body: [el('p', {}, 'Welcher Spieler bist du?'), el('div', { class: 'padpick' }, this.ps.map((p, k) => el('button', { class: 'padp' + (k === this.sel ? ' hl' : ''), style: `--pc:${p.color}`, onclick: () => this.assign(k) }, el('i', {}), el('span', {}, p.name)))),
        el('p', { class: 'sub' }, 'Am Controller: links/rechts wählen, A bestätigen, B abbrechen')],
      buttons: [{ label: 'Nicht zuweisen', cls: 'sec', fn: () => this.close(true) }] });
  },
  tick() {
    const gp = Pads.get(this.open); if (!gp) return this.close(false);
    const b = k => !!(gp.buttons[k] && gp.buttons[k].pressed), ax = gp.axes[0] || 0;
    const dir = (b(15) || ax > .6) ? 1 : (b(14) || ax < -.6) ? -1 : 0;
    if (dir && dir !== this.nav) { this.sel = (this.sel + dir + this.ps.length) % this.ps.length; this.render(); }
    this.nav = dir;
    if (b(0) && !this.aHeld) this.aHeld = 'down';
    else if (!b(0) && this.aHeld === 'down') { this.aHeld = null; return this.assign(this.sel); }
    if (b(1)) return this.close(true);
  },
  assign(k) {
    const i = this.open, sc = 'pad' + (i + 1), p = this.ps[k];
    for (const o of this.ps) if (o !== p && o.get() === sc) o.set('auto');
    p.set(sc); Pads.assigned[i] = true; toast(tr('Controller {0} → {1}').replace('{0}', i + 1).replace('{1}', p.name), 'gamepad');
    this.close(false);
  },
  close(skip) {
    if (skip && this.open != null) Pads.assigned[this.open] = 'skip';
    this.open = null; this.aHeld = null; closeModal(); if (G.running && !this.wasPaused) G.paused = false;
  }
};

/* ---------- Hauptschleife ---------- */
const STEP = 1 / 60; let lastT = performance.now(), acc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
  const pb = $('#pausebtn'), inGame = G.running && G.mode && !G.mode.demo && !Editor.active;
  if (pb) pb.style.display = inGame && !TouchUI.edit ? 'flex' : 'none';
  PadPrompt.check();
  try {
    if (Editor.active) { G.time += dt; updateBlocks(dt); Editor.render(); return; }
    if (!G.running) return;
    if (G.client) Net.clientFrame(dt);
    else if (!G.paused) {
      acc += dt; let n = 0;
      while (acc >= STEP && n < 5) { stepGame(STEP); acc -= STEP; n++; }
      if (n >= 5) acc = 0;
      if (Net.role === 'host') Net.hostFrame();
    }
    render();
  } catch (err) { console.error(err); }
}
function init() {
  Save.load(); applyKeymap(); initRender();
  document.body.append(el('button', { id: 'pausebtn', title: 'Pause', onclick: () => { if (G.client) { Net.leave(); quitToMenu(); } else togglePause(); }, html: ICON('pause', 30) }));
  showMain(); requestAnimationFrame(loop);
  setTimeout(() => { if (dailyState().claimable && !(G.running && G.mode && !G.mode.demo) && ov().classList.contains('hidden')) showDaily(); }, 500);
  addEventListener('gamepadconnected', e => toast('Gamepad ' + (e.gamepad.index + 1) + ' verbunden', 'gamepad'));
}
init();

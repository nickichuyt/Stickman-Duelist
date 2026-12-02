'use strict';
/* ===== Menüs, Overlays, Hauptschleife ===== */
const scr = () => $('#screen'), ov = () => $('#overlay');
function hideMenus() { scr().classList.add('hidden'); ov().classList.add('hidden'); }
function screen(...kids) { const s = scr(); s.innerHTML = ''; s.classList.remove('hidden'); ov().classList.add('hidden'); s.append(...kids.flat()); s.scrollTop = 0; }
function topbar() {
  const d = Save.data, need = xpNeed(d.level);
  return el('div', { class: 'topbar' },
    el('span', { class: 'chip' }, '🪙 ' + d.coins),
    el('span', { class: 'chip' }, '⭐ Level ' + d.level, el('span', { class: 'xpbar' }, el('i', { style: `width:${100 * d.xp / need}%` }))),
    el('span', { class: 'chip' }, '🎁 Login-Serie: Tag ' + (d.streak || 1) + '/3'),
    el('span', { class: 'chip' }, '🏆 Siege: ' + d.stats.wins + ' · K.O.s: ' + d.stats.kos));
}
function backBtn(fn = showMain) { return el('div', { class: 'back' }, el('button', { class: 'btn sec', onclick: () => { Sfx.play('click'); fn(); } }, '← Zurück')); }
function quitToMenu() { G.running = false; G.paused = false; G.client = false; ov().classList.add('hidden'); showMain(); }

/* ===== Hauptmenü ===== */
function showMain() {
  G.running = false; Editor.active = false;
  const lv = Save.data.level;
  const tile = (ico, name, desc, fn, locked) => el('div', { class: 'tile' + (locked ? ' locked' : ''), onclick: () => { Sfx.play('click'); fn(); } }, el('span', { class: 'ico' }, ico), el('h3', {}, name), el('p', {}, desc));
  screen(
    topbar(),
    el('div', { style: 'text-align:center' }, el('h1', { class: 'logo' }, GAME_NAME.toUpperCase()), el('p', { class: 'sub' }, 'Ragdoll-Duelle · 67 Waffen · 46 Arenen · 1–4 Spieler')),
    el('div', { class: 'grid' },
      tile('⚔️', 'Battle', '1–4 Spieler lokal + CPU. Freie Teams über die Farbkreise (2v2, 3v1, Jeder gegen jeden).', () => showBattleSetup({})),
      tile('🧟', 'Survival', 'Wellen aus Zombies und Kriegern, Upgrades zwischen den Wellen, Solo oder Koop.', showSurvival),
      tile('👑', 'Boss-Modus', lv >= 12 ? `Turnier-Kapitel mit 5 Kämpfen gegen riesige Bosse mit zwei Waffen. Kapitel ${Save.data.boss.chapter}.` : `Wird ab Level 12 freigeschaltet (du bist Level ${lv}).`, () => lv >= 12 ? showBoss() : toast('🔒 Der Boss-Modus wird ab Level 12 freigeschaltet.'), lv < 12),
      tile('🎮', 'Minispiele', 'Fußball, Metro Surfer, Tetrisk, Lavaflut, Gipfelsturm, Sumo-Ring.', showMinigames),
      tile('🧪', 'Battle-Modi', '7 Regel-Modifikatoren: Ohne HP, Instant-KO, Schwerelos, Schildstart, Double Trouble …', showModifiers),
      tile('🛠️', 'Map-Editor', 'Eigene Arenen bauen, speichern und spielen. Eis, Lava, Portale, Laser, Stacheln …', () => Editor.open()),
      tile('📡', 'LAN (Beta)', 'Mehrspieler über dasselbe WLAN auf getrennten Geräten.', showLAN),
      tile('🗡️', 'Arsenal', 'Waffen freischalten, aufwerten und meistern.', () => showArsenal('melee')),
      tile('🎨', 'Anpassen', 'Farben, Hüte, Masken und Hintergründe.', showCustomize),
      tile('⚙️', 'Einstellungen', 'Match-Regeln, Physik-Profile (Retro-Editionen), Steuerung, Lautstärke.', showSettings)),
    el('p', { class: 'sub', style: 'text-align:center;margin-top:18px' }, 'Steuerung: Richtung = laufen · ↑ halten = Sprung aufladen · ↓ halten = Energieschild · Angriff · Skill (am Gamepad/Touch: Stick schnippen)'));
}

/* ===== Spieler-Slots ===== */
const AI_NAMES = ['', 'Leicht', 'Mittel', 'Schwer', 'Profi'];
function weaponOptions(human, sel) {
  const pool = weaponPool(human);
  return [el('option', { value: 'random', selected: sel === 'random' ? 'selected' : null }, '🎲 Zufall'),
  ...['melee', 'ranged', 'special'].map(cat => el('optgroup', { label: CAT_NAMES[cat] }, pool.filter(w => w.cat === cat).map(w => el('option', { value: w.id, selected: sel === w.id ? 'selected' : null }, w.name))))];
}
function slotEditor(slots, opts, rerender) {
  return el('div', { class: 'slots' }, slots.map((s, i) => {
    const off = s.type === 'off', prof = s.profile != null ? Save.data.profiles[s.profile] : null;
    const card = el('div', { class: 'slot' + (off ? ' off' : '') },
      el('b', { style: `color:${s.type === 'human' && prof ? prof.color : s.type === 'lan' ? '#ffd34b' : '#ccc'}` }, s.type === 'lan' ? '📡 ' + s.lanProfile.name : 'Slot ' + (i + 1)));
    if (s.type !== 'lan') {
      card.append(el('label', {}, 'Typ'), el('select', { onchange: e => { s.type = e.target.value; if (s.type === 'human' && s.profile == null) s.profile = Math.min(i, 3); rerender(); } },
        ['human', 'cpu', ...(opts.allowOff === false || i < (opts.minSlots || 2) ? [] : ['off'])].map(t => el('option', { value: t, selected: s.type === t ? 'selected' : null }, { human: '🧑 Mensch', cpu: '🤖 CPU', off: '— Aus' }[t]))));
    }
    if (s.type === 'human') {
      card.append(el('label', {}, 'Profil'), el('select', { onchange: e => { s.profile = +e.target.value; rerender(); } }, Save.data.profiles.map((p, k) => el('option', { value: k, selected: s.profile === k ? 'selected' : null }, p.name))));
      card.append(el('label', {}, 'Steuerung'), el('select', { onchange: e => s.scheme = e.target.value }, Object.entries(SCHEMES).map(([k, v]) => el('option', { value: k, selected: s.scheme === k ? 'selected' : null }, v.name))));
    }
    if (s.type === 'cpu') card.append(el('label', {}, 'Stärke'), el('select', { onchange: e => s.ai = +e.target.value }, [1, 2, 3, 4].map(k => el('option', { value: k, selected: (s.ai || Save.data.settings.cpu) === k ? 'selected' : null }, AI_NAMES[k]))));
    if (!off && opts.teams !== false) card.append(el('label', {}, 'Team (Farbkreis)'), el('div', { class: 'circles' }, [0, 1, 2, 3].map(t => el('span', { class: s.team === t ? 'sel' : '', style: `background:${TEAM_COLORS[t]}`, title: TEAM_NAMES[t], onclick: () => { s.team = t; rerender(); } }))));
    if (!off && opts.weapons !== false) card.append(el('label', {}, 'Waffe'), el('select', { onchange: e => s.weapon = e.target.value }, weaponOptions(s.type === 'human', s.weapon || 'random')));
    return card;
  }));
}
function defaultSlots(n = 4, humans = 1) {
  return Array.from({ length: n }, (_, i) => ({ type: i < humans ? 'human' : (i < 2 ? 'cpu' : 'off'), scheme: i === 0 ? (isTouch ? 'touch' : 'solo') : 'kb' + (i + 1), team: i, weapon: 'random', profile: i < humans ? i : null, ai: 0 }));
}
function fixSchemes(slots) {
  const hs = slots.filter(s => s.type === 'human');
  if (hs.length > 1) hs.forEach(s => { if (s.scheme === 'solo') s.scheme = 'kb1'; });
  const used = new Set(); for (const s of hs) { if (used.has(s.scheme) && s.scheme !== 'touch') toast('⚠️ Zwei Spieler nutzen dieselbe Steuerung!'); used.add(s.scheme); }
}
function cleanSlots(slots) { return slots.filter(s => s.type !== 'off').map(s => Object.assign({}, s)); }

/* ===== Battle-Setup ===== */
let BS = null;
function showBattleSetup(o) {
  if (!BS) BS = { slots: defaultSlots(4, 1), map: 'random', mod: 'normal', rounds: 3, physics: Save.data.settings.physics, rules: { gravity: Save.data.settings.gravity, instantKO: Save.data.settings.instantKO, shield: Save.data.settings.shield } };
  if (o.mod) BS.mod = o.mod;
  const re = () => showBattleSetup({});
  const allMaps = [...BATTLE_MAPS, ...Save.data.maps];
  const mapGrid = el('div', { class: 'maps' },
    el('div', { class: 'mapc' + (BS.map === 'random' ? ' sel' : ''), onclick: () => { BS.map = 'random'; re(); } }, el('div', { style: 'height:70px;display:flex;align-items:center;justify-content:center;font-size:34px' }, '🎲'), 'Zufällige Arena'),
    allMaps.map((m, i) => el('div', { class: 'mapc' + (BS.map === i ? ' sel' : ''), onclick: () => { BS.map = i; re(); } }, mapThumb(m), (m.custom ? '✏️ ' : '') + m.name + ((m.features || []).includes('octopus') ? ' 🐙' : ''))));
  const tog = (key, label) => el('label', { class: 'tog' }, el('input', { type: 'checkbox', checked: BS.rules[key], onchange: e => BS.rules[key] = e.target.checked }), label);
  screen(backBtn(), el('h2', {}, '⚔️ Battle – Last Man Standing'),
    slotEditor(BS.slots, { minSlots: 2 }, re),
    el('div', { class: 'row' },
      tog('gravity', 'Schwerkraft'), tog('instantKO', 'Instant-KO bei Wasser/Lava'), tog('shield', 'Energieschild (aus = Ducken)'),
      el('span', {}, 'Modifikator: '), el('select', { onchange: e => BS.mod = e.target.value }, MODIFIERS.map(m => el('option', { value: m.id, selected: BS.mod === m.id ? 'selected' : null }, m.name))),
      el('span', {}, 'Siege zum Gewinnen: '), el('select', { onchange: e => BS.rounds = +e.target.value }, [1, 2, 3, 5, 7].map(n => el('option', { value: n, selected: BS.rounds === n ? 'selected' : null }, n))),
      el('span', {}, 'Physik: '), el('select', { onchange: e => BS.physics = e.target.value }, Object.entries(Phys.presets).map(([k, p]) => el('option', { value: k, selected: BS.physics === k ? 'selected' : null }, p.name)))),
    el('h3', {}, 'Arena'), mapGrid,
    el('div', { class: 'row' }, el('button', { class: 'btn green', style: 'font-size:20px;padding:14px 40px', onclick: startBattle }, '▶ Kampf starten')));
  function startBattle() {
    const slots = cleanSlots(BS.slots);
    if (slots.length < 2) return toast('Mindestens 2 Kämpfer nötig!');
    if (new Set(slots.map(s => s.team)).size < 2) return toast('Alle sind im selben Team – wähle unterschiedliche Farbkreise!');
    fixSchemes(slots);
    startGame(new BattleMode({ slots, map: BS.map === 'random' ? 'random' : allMaps[BS.map], rules: makeRules(BS.rules, BS.mod), rounds: BS.rounds, physics: BS.physics }));
  }
}
function showModifiers() {
  screen(backBtn(), el('h2', {}, '🧪 Battle-Modi – Regel-Modifikatoren'),
    el('div', { class: 'grid' }, MODIFIERS.filter(m => m.id !== 'normal').map(m => el('div', { class: 'tile', onclick: () => showBattleSetup({ mod: m.id }) }, el('span', { class: 'ico' }, m.ico), el('h3', {}, m.name), el('p', {}, m.desc)))));
}

/* ===== Survival ===== */
let SV = null;
function showSurvival() {
  if (!SV) SV = { players: 1, arena: 0, base: false, slots: defaultSlots(2, 2) };
  const re = showSurvival;
  SV.slots.forEach((s, i) => { s.type = 'human'; s.team = 0; if (s.profile == null) s.profile = i; });
  const slots = SV.slots.slice(0, SV.players);
  if (SV.players === 1 && slots[0].scheme === 'kb1') slots[0].scheme = isTouch ? 'touch' : 'solo';
  screen(backBtn(), el('h2', {}, '🧟 Survival'),
    el('div', { class: 'row' }, el('span', {}, 'Spieler: '), [1, 2].map(n => el('button', { class: 'btn ' + (SV.players === n ? 'gold' : 'sec'), onclick: () => { SV.players = n; re(); } }, n + ' Spieler')),
      el('label', { class: 'tog' }, el('input', { type: 'checkbox', checked: SV.base, onchange: e => SV.base = e.target.checked }), 'Basis verteidigen (Kristall)')),
    slotEditor(slots, { teams: false, allowOff: false }, re),
    el('p', { class: 'sub' }, SV.players > 1 ? 'Koop: Fällt ein Spieler, ist es für beide Game Over. Bomben verletzen auch Teamkollegen!' : 'Überlebe so viele Wellen wie möglich. Alle 5 Wellen kommt ein Brutalo.'),
    el('h3', {}, 'Arena'),
    el('div', { class: 'maps' }, SURV_MAPS.map((m, i) => el('div', { class: 'mapc' + (SV.arena === i ? ' sel' : ''), onclick: () => { SV.arena = i; re(); } }, mapThumb(m), m.name, el('br'), '🏆 Rekord: Welle ' + (Save.data.survBest[i] || 0)))),
    el('div', { class: 'row' }, el('button', { class: 'btn green', style: 'font-size:20px;padding:14px 40px', onclick: () => { const sl = cleanSlots(slots); fixSchemes(sl); startGame(new SurvivalMode({ slots: sl, arena: SV.arena, base: SV.base })); } }, '▶ Survival starten')));
}

/* ===== Boss ===== */
let BO = null;
function showBoss() {
  if (!BO) BO = { slot: { type: 'human', scheme: isTouch ? 'touch' : 'solo', team: 0, weapon: 'random', profile: 0 } };
  const b = Save.data.boss;
  screen(backBtn(), el('h2', {}, '👑 Boss-Modus – Kapitel ' + b.chapter),
    el('p', {}, 'Jedes Kapitel hat 5 Kämpfe gegen vergrößerte Bosse mit zwei zufälligen Waffen und Spezialangriffen. Der 5. Kampf ist der Kapitelboss.'),
    el('div', { class: 'row', style: 'font-size:30px' }, [0, 1, 2, 3, 4].map(i => el('span', {}, i < b.fight ? '✅' : i === b.fight ? '⚔️' : (i === 4 ? '👑' : '⬜')))),
    slotEditor([BO.slot], { teams: false, allowOff: false }, showBoss),
    el('p', { class: 'sub' }, 'Bei einer Niederlage kannst du für 30 Münzen weiterkämpfen.'),
    el('div', { class: 'row' }, el('button', { class: 'btn red', style: 'font-size:20px;padding:14px 40px', onclick: () => startGame(new BossMode({ slot: Object.assign({}, BO.slot) })) }, '▶ Kampf ' + (b.fight + 1) + '/5 starten')));
}

/* ===== Minispiele ===== */
function showMinigames() {
  screen(backBtn(), el('h2', {}, '🎮 Minispiele'),
    el('div', { class: 'grid' }, MINIGAMES.map(m => el('div', { class: 'tile', onclick: () => showMiniSetup(m) }, el('span', { class: 'ico' }, m.ico), el('h3', {}, m.name), el('p', {}, m.desc)))));
}
const MS = {};
function showMiniSetup(m) {
  if (!MS[m.id]) MS[m.id] = { slots: defaultSlots(4, 1).map((s, i) => Object.assign(s, { type: i === 0 ? 'human' : 'cpu' })), spiky: false };
  const st = MS[m.id], re = () => showMiniSetup(m);
  screen(backBtn(showMinigames), el('h2', {}, m.ico + ' ' + m.name), el('p', {}, m.desc),
    slotEditor(st.slots, { teams: false, weapons: !['metro', 'sumo'].includes(m.id), minSlots: 2 }, re),
    m.id === 'soccer' ? el('div', { class: 'row' }, el('label', { class: 'tog' }, el('input', { type: 'checkbox', checked: st.spiky, onchange: e => st.spiky = e.target.checked }), 'Stachelball (verletzt bei Berührung)'), el('span', { class: 'sub' }, 'Teams: Slot 1+3 = Blau (links), Slot 2+4 = Gelb (rechts)')) : null,
    el('div', { class: 'row' }, el('button', { class: 'btn green', style: 'font-size:20px;padding:14px 40px', onclick: () => {
      const slots = cleanSlots(st.slots); if (slots.length < 2) return toast('Mindestens 2 Spieler nötig!');
      slots.forEach((s, i) => { if (s.team == null) s.team = i; }); if (m.id !== 'soccer' && m.id !== 'king') slots.forEach((s, i) => s.team = i);
      fixSchemes(slots); startGame(m.make({ slots, spiky: st.spiky, physics: Save.data.settings.physics }));
    } }, '▶ Starten')));
}

/* ===== LAN ===== */
let LS = { map: 'random', mod: 'normal', rounds: 3, cpus: 0, teams: 'ffa' };
function showLAN() {
  const lanBack = backBtn(() => { Net.leave(); showMain(); });
  if (!Net.available()) {
    return screen(lanBack, el('h2', {}, '📡 LAN-Multiplayer (Beta)'), el('div', { class: 'panel', style: 'margin:auto' },
      el('p', {}, 'Für LAN muss das Spiel über den mitgelieferten Server laufen (nicht als Datei geöffnet).'),
      el('p', {}, 'Starte auf diesem PC: ', el('code', {}, 'start.sh'), ' oder ', el('code', {}, 'python3 server.py'), ' im Spielordner.'),
      el('p', {}, 'Andere Geräte im selben WLAN öffnen dann im Browser: ', el('code', {}, 'http://<IP-dieses-PCs>:8765')),
      el('p', { class: 'sub' }, 'Alle anderen Modi funktionieren komplett offline.')));
  }
  const render = () => {
    if (G.running) return;
    if (Net.role === 'host') {
      const cl = Object.values(Net.clients);
      return screen(lanBack, el('h2', {}, '📡 LAN-Host'),
        el('p', {}, 'Raum-Code für Mitspieler:'), el('code', { class: 'big' }, Net.code || '…'),
        el('p', { class: 'sub' }, Net.isApp ? 'Mitspieler: App öffnen → LAN → Beitreten mit IP ' + (Net.ip || '…') + ' und dem Code (oder im Browser http://' + (Net.ip || '…') + ':8765 öffnen)' : 'Mitspieler öffnen ' + location.host + ' im selben WLAN → LAN → Beitreten'),
        el('div', { class: 'lanlist' }, el('div', {}, '🧑 ' + Save.data.profiles[0].name + ' (Host)'), cl.map(c => el('div', { style: `color:${c.color}` }, '📡 ' + c.name)), cl.length ? null : el('div', { class: 'sub' }, 'Warte auf Mitspieler …')),
        el('div', { class: 'row' },
          el('span', {}, 'Arena: '), el('select', { onchange: e => LS.map = e.target.value }, el('option', { value: 'random' }, '🎲 Zufall (kuratiert)'), HAND_MAPS.map((m, i) => el('option', { value: i, selected: LS.map == i ? 'selected' : null }, m.name))),
          el('span', {}, 'Modus: '), el('select', { onchange: e => LS.mod = e.target.value }, MODIFIERS.map(m => el('option', { value: m.id, selected: LS.mod === m.id ? 'selected' : null }, m.name))),
          el('span', {}, 'Teams: '), el('select', { onchange: e => LS.teams = e.target.value }, el('option', { value: 'ffa' }, 'Jeder gegen jeden'), el('option', { value: '2', selected: LS.teams === '2' ? 'selected' : null }, '2 Teams')),
          el('span', {}, 'CPUs: '), el('select', { onchange: e => LS.cpus = +e.target.value }, [0, 1, 2, 3].map(n => el('option', { value: n, selected: LS.cpus === n ? 'selected' : null }, n)))),
        el('button', { class: 'btn green', style: 'font-size:20px;padding:14px 40px', onclick: () => {
          if (!cl.length && !LS.cpus) return toast('Noch keine Mitspieler verbunden.');
          const slots = [{ type: 'human', scheme: isTouch ? 'touch' : 'solo', profile: 0, weapon: 'random' }];
          cl.forEach(c => slots.push({ type: 'lan', lanId: c.id, lanProfile: { name: c.name, color: c.color, hat: c.hat }, weapon: 'random' }));
          for (let i = 0; i < LS.cpus && slots.length < 4; i++) slots.push({ type: 'cpu', weapon: 'random' });
          slots.forEach((s, i) => s.team = LS.teams === '2' ? i % 2 : i);
          startGame(new BattleMode({ slots, map: LS.map === 'random' ? 'random' : HAND_MAPS[+LS.map], pool: HAND_MAPS, rules: makeRules({ gravity: true, instantKO: Save.data.settings.instantKO, shield: true }, LS.mod), rounds: 3, physics: 'modern' }));
        } }, '▶ LAN-Kampf starten'));
    }
    if (Net.role === 'client') {
      return screen(lanBack, el('h2', {}, '📡 LAN-Mitspieler'), el('div', { class: 'panel', style: 'margin:auto' },
        el('p', {}, Net.myId ? '✅ Verbunden! Du bist Spieler ' + (Net.myId + 1) + '.' : 'Verbinde …'),
        el('p', { class: 'sub' }, 'Warte, bis der Host das Spiel startet. Steuerung: ' + SCHEMES[Net.ctrl.scheme].name)));
    }
    let code = '', ip = Net.isApp ? (localStorage.getItem('sd_lan_ip') || '') : location.host;
    screen(lanBack, el('h2', {}, '📡 LAN-Multiplayer (Beta)'),
      el('p', { class: 'sub' }, 'Alle Geräte müssen im selben WLAN sein. Kuratierte Arenen und Waffen, bis zu 4 Spieler.'),
      el('div', { class: 'grid' },
        el('div', { class: 'tile', onclick: () => Net.host(render) }, el('span', { class: 'ico' }, '🖥️'), el('h3', {}, 'Spiel hosten'), el('p', {}, 'Dieser Rechner berechnet das Spiel, andere treten mit dem Code bei.')),
        el('div', { class: 'tile' }, el('span', { class: 'ico' }, '📱'), el('h3', {}, 'Beitreten'),
          el('input', { type: 'text', placeholder: 'IP des Hosts', value: ip, style: 'width:170px;margin:4px 0', oninput: e => ip = e.target.value }), el('br'),
          el('input', { type: 'text', placeholder: 'Raum-Code', style: 'width:120px', oninput: e => code = e.target.value }),
          el('button', { class: 'btn', onclick: () => { if (!code.trim()) return; if (Net.isApp && !ip.trim()) return toast('Bitte die IP des Hosts eingeben'); if (Net.isApp) localStorage.setItem('sd_lan_ip', ip.trim()); Net.join(code, render, ip); } }, 'Beitreten'))));
  };
  render();
}

/* ===== Arsenal ===== */
function showArsenal(cat) {
  const d = Save.data;
  const card = w => {
    const own = d.unlocked.includes(w.id), lv = wLevel(w.id), mast = d.mastery[w.id] || 0;
    const skills = w.skills.map(s => el('div', {}, el('span', { class: 'dot', style: `background:${s.c};color:${s.c}` }), el('b', {}, s.name), ' ', el('span', { class: 'tag' }, ROLE_NAMES[s.role] || s.role), ' ', el('span', { class: 'sub' }, s.cd + 's')));
    const a = w.attack;
    const info = a.t === 'melee' ? `Nahkampf · ${a.dmg} Schaden · Reichweite ${a.reach}` : a.t === 'beam' ? `Strahl · ${a.dmg} Schaden` : `Geschoss · ${a.proj.dmg}${a.proj.n > 1 ? '×' + a.proj.n : ''} Schaden${a.proj.boom ? ' · Explosion' : ''}`;
    const actions = [];
    if (!own) {
      if (w.price < 0) actions.push(el('div', { class: 'tag' }, '🔥 Evolution: Lanze auf Level 5 bringen'));
      else actions.push(el('button', { class: 'btn gold small', disabled: d.coins < w.price ? true : null, onclick: () => { addCoins(-w.price); d.unlocked.push(w.id); Save.save(); Sfx.play('coin'); toast('🗡️ ' + w.name + ' freigeschaltet!'); showArsenal(cat); } }, 'Kaufen · ' + w.price + ' 🪙'));
    } else {
      actions.push(el('div', {}, 'Level ', '★'.repeat(lv) + '☆'.repeat(5 - lv), lv >= 5 ? ' EVOLUTION ✦' : ''));
      if (lv < 5) actions.push(el('button', { class: 'btn small', disabled: d.coins < UPG_COST[lv] ? true : null, onclick: () => {
        addCoins(-UPG_COST[lv]); d.wlv[w.id] = lv + 1; Sfx.play('coin');
        if (lv + 1 === 5) { toast('✦ ' + w.name + ' hat sich weiterentwickelt!'); if (w.id === 'lance' && !d.unlocked.includes('firelance')) { d.unlocked.push('firelance'); toast('🔥 Neue Evolutionswaffe: Feuerlanze!'); } }
        Save.save(); showArsenal(cat);
      } }, 'Upgrade · ' + UPG_COST[lv] + ' 🪙 (+8% Schaden)'));
      actions.push(el('div', { class: 'sub', style: 'margin-top:6px' }, 'Meisterschaft: ' + Math.min(mast, 25) + '/25 K.O.s'), el('div', { class: 'prog' }, el('i', { style: `width:${Math.min(100, mast * 4)}%` })));
      if (mast >= 25) actions.push(el('label', { class: 'tog' }, el('input', { type: 'checkbox', checked: d.masteryOn[w.id] !== false, onchange: e => { d.masteryOn[w.id] = e.target.checked; Save.save(); } }), 'Meister-Optik (nur kosmetisch)'));
    }
    return el('div', { class: 'wcard' + (own ? '' : ' lock') }, weaponIcon(w, 64), el('h4', {}, (own ? '' : '🔒 ') + w.name), el('div', { class: 'sub' }, info), skills, el('div', { style: 'margin-top:6px' }, actions));
  };
  screen(backBtn(), topbar(), el('h2', {}, '🗡️ Arsenal'),
    el('p', { class: 'sub' }, 'Upgrades kosten insgesamt 980 Münzen pro Waffe (Lv 5 = Evolution). Sie wirken im Kampf, lassen sich aber in den Einstellungen für faire Duelle abschalten. Meister-Optik ist rein kosmetisch.'),
    el('div', { class: 'tabs' }, ['melee', 'ranged', 'special'].map(c => el('button', { class: 'btn ' + (c === cat ? 'on' : 'sec'), onclick: () => showArsenal(c) }, CAT_NAMES[c] + ' (' + PLAYABLE.filter(w => w.cat === c).length + ')'))),
    el('div', { class: 'grid' }, PLAYABLE.filter(w => w.cat === cat).map(card)));
}

/* ===== Anpassen ===== */
function showCustomize() {
  const d = Save.data, presets = ['#3fa9ff', '#ff4b5c', '#4bdc6a', '#c56bff', '#ffd34b', '#ff9a3c', '#ffffff', '#222222', '#00e5ff', '#ff66cc'];
  screen(backBtn(), topbar(), el('h2', {}, '🎨 Anpassen'),
    el('div', { class: 'slots' }, d.profiles.map((p, i) => el('div', { class: 'slot', style: 'text-align:center' },
      fighterPreview(p, 120),
      el('input', { type: 'text', value: p.name, style: 'width:100%', onchange: e => { p.name = e.target.value.slice(0, 16) || 'Spieler ' + (i + 1); Save.save(); showCustomize(); } }),
      el('div', { class: 'row' }, el('input', { type: 'color', value: p.color, onchange: e => { p.color = e.target.value; Save.save(); showCustomize(); } }),
        presets.map(c => el('span', { style: `display:inline-block;width:18px;height:18px;border-radius:50%;background:${c};cursor:pointer;border:1px solid #fff4`, onclick: () => { p.color = c; Save.save(); showCustomize(); } }))),
      el('select', { onchange: e => { p.hat = e.target.value; Save.save(); showCustomize(); } }, HATS.filter(h => d.hats.includes(h.id)).map(h => el('option', { value: h.id, selected: p.hat === h.id ? 'selected' : null }, h.name)))))),
    el('h3', {}, '🎩 Hüte, Köpfe & Masken'),
    el('div', { class: 'grid' }, HATS.filter(h => h.id !== 'none').map(h => el('div', { class: 'wcard', style: 'text-align:center' }, fighterPreview({ color: d.profiles[0].color, hat: h.id }, 90), el('h4', {}, h.name),
      d.hats.includes(h.id) ? el('span', { class: 'tag' }, '✓ Besitzt du') : el('button', { class: 'btn gold small', disabled: d.coins < h.price ? true : null, onclick: () => { addCoins(-h.price); d.hats.push(h.id); Save.save(); Sfx.play('coin'); showCustomize(); } }, h.price + ' 🪙')))),
    el('h3', {}, '🌄 Hintergründe'),
    el('div', { class: 'grid' }, BGS.map(b => {
      const own = d.bgs.includes(b.id), th = THEMES[b.id];
      return el('div', { class: 'wcard', style: 'text-align:center' },
        el('div', { style: `height:50px;border-radius:8px;background:${th ? `linear-gradient(${th.sky[0]},${th.sky[1]})` : 'repeating-linear-gradient(45deg,#333,#333 10px,#444 10px,#444 20px)'}` }), el('h4', {}, b.name),
        own ? el('button', { class: 'btn small ' + (d.bg === b.id ? 'gold' : 'sec'), onclick: () => { d.bg = b.id; Save.save(); showCustomize(); } }, d.bg === b.id ? '✓ Aktiv' : 'Auswählen')
          : el('button', { class: 'btn gold small', disabled: d.coins < b.price ? true : null, onclick: () => { addCoins(-b.price); d.bgs.push(b.id); Save.save(); showCustomize(); } }, b.price + ' 🪙'));
    })));
}

/* ===== Einstellungen ===== */
function showSettings() {
  const s = Save.data.settings, set = (k, v) => { s[k] = v; Save.save(); };
  const tog = (k, label) => el('label', { class: 'tog' }, el('input', { type: 'checkbox', checked: s[k], onchange: e => set(k, e.target.checked) }), label);
  let resetArm = false;
  screen(backBtn(), el('h2', {}, '⚙️ Einstellungen'),
    el('div', { class: 'panel', style: 'margin:auto;text-align:left' },
      el('h3', {}, 'Standard-Matchregeln'),
      el('div', { class: 'row left' }, tog('gravity', 'Schwerkraft'), tog('instantKO', 'Instant-KO bei Wasser/Lava (aus = nur Schaden)'), tog('shield', 'Energieschild (aus = Ducken)')),
      el('h3', {}, 'Physik-Profil (Retro-Editionen)'),
      el('select', { onchange: e => set('physics', e.target.value) }, Object.entries(Phys.presets).map(([k, p]) => el('option', { value: k, selected: s.physics === k ? 'selected' : null }, p.name))),
      el('p', { class: 'sub' }, 'Die Retro-Profile halten ältere Physik- und Balancing-Stände spielbar.'),
      el('h3', {}, 'Spiel'),
      el('div', { class: 'row left' }, tog('upgrades', 'Waffen-Upgrades im Kampf aktiv'), tog('dmgNums', 'Schadenszahlen anzeigen'),
        el('span', {}, 'Standard-CPU: '), el('select', { onchange: e => set('cpu', +e.target.value) }, [1, 2, 3, 4].map(k => el('option', { value: k, selected: s.cpu === k ? 'selected' : null }, AI_NAMES[k])))),
      el('div', { class: 'row left' }, '🔊 Lautstärke', el('input', { type: 'range', min: 0, max: 1, step: .05, value: s.volume, oninput: e => { set('volume', +e.target.value); Sfx.play('click'); } })),
      el('h3', {}, 'Steuerung'),
      el('table', { class: 'keys' }, Object.values(SCHEMES).map(v => el('tr', {}, el('td', {}, v.name)))),
      el('p', { class: 'sub' }, '↑ halten = Sprungbalken aufladen, loslassen = springen (in der Luft: Doppelsprung). ↓ halten = Energieschild (blockt Projektile und Nahkampf, Schüsse werden reflektiert). Gamepad/Touch: Stick schnell in eine Richtung schnippen = Spezialfähigkeit. Esc = Pause.'),
      el('h3', {}, 'Spielstand'),
      el('button', { class: 'btn red', onclick: e => { if (!resetArm) { resetArm = true; e.target.textContent = 'Wirklich alles löschen? Nochmal klicken'; return; } Save.reset(); toast('Spielstand zurückgesetzt'); showMain(); } }, 'Spielstand zurücksetzen')));
}

/* ===== Overlays ===== */
function showResults(o) {
  const m = G.mode, fromEd = m && m.cfg && m.cfg.fromEditor;
  const o2 = ov(); o2.innerHTML = ''; o2.classList.remove('hidden');
  o2.append(el('div', { class: 'panel' }, el('h2', { style: 'font-size:34px' }, '🏁 ' + o.title), o.sub ? el('p', {}, o.sub) : null,
    o.rw ? el('p', { style: 'font-size:20px' }, `+${o.rw.coins} 🪙   +${o.rw.xp} XP`) : null,
    el('div', { class: 'row' },
      o.again ? el('button', { class: 'btn green', onclick: () => { o2.classList.add('hidden'); o.again(); } }, o.againLabel || 'Nochmal') : null,
      fromEd ? el('button', { class: 'btn', onclick: () => { G.running = false; o2.classList.add('hidden'); Editor.open(fromEd); } }, '🛠️ Zurück zum Editor') : null,
      el('button', { class: 'btn sec', onclick: quitToMenu }, 'Hauptmenü'))));
}
function showUpgradePick(mode) {
  G.paused = true; let pi = 0; const o2 = ov();
  const draw = () => {
    const p = mode.players[pi], opts = shuffle(SURV_UPS.slice()).slice(0, 3);
    o2.innerHTML = ''; o2.classList.remove('hidden');
    o2.append(el('div', { class: 'panel' }, el('h2', {}, '✅ Welle ' + mode.wave + ' geschafft!'), el('p', {}, el('b', { style: `color:${p.color}` }, p.name), ' wählt ein Upgrade:'),
      el('div', {}, opts.map(u => el('div', { class: 'upg', onclick: () => {
        u.f(p); Sfx.play('coin'); toast(p.name + ': ' + u.name); pi++;
        if (pi >= mode.players.length) { o2.classList.add('hidden'); G.paused = false; mode.afterPick(); } else draw();
      } }, el('b', {}, u.name)))),
      el('button', { class: 'btn gold', disabled: Save.data.coins < 10 ? true : null, onclick: () => { addCoins(-10); draw(); } }, '🎲 Neu würfeln (10 🪙 – du hast ' + Save.data.coins + ')')));
  };
  draw();
}
function showBossContinue(mode) {
  G.paused = true; const o2 = ov(); o2.innerHTML = ''; o2.classList.remove('hidden');
  o2.append(el('div', { class: 'panel' }, el('h2', {}, '💀 Du wurdest besiegt!'), el('p', {}, 'Boss-HP: ' + Math.max(0, Math.round(mode.boss.hp)) + ' / ' + mode.boss.maxHp),
    el('div', { class: 'row' },
      el('button', { class: 'btn gold', disabled: Save.data.coins < 30 ? true : null, onclick: () => { o2.classList.add('hidden'); mode.revive(); } }, 'Weiterkämpfen (30 🪙)'),
      el('button', { class: 'btn sec', onclick: () => { o2.classList.add('hidden'); mode.lose(); } }, 'Aufgeben'))));
}
function togglePause() {
  if (!G.running || (G.mode && G.mode.done) || !ov().classList.contains('hidden') && !G.pauseOpen) return;
  const o2 = ov();
  if (G.pauseOpen) { G.pauseOpen = false; G.paused = false; o2.classList.add('hidden'); return; }
  G.pauseOpen = true; G.paused = true; o2.innerHTML = ''; o2.classList.remove('hidden');
  const m = G.mode;
  o2.append(el('div', { class: 'panel' }, el('h2', {}, '⏸ Pause'),
    el('div', { class: 'row' },
      el('button', { class: 'btn green', onclick: togglePause }, 'Weiter'),
      el('button', { class: 'btn', onclick: () => { G.pauseOpen = false; o2.classList.add('hidden'); startGame(new m.constructor(m.cfg)); } }, 'Neustart'),
      m.cfg && m.cfg.fromEditor ? el('button', { class: 'btn', onclick: () => { G.pauseOpen = false; G.running = false; o2.classList.add('hidden'); Editor.open(m.cfg.fromEditor); } }, 'Zum Editor') : null,
      el('button', { class: 'btn sec', onclick: () => { G.pauseOpen = false; quitToMenu(); } }, 'Hauptmenü')),
    el('p', { class: 'sub' }, 'Steuerung: siehe Einstellungen')));
}
window.onGameKey = e => {
  if (e.code === 'Escape') {
    if (Editor.active) return;
    if (G.client) { Net.leave(); quitToMenu(); return; }
    togglePause();
  }
};

/* ===== Hauptschleife ===== */
const STEP = 1 / 60; let lastT = performance.now(), acc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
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
  Save.load(); initRender(); dailyBonus(); showMain(); requestAnimationFrame(loop);
  addEventListener('gamepadconnected', e => toast('🎮 Gamepad ' + (e.gamepad.index + 1) + ' verbunden'));
}
init();

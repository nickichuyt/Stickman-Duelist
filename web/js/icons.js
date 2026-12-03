'use strict';
/* ===== Eigene Vektor-Icons (keine Emojis) =====
   ICON(name, size) liefert ein SVG als String. Einheitlicher Stil: dunkle Kontur, kräftige Füllung. */
const OL = '#14122a';                    // Konturfarbe
const SW = 'stroke="' + OL + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
const ICONS = {
  coin: `<circle cx="32" cy="32" r="26" fill="#f5b81c" ${SW}/><circle cx="32" cy="32" r="19" fill="#ffd34b" stroke="#c98a0b" stroke-width="3"/>
    <path d="M24 30a8 8 0 1 1 16 0c0 3-1.6 4.6-3 5.6V39h-10v-3.4c-1.4-1-3-2.6-3-5.6z" fill="#c98a0b"/>
    <circle cx="28.6" cy="30" r="2.4" fill="#ffd34b"/><circle cx="35.4" cy="30" r="2.4" fill="#ffd34b"/><path d="M29 39v3M32 39v3M35 39v3" stroke="#c98a0b" stroke-width="2"/>`,
  gear: `<path d="M27 6h10l1.6 7.2 5 2.2 6.2-4 7 7-4 6.2 2.2 5L62 27v10l-7.2 1.6-2.2 5 4 6.2-7 7-6.2-4-5 2.2L37 62H27l-1.6-7.2-5-2.2-6.2 4-7-7 4-6.2-2.2-5L2 37V27l7.2-1.6 2.2-5-4-6.2 7-7 6.2 4 5-2.2z" fill="#c9d3e6" ${SW}/><circle cx="32" cy="32" r="9" fill="#5b6687" ${SW}/>`,
  pencil: `<path d="M12 52l4-14 30-30 10 10-30 30z" fill="#ffd34b" ${SW}/><path d="M12 52l4-14 10 10z" fill="#f3d9b1" ${SW}/><path d="M40 14l10 10" stroke="${OL}" stroke-width="3.5"/><path d="M46 8l10 10" stroke="#ff7a8a" stroke-width="5"/>`,
  crown: `<path d="M8 46L12 16l13 14 7-18 7 18 13-14 4 30z" fill="#ffd34b" ${SW}/><rect x="8" y="46" width="48" height="8" rx="2" fill="#f5b81c" ${SW}/><circle cx="32" cy="38" r="4" fill="#ff4b5c" stroke="${OL}" stroke-width="2.5"/>`,
  laurel: `<path d="M20 54C8 44 6 30 12 16" fill="none" stroke="#3c8a3a" stroke-width="3.5"/><path d="M44 54c12-10 14-24 8-38" fill="none" stroke="#3c8a3a" stroke-width="3.5"/>
    ${[[11, 22], [9, 31], [11, 40], [16, 48]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3" transform="rotate(-50 ${x} ${y})" fill="#5cc45a" stroke="${OL}" stroke-width="2"/><ellipse cx="${64 - x}" cy="${y}" rx="5" ry="3" transform="rotate(50 ${64 - x} ${y})" fill="#5cc45a" stroke="${OL}" stroke-width="2"/>`).join('')}`,
  gift: `<rect x="8" y="26" width="48" height="30" rx="3" fill="#ff4b5c" ${SW}/><rect x="5" y="18" width="54" height="11" rx="3" fill="#ff6b7a" ${SW}/><rect x="28" y="18" width="8" height="38" fill="#ffd34b" ${SW}/>
    <path d="M32 18c-4-10-16-12-15-4 1 5 9 4 15 4zM32 18c4-10 16-12 15-4-1 5-9 4-15 4z" fill="#ffd34b" ${SW}/>`,
  shop: `<path d="M10 22h44l-4 34H14z" fill="#4bdc6a" ${SW}/><path d="M22 26v-8a10 10 0 0 1 20 0v8" fill="none" ${SW}/><circle cx="32" cy="40" r="7" fill="#ffd34b" stroke="${OL}" stroke-width="2.5"/>`,
  swords: `<path d="M10 54l6-6M16 48L46 12l6 0 0 6-36 30" fill="#dfe6ee" ${SW}/><path d="M12 42l10 10" ${SW} fill="none"/><path d="M54 54l-6-6M48 48L18 12h-6v6l36 30" fill="#dfe6ee" ${SW}/><path d="M52 42L42 52" ${SW} fill="none"/>`,
  sword: `<path d="M14 50l4-4M18 46L48 10h6v6L22 50" fill="#dfe6ee" ${SW}/><path d="M12 38l14 14" ${SW} fill="none"/><path d="M8 56l6-6" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/>`,
  axe: `<path d="M14 56L44 14" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><path d="M14 56L44 14" ${SW} fill="none" opacity=".35"/><path d="M36 8c10-2 20 6 20 18-6-6-14-6-20-2z" fill="#c9d3e6" ${SW}/>`,
  hammer: `<path d="M16 56L40 22" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><rect x="30" y="6" width="28" height="18" rx="3" transform="rotate(35 44 15)" fill="#9aa4bb" ${SW}/>`,
  bow: `<path d="M18 6c26 8 32 34 24 52" fill="none" stroke="#a6672e" stroke-width="5" stroke-linecap="round"/><path d="M18 6L42 58" stroke="#eee" stroke-width="2"/><path d="M8 40L44 22" ${SW}/><path d="M44 22l-8-1 3 7z" fill="#dfe6ee" ${SW}/>`,
  skull: `<path d="M12 30a20 20 0 1 1 40 0c0 7-3 11-7 13v9H19v-9c-4-2-7-6-7-13z" fill="#f1ede4" ${SW}/><circle cx="24" cy="31" r="5.5" fill="${OL}"/><circle cx="40" cy="31" r="5.5" fill="${OL}"/><path d="M32 37l-3 5h6z" fill="${OL}"/><path d="M26 46v6M32 46v6M38 46v6" stroke="${OL}" stroke-width="2.5"/>`,
  zombie: `<path d="M12 28a20 20 0 0 1 40 0v12c0 10-8 16-20 16S12 50 12 40z" fill="#7cc35a" ${SW}/><path d="M20 30h9M35 28h9" stroke="${OL}" stroke-width="4"/><circle cx="40" cy="32" r="3" fill="#ff4b5c"/><path d="M22 46l4-3 4 3 4-3 4 3 4-3" fill="none" stroke="${OL}" stroke-width="3"/><path d="M18 14l6 6M44 10l-3 8" stroke="${OL}" stroke-width="3"/>`,
  boss: `<path d="M14 26c0-12 8-18 18-18s18 6 18 18v16c0 8-8 14-18 14s-18-6-18-14z" fill="#b8323f" ${SW}/><path d="M14 22L4 6l14 8M50 22L60 6 46 14" fill="#f1ede4" ${SW}/><path d="M20 30l9 4M44 30l-9 4" stroke="${OL}" stroke-width="4"/><circle cx="25" cy="36" r="2.5" fill="#ffd34b"/><circle cx="39" cy="36" r="2.5" fill="#ffd34b"/><path d="M24 47h16" stroke="${OL}" stroke-width="3.5"/>`,
  map: `<path d="M6 14l16-6 20 6 16-6v42l-16 6-20-6-16 6z" fill="#8fd3ff" ${SW}/><path d="M22 8v42M42 14v42" stroke="${OL}" stroke-width="2.5"/><path d="M14 36l8-6 8 8 10-12 10 8" fill="none" stroke="#ff4b5c" stroke-width="3" stroke-dasharray="4 3"/><circle cx="50" cy="34" r="4" fill="#ff4b5c" stroke="${OL}" stroke-width="2.5"/>`,
  gamepad: `<path d="M14 18h36c8 0 12 8 12 20 0 10-4 16-9 16-6 0-8-8-14-8H25c-6 0-8 8-14 8-5 0-9-6-9-16 0-12 4-20 12-20z" fill="#c56bff" ${SW}/><path d="M18 28v12M12 34h12" stroke="${OL}" stroke-width="4"/><circle cx="44" cy="30" r="3.5" fill="#ffd34b" stroke="${OL}" stroke-width="2"/><circle cx="51" cy="37" r="3.5" fill="#4bdc6a" stroke="${OL}" stroke-width="2"/>`,
  flask: `<path d="M24 6h16M27 6v16L10 52c-2 4 0 6 4 6h36c4 0 6-2 4-6L37 22V6" fill="#e9f4ff" ${SW}/><path d="M17 40h30l6 12c1 3 0 4-3 4H14c-3 0-4-1-3-4z" fill="#4bdc6a"/><circle cx="28" cy="46" r="3" fill="#e9f4ff"/><circle cx="37" cy="50" r="2" fill="#e9f4ff"/>`,
  wifi: `<path d="M6 26a38 38 0 0 1 52 0M14 35a26 26 0 0 1 36 0M22 44a14 14 0 0 1 20 0" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M6 26a38 38 0 0 1 52 0M14 35a26 26 0 0 1 36 0M22 44a14 14 0 0 1 20 0" fill="none" stroke="#3fa9ff" stroke-width="4.5" stroke-linecap="round"/><circle cx="32" cy="53" r="5" fill="#3fa9ff" ${SW}/>`,
  superlan: `${[[32, 10], [10, 50], [54, 50], [32, 36]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#ffd34b" ${SW}/>`).join('')}<path d="M32 17v12M27 40L15 46M37 40l12 6M25 12L12 43M39 12l13 31" stroke="${OL}" stroke-width="3"/>`,
  palette: `<path d="M32 6C16 6 6 18 6 32s10 26 24 26c5 0 6-4 4-7-2-4 0-7 5-7h7c8 0 12-6 12-12C58 16 46 6 32 6z" fill="#f3d9b1" ${SW}/><circle cx="20" cy="26" r="5" fill="#ff4b5c"/><circle cx="32" cy="17" r="5" fill="#ffd34b"/><circle cx="44" cy="24" r="5" fill="#4bdc6a"/><circle cx="18" cy="40" r="5" fill="#3fa9ff"/>`,
  dice: `<rect x="8" y="8" width="48" height="48" rx="10" fill="#fff" ${SW}/>${[[20, 20], [44, 20], [32, 32], [20, 44], [44, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="#ff4b5c"/>`).join('')}`,
  close: `<circle cx="32" cy="32" r="26" fill="#ff4b5c" ${SW}/><path d="M22 22l20 20M42 22L22 42" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  left: `<path d="M40 8L14 32l26 24z" fill="#fff" ${SW}/>`,
  right: `<path d="M24 8l26 24-26 24z" fill="#fff" ${SW}/>`,
  up: `<path d="M8 40L32 14l24 26z" fill="#fff" ${SW}/>`,
  down: `<path d="M8 24l24 26 24-26z" fill="#fff" ${SW}/>`,
  back: `<path d="M28 10L8 32l20 22V42h16c6 0 12 4 12 12 4-16-4-26-16-26H28z" fill="#fff" ${SW}/>`,
  check: `<circle cx="32" cy="32" r="26" fill="#4bdc6a" ${SW}/><path d="M19 33l9 9 18-19" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  lock: `<rect x="12" y="28" width="40" height="30" rx="5" fill="#ffd34b" ${SW}/><path d="M20 28v-8a12 12 0 0 1 24 0v8" fill="none" ${SW}/><circle cx="32" cy="41" r="4" fill="${OL}"/><path d="M32 43v6" stroke="${OL}" stroke-width="3"/>`,
  star: `<path d="M32 5l8 17 18 2-13 13 4 19-17-10-17 10 4-19L6 24l18-2z" fill="#ffd34b" ${SW}/>`,
  trophy: `<path d="M18 8h28v14c0 10-6 18-14 18S18 32 18 22z" fill="#ffd34b" ${SW}/><path d="M18 14H8c0 10 4 14 11 14M46 14h10c0 10-4 14-11 14" fill="none" ${SW}/><path d="M28 40h8v8h-8z" fill="#f5b81c" ${SW}/><rect x="18" y="48" width="28" height="9" rx="2" fill="#a26b14" ${SW}/>`,
  heart: `<path d="M32 56S6 40 6 22c0-9 7-15 14-15 6 0 10 4 12 8 2-4 6-8 12-8 7 0 14 6 14 15 0 18-26 34-26 34z" fill="#ff4b5c" ${SW}/>`,
  shield: `<path d="M32 6l22 8v16c0 14-10 24-22 28C20 54 10 44 10 30V14z" fill="#3fa9ff" ${SW}/><path d="M32 12v40c9-4 16-12 16-22V18z" fill="#7fc6ff"/>`,
  play: `<path d="M18 8l36 24-36 24z" fill="#fff" ${SW}/>`,
  pause: `<rect x="14" y="10" width="13" height="44" rx="3" fill="#fff" ${SW}/><rect x="37" y="10" width="13" height="44" rx="3" fill="#fff" ${SW}/>`,
  home: `<path d="M6 30L32 8l26 22h-7v24H13V30z" fill="#fff" ${SW}/><rect x="26" y="38" width="12" height="16" fill="#3fa9ff" ${SW}/>`,
  save: `<path d="M8 8h40l8 8v40H8z" fill="#3fa9ff" ${SW}/><rect x="18" y="8" width="24" height="16" fill="#e9f4ff" ${SW}/><rect x="16" y="34" width="32" height="22" fill="#fff" ${SW}/><path d="M34 12v8" stroke="${OL}" stroke-width="4"/>`,
  folder: `<path d="M6 14h18l6 6h28v34H6z" fill="#ffd34b" ${SW}/><path d="M6 26h52" stroke="${OL}" stroke-width="3"/>`,
  newdoc: `<path d="M12 6h26l14 14v38H12z" fill="#fff" ${SW}/><path d="M38 6v14h14" fill="none" ${SW}/><path d="M32 30v18M23 39h18" stroke="#4bdc6a" stroke-width="6" stroke-linecap="round"/>`,
  copy: `<rect x="6" y="6" width="34" height="38" rx="4" fill="#e9f4ff" ${SW}/><rect x="22" y="20" width="34" height="38" rx="4" fill="#fff" ${SW}/>`,
  trash: `<path d="M12 16h40M24 16V8h16v8" fill="none" ${SW}/><path d="M16 16h32l-3 40H19z" fill="#ff6b7a" ${SW}/><path d="M27 26v22M37 26v22" stroke="${OL}" stroke-width="3"/>`,
  move: `<path d="M32 4l9 10h-6v13h13v-6l10 9-10 9v-6H35v13h6L32 56l-9-10h6V33H16v6L6 30l10-9v6h13V14h-6z" fill="#fff" ${SW}/>`,
  select: `<path d="M12 6l38 22-17 4 11 20-8 4-11-20-13 12z" fill="#fff" ${SW}/>`,
  zoomin: `<circle cx="26" cy="26" r="18" fill="#e9f4ff" ${SW}/><path d="M39 39l17 17" stroke="${OL}" stroke-width="8" stroke-linecap="round"/><path d="M26 17v18M17 26h18" stroke="#3fa9ff" stroke-width="5" stroke-linecap="round"/>`,
  zoomout: `<circle cx="26" cy="26" r="18" fill="#e9f4ff" ${SW}/><path d="M39 39l17 17" stroke="${OL}" stroke-width="8" stroke-linecap="round"/><path d="M17 26h18" stroke="#3fa9ff" stroke-width="5" stroke-linecap="round"/>`,
  hand: `<path d="M20 58c-6-4-12-14-12-22l3-3c3 0 6 4 8 8V12a4 4 0 0 1 8 0v18V8a4 4 0 0 1 8 0v22V10a4 4 0 0 1 8 0v22-14a4 4 0 0 1 8 0v24c0 10-4 18-10 20z" fill="#f3d9b1" ${SW}/>`,
  head: `<circle cx="32" cy="26" r="16" fill="#3fa9ff" ${SW}/><path d="M32 42v16M18 52l14-6 14 6" fill="none" stroke="#3fa9ff" stroke-width="5" stroke-linecap="round"/><path d="M14 18c4-12 32-12 36 0l2 4H12z" fill="#ff4b5c" ${SW}/><circle cx="38" cy="26" r="3" fill="${OL}"/>`,
  drop: `<path d="M32 4C24 18 12 28 12 40a20 20 0 0 0 40 0C52 28 40 18 32 4z" fill="currentColor" ${SW}/><path d="M22 40a10 10 0 0 0 8 10" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`,
  keyboard: `<rect x="4" y="16" width="56" height="32" rx="5" fill="#e9f4ff" ${SW}/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${10 + i * 8}" y="22" width="5" height="5" fill="${OL}"/>`).join('')}${[0, 1, 2, 3, 4].map(i => `<rect x="${14 + i * 8}" y="30" width="5" height="5" fill="${OL}"/>`).join('')}<rect x="18" y="38" width="28" height="5" fill="${OL}"/>`,
  user: `<circle cx="32" cy="22" r="13" fill="#fff" ${SW}/><path d="M8 58c2-14 12-20 24-20s22 6 24 20z" fill="#fff" ${SW}/>`,
  plus: `<path d="M32 10v44M10 32h44" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M32 10v44M10 32h44" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  minus: `<path d="M10 32h44" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M10 32h44" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`,
  bolt: `<path d="M36 4L10 36h18l-6 24 30-34H34z" fill="#ffd34b" ${SW}/>`,
  calendar: `<rect x="8" y="12" width="48" height="44" rx="5" fill="#fff" ${SW}/><path d="M8 24h48" stroke="${OL}" stroke-width="3"/><rect x="8" y="12" width="48" height="12" rx="5" fill="#ff4b5c" ${SW}/><path d="M20 6v10M44 6v10" stroke="${OL}" stroke-width="4" stroke-linecap="round"/><text x="32" y="49" text-anchor="middle" font-size="20" font-weight="900" fill="${OL}" font-family="Arial Black,sans-serif">5</text>`,
  reroll: `<path d="M50 24A20 20 0 1 0 52 38" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M50 24A20 20 0 1 0 52 38" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M42 22h12V10z" fill="#fff" ${SW}/>`,
  bomb: `<circle cx="28" cy="38" r="20" fill="#2b2b3a" ${SW}/><path d="M40 22l6-6" stroke="${OL}" stroke-width="7"/><path d="M46 16c4-4 8-2 10-6" fill="none" stroke="#c98a0b" stroke-width="3"/><circle cx="56" cy="9" r="4" fill="#ffd34b"/><circle cx="21" cy="31" r="5" fill="#fff" opacity=".5"/>`,
  ball: `<circle cx="32" cy="32" r="26" fill="#fff" ${SW}/><path d="M32 20l10 7-4 12H26l-4-12z" fill="${OL}"/><path d="M32 6v14M42 27l14-5M38 39l8 12M26 39l-8 12M22 27L8 22" stroke="${OL}" stroke-width="3"/>`,
  crystal: `<path d="M32 4l16 18-16 38-16-38z" fill="#6ef" ${SW}/><path d="M16 22h32M32 4v56" stroke="${OL}" stroke-width="2.5" opacity=".5"/>`,
  flag: `<path d="M14 58V6" stroke="${OL}" stroke-width="5" stroke-linecap="round"/><path d="M16 8h36l-8 12 8 12H16z" fill="#4bdc6a" ${SW}/>`,
  wave: `<path d="M4 40c8-10 14-10 20 0s14 10 20 0 12-10 16-4v22H4z" fill="#ff7b2e" ${SW}/><path d="M4 30c8-8 14-8 20 0" fill="none" stroke="#ffd34b" stroke-width="3"/>`,
  layers: `<path d="M32 6l26 12-26 12L6 18z" fill="#ffd34b" ${SW}/><path d="M6 30l26 12 26-12M6 42l26 12 26-12" fill="none" ${SW}/>`,
  info: `<circle cx="32" cy="32" r="26" fill="#3fa9ff" ${SW}/><circle cx="32" cy="20" r="4" fill="#fff"/><path d="M32 30v18" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`,
  warn: `<path d="M32 6l28 50H4z" fill="#ffd34b" ${SW}/><path d="M32 24v16" stroke="${OL}" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="48" r="3.5" fill="${OL}"/>`,
  volume: `<path d="M8 24h12l16-14v44L20 40H8z" fill="#fff" ${SW}/><path d="M44 22c5 5 5 15 0 20M50 16c9 9 9 23 0 32" fill="none" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`,
  cpu: `<rect x="14" y="14" width="36" height="36" rx="5" fill="#9aa4bb" ${SW}/><rect x="22" y="22" width="20" height="20" rx="2" fill="#4bdc6a" ${SW}/>${[20, 32, 44].map(v => `<path d="M${v} 6v8M${v} 50v8M6 ${v}h8M50 ${v}h8" stroke="${OL}" stroke-width="3.5"/>`).join('')}`,
  team: `<circle cx="20" cy="22" r="9" fill="#3fa9ff" ${SW}/><circle cx="44" cy="22" r="9" fill="#ff4b5c" ${SW}/><path d="M6 54c1-12 7-18 14-18s13 6 14 18zM30 54c1-12 7-18 14-18s13 6 14 18z" fill="#fff" ${SW}/>`,
  timer: `<circle cx="32" cy="36" r="22" fill="#fff" ${SW}/><path d="M26 6h12M32 6v8" stroke="${OL}" stroke-width="4" stroke-linecap="round"/><path d="M32 36V22M32 36l9 6" stroke="#ff4b5c" stroke-width="4.5" stroke-linecap="round"/>`,
  grav: `<circle cx="32" cy="20" r="12" fill="#c56bff" ${SW}/><path d="M32 36v20M24 48l8 8 8-8" fill="none" stroke="${OL}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  lava: `<path d="M4 34c6-6 10-6 14 0s10 6 14 0 10-6 14 0 10 6 14 0v26H4z" fill="#ff7b2e" ${SW}/><circle cx="20" cy="22" r="4" fill="#ffd34b" ${SW}/><circle cx="42" cy="14" r="3" fill="#ffd34b" ${SW}/>`,
  water: `<path d="M4 30c6-6 10-6 14 0s10 6 14 0 10-6 14 0 10 6 14 0v28H4z" fill="#3fa9ff" ${SW}/><path d="M4 44c6-6 10-6 14 0s10 6 14 0 10-6 14 0 10 6 14 0" fill="none" stroke="#bfe6ff" stroke-width="3"/>`,
  ice: `<path d="M32 4v56M8 18l48 28M8 46l48-28" stroke="${OL}" stroke-width="8" stroke-linecap="round"/><path d="M32 4v56M8 18l48 28M8 46l48-28" stroke="#bfe6ff" stroke-width="4" stroke-linecap="round"/>`,
  spike: `<path d="M4 56l10-30 10 30 8-36 8 36 10-30 10 30z" fill="#dfe6ee" ${SW}/>`,
  portal: `<ellipse cx="32" cy="32" rx="18" ry="26" fill="none" stroke="${OL}" stroke-width="10"/><ellipse cx="32" cy="32" rx="18" ry="26" fill="#2b1a4a" stroke="#ff8a2b" stroke-width="5"/><ellipse cx="32" cy="32" rx="9" ry="15" fill="none" stroke="#c56bff" stroke-width="3"/>`,
  laser: `<rect x="24" y="4" width="16" height="10" rx="2" fill="#555" ${SW}/><rect x="24" y="50" width="16" height="10" rx="2" fill="#555" ${SW}/><path d="M32 14v36" stroke="#ff2b4b" stroke-width="7"/><path d="M32 14v36" stroke="#fff" stroke-width="2"/>`,
  crate: `<rect x="8" y="8" width="48" height="48" rx="3" fill="#c48a4b" ${SW}/><path d="M12 12l40 40M52 12L12 52" stroke="#7a4f22" stroke-width="5"/><rect x="8" y="8" width="48" height="48" rx="3" fill="none" ${SW}/>`,
  spring: `<path d="M16 54h32M20 46l24-6-24-6 24-6-24-6 24-6" fill="none" stroke="${OL}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 46l24-6-24-6 24-6-24-6 24-6" fill="none" stroke="#4bdc6a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><rect x="14" y="8" width="36" height="8" rx="3" fill="#ff4b5c" ${SW}/>`,
  block: `<rect x="6" y="18" width="52" height="30" rx="4" fill="#6a7a8e" ${SW}/><rect x="6" y="18" width="52" height="8" rx="3" fill="#7ed957" ${SW}/>`,
  movblock: `<rect x="14" y="24" width="36" height="18" rx="3" fill="#6a7a8e" ${SW}/><path d="M4 33l8-7v14zM60 33l-8-7v14z" fill="#ffd34b" ${SW}/>`,
  arrowpad: `<rect x="4" y="38" width="56" height="16" rx="3" fill="#3b3" ${SW}/><path d="M14 28l14 0-4-8 18 14-18 14 4-8H14z" fill="#fff" ${SW}/>`,
  brake: `<rect x="4" y="34" width="56" height="18" rx="3" fill="#fff" ${SW}/>${[0, 1, 2].map(i => `<rect x="${10 + i * 16}" y="34" width="8" height="18" fill="#ff4b5c"/>`).join('')}<rect x="4" y="34" width="56" height="18" rx="3" fill="none" ${SW}/>`,
  spawn: `<circle cx="32" cy="22" r="10" fill="#ff2b2b" ${SW}/><path d="M32 32v22M20 58h24" stroke="${OL}" stroke-width="4" stroke-linecap="round"/>`,
  eraser: `<path d="M8 40L32 16l20 20-24 24H16z" fill="#ff9cc2" ${SW}/><path d="M20 28l20 20" stroke="${OL}" stroke-width="3"/><path d="M28 60h28" stroke="${OL}" stroke-width="3.5" stroke-linecap="round"/>`,
  theme: `<circle cx="32" cy="32" r="26" fill="#8fd3ff" ${SW}/><path d="M6 36l14-10 12 8 10-6 16 10v4c-4 12-14 20-26 20S10 50 6 36z" fill="#4bdc6a" ${SW}/><circle cx="44" cy="18" r="6" fill="#ffd34b" ${SW}/>`,
  octopus: `<path d="M14 30a18 18 0 0 1 36 0v6c0 4-4 6-6 4-2 6 2 12-2 14s-4-8-8-8-2 10-6 10-4-10-8-10-2 8-6 6 2-10-2-14c-2 2-6 0-6-4z" fill="#c068d8" ${SW}/><circle cx="25" cy="28" r="4" fill="#fff"/><circle cx="39" cy="28" r="4" fill="#fff"/><circle cx="26" cy="29" r="2" fill="${OL}"/><circle cx="40" cy="29" r="2" fill="${OL}"/>`,
  ok: `<path d="M12 34l13 13 27-29" fill="none" stroke="${OL}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 34l13 13 27-29" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
};
function ICON(name, size = 32, cls = '') {
  const body = ICONS[name] || ICONS.info;
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
}
/* Kleines Helferlein für DOM: <span class="ico">…svg…</span> */
function icon(name, size = 28, cls = '') { return el('span', { class: 'icw ' + cls, html: ICON(name, size) }); }
/* Selbst gezeichnete Flaggen für die Sprachauswahl */
function FLAG(k, w = 34) {
  const h = Math.round(w * 2 / 3), o = `<rect x=".75" y=".75" width="28.5" height="18.5" rx="2" fill="none" stroke="#14122a" stroke-width="1.5"/>`;
  const body = {
    de: `<rect width="30" height="6.67" fill="#111"/><rect y="6.67" width="30" height="6.67" fill="#dd0000"/><rect y="13.33" width="30" height="6.67" fill="#ffce00"/>`,
    en: `<rect width="30" height="20" fill="#1f3c88"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#cf142b" stroke-width="1.6"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/><path d="M15 0v20M0 10h30" stroke="#cf142b" stroke-width="3.4"/>`,
    ru: `<rect width="30" height="6.67" fill="#fff"/><rect y="6.67" width="30" height="6.67" fill="#0039a6"/><rect y="13.33" width="30" height="6.67" fill="#d52b1e"/>`,
    es: `<rect width="30" height="20" fill="#c60b1e"/><rect y="5" width="30" height="10" fill="#ffc400"/>`,
    zh: `<rect width="30" height="20" fill="#de2910"/><path d="M5 2.6l1.1 3.2h3.3l-2.7 2 1 3.2-2.7-2-2.7 2 1-3.2-2.7-2h3.3z" fill="#ffde00"/>${[[11, 2.4], [13, 4.6], [13, 7.6], [11, 9.8]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#ffde00"/>`).join('')}`
  }[k] || '';
  return `<svg class="ic flag" width="${w}" height="${h}" viewBox="0 0 30 20" aria-hidden="true"><clipPath id="fc${k}"><rect width="30" height="20" rx="2"/></clipPath><g clip-path="url(#fc${k})">${body}</g>${o}</svg>`;
}

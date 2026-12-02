# Stickman Duelist

Ragdoll-Stickman-Duelle im Browser – lokal 1–4 Spieler, CPU-Gegner, LAN (Beta). Kein Build nötig.

## Download
Fertige Apps unter **Releases**: Linux (.AppImage/.deb), Windows (Setup/portable .exe), Android (.apk, unsigniert), iOS (.ipa, unsigniert). Alles läuft offline.
Neues Release bauen: Tag `pre-*` oder `v*` pushen (GitHub Actions, `.github/workflows/release.yml`).

## Starten (Quellcode)
- **Offline:** `web/index.html` im Browser öffnen (alles außer LAN funktioniert).
- **Mit LAN:** `./start.sh` (oder `python3 server.py`) → http://localhost:8765. Andere Geräte im WLAN öffnen `http://<IP>:8765` → LAN → Raum-Code eingeben.

## Steuerung
| Spieler | Bewegen | Angriff | Skill |
|---|---|---|---|
| Solo | WASD / Pfeile | F / J / Leertaste | G / K |
| P1 | WASD | F | G |
| P2 | Pfeile | . | - |
| P3 | IJKL | O | P |
| P4 | Num 8/4/5/6 | Num 7 | Num 9 |
| Gamepad / Touch | Stick | X / automatisch | Stick schnippen (Flick) oder B/Y |

↑ halten = Sprung aufladen, ↓ halten = Energieschild, Esc = Pause.

## Inhalt
67 Waffen (Nahkampf/Fernkampf/Spezial, 1–3 farbige Skills, 15 Rollen), 46 Arenen (41 Battle, 3 Survival, 2 Minispiel),
Battle mit Farbkreis-Teams, Survival (Koop, Upgrades, Reroll, Basis), Boss-Modus (ab Level 12), 6 Minispiele,
7 Regel-Modifikatoren, Map-Editor, Waffen-Upgrades/Evolution, Meisterschaften, Hüte, Hintergründe, Login-Bonus,
Physik-Profile (Retro-Editionen), Regeln Schwerkraft / Instant-KO / Energieschild.

App lokal bauen: `npm ci && npx tauri build` (Tauri 2, Rust). Der LAN-Server ist in der App eingebaut (`src-tauri/src/lan.rs`).

Tests: `cd tests && npm i && node smoke.js` (benötigt laufenden Server).

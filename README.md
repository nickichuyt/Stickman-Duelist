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

Hoch halten lädt den Sprungbalken – erst **voll geladen** wird man automatisch hochgeschleudert (vorher loslassen = kein Sprung).
Runter halten = Energieschild: hält **3 Treffer**, wird dabei kleiner und zerbricht beim dritten (lange Abklingzeit).
HP erscheint nur über dem Kopf, wenn jemand getroffen wird. Esc oder Pause-Knopf = Pause.

## LAN & SuperLAN
- **LAN-Duell** (Battle-Modi): bis zu 4 Spieler auf mehreren Geräten im selben WLAN.
- **SuperLAN** (am PC versteckt am „4 Spieler“-Button – mit der Maus darüberfahren; auf starken iPads sichtbar daneben): Raum für **bis zu 32 Spieler**. Jedes Handy oder jeder weitere PC tritt mit **1–2 Spielern** bei (Handy: linke/rechte Bildschirmhälfte, PC: WASD + Pfeile). Freie Plätze können mit CPUs aufgefüllt werden.

## iOS/iPadOS: natives Rendering
Auf iPhone/iPad zeichnet ein Swift/Metal-Renderer (`src-tauri/ios-native/SDNative.swift`) das Spielbild hinter der WebView. JavaScript beschreibt jedes Bild als Liste einfacher Zeichenbefehle (`web/js/native.js`); Menüs, Texte und Spiellogik bleiben in JavaScript. Abschaltbar in den Einstellungen. Test: Actions → „iOS-Simulator-Test“.

## Sprachen
Deutsch, English, Русский, Español, 中文 – umschaltbar im Namens-Dialog (Stift neben dem Namen) oder in den Einstellungen. `tests/i18n-check.js` meldet fehlende Übersetzungen.

## Inhalt
67 Waffen (Nahkampf/Fernkampf/Spezial, 1–3 farbige Skills, 15 Rollen), 46 Arenen (41 Battle, 3 Survival, 2 Minispiel),
Battle mit Farbkreis-Teams, Survival (Koop, Upgrades, Reroll, Basis), Boss-Modus (ab Level 12), 6 Minispiele,
7 Regel-Modifikatoren, Map-Editor, Waffen-Upgrades/Evolution, Meisterschaften, Hüte, Hintergründe, Login-Bonus,
Physik-Profile (Retro-Editionen), Regeln Schwerkraft / Instant-KO / Energieschild.

App lokal bauen: `npm ci && npx tauri build` (Tauri 2, Rust). Der LAN-Server ist in der App eingebaut (`src-tauri/src/lan.rs`).

Tests (Server muss laufen): `cd tests && npm i && cd .. && node tests/smoke.js && node tests/interact.js && node tests/ui-shots.js`

App-Logo: `src-tauri/app-icon.png` ist die einzige Quelle. Nach einer Änderung: `npx tauri icon src-tauri/app-icon.png -o src-tauri/icons && python3 tools/make_icons.py src-tauri/app-icon.png src-tauri/icons`.
Jedes Release prüft APK (Release + Debug), IPA, DEB und AppImage automatisch mit `tools/verify_icons.py` – ein falsches oder fehlendes Icon lässt den Build fehlschlagen.

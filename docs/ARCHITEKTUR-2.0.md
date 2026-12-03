# Stickman Duelist 2.0 – Neuentwicklung in Swift und Rust

Ziel: Das Spiel läuft nativ statt in einer WebView.

| Plattform | Sprache | Inhalt |
|---|---|---|
| iPhone, iPad (universelle App) | **Swift** | Spiellogik, SwiftUI-Menüs, Metal-Rendering, LAN-Host/-Mitspieler |
| Android, Windows, Linux | **Rust** | Spiellogik, Menüs und Rendering (wgpu/egui), LAN-Host/-Mitspieler |
| Server (LAN/SuperLAN, optional dediziert) | **Rust** | Raum-Vermittlung, optional selbst Host ohne Bildschirm |

## Grundsätze

1. **Ein Protokoll für alle.** Der Host rechnet das Spiel, Mitspieler senden nur Eingaben und zeigen Momentaufnahmen.
   Darum können iPad (Swift) und Android/PC (Rust) gemeinsam spielen, obwohl die Spiellogik zweimal existiert.
   Das Protokoll wird in `docs/PROTOKOLL.md` festgeschrieben und von beiden Seiten getestet.
2. **Gleiche Regeln, gleiche Daten.** Waffen, Skills, Arenen, Hüte und Übersetzungen liegen als JSON in `shared/`
   und werden von Swift und Rust gelesen – so bleiben beide Versionen bei Balancing-Änderungen gleich.
3. **Referenz ist die Web-Version (Alpha 1.x).** Jede Portierung wird mit Testfällen gegen sie geprüft
   (gleiche Startwerte → gleiche Bewegung, gleicher Schaden). Die Web-Version bleibt spielbar, bis 2.0 fertig ist.
4. **SuperLAN bis 32 Spieler** auf PC, Server und starken iPads (ab 6 Kernen / 6 GB).

## Verzeichnisse

```
shared/            Daten (JSON): Waffen, Skills, Arenen, Hüte, Themes, Texte in 5 Sprachen
docs/              Architektur, Netzwerkprotokoll
rust/core/         Spielkern (Physik, Ragdolls, Waffen, KI, Modi, Editor-Daten, Speicherstand, LAN-Protokoll)
rust/client/       App für Windows, Linux, Android (Rendering + Menüs)
rust/server/       LAN-/SuperLAN-Server
apple/             Swift-App (iOS/iPadOS), Xcode-Projekt per XcodeGen
web/               bisherige Version (Referenz, bleibt bis 2.0)
```

## Reihenfolge

1. Daten nach `shared/` auslagern (aus `web/js/data.js` und `i18n-data.js` erzeugen) – die Web-Version liest sie ebenfalls.
2. Netzwerkprotokoll dokumentieren; Rust-Server (ersetzt `server.py` und `lan.rs`).
3. Rust-Spielkern: Physik und Ragdolls → Waffen/Skills → KI → Modi; Testfälle gegen die Web-Version.
4. Rust-Client (PC zuerst, dann Android).
5. Swift-App: Spielkern in Swift → Metal-Rendering (aus Alpha 1.2) → SwiftUI-Menüs.
6. Plattformübergreifender LAN-Test (iPad ↔ PC ↔ Android), dann Release 2.0.

## Grenzen beim Testen

Swift wird auf GitHub-Macs gebaut und im iOS-Simulator per Screenshot geprüft. Ein echtes iPad-Spielgefühl
(Touch, Leistung) kann nur auf dem Gerät getestet werden.

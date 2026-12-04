# Gemini-Prompts für Stickman Duelist (Alpha 1.5 – neue Grafik)

## So gehst du vor

1. Öffne **einen** Gemini-Chat und schicke zuerst den **Stil-Block** (unten). Erstelle alle Bilder im selben Chat,
   dann passen sie zusammen. Wird der Stil mit der Zeit anders, schicke den Stil-Block noch einmal.
2. Danach jeweils **einen** Prompt pro Bild schicken. Gefällt ein Bild nicht: „Nochmal, gleicher Stil“ oder Wunsch dazuschreiben.
3. Bilder speichern unter:
   `~/Schreibtisch/Claude CODE/Zur Bearbeitung/gemini/` mit **genau dem Dateinamen**, der über dem Prompt steht.
   Die Endung ist egal (.png/.jpg/.webp).
4. Sag mir Bescheid. Ich mache den Rest: zuschneiden, Kacheln nahtlos machen, Hintergrund freistellen, verkleinern,
   ins Spiel einbauen und prüfen. Fehlende Bilder sind kein Problem: Dann zeichnet das Spiel diese Teile selbst.

Die Prompts sind auf Englisch, weil Gemini damit verlässlicher genau das malt, was gemeint ist.
Du musst nicht alles auf einmal machen. Diese Reihenfolge lohnt sich am meisten: **A → B → C → D → E**.

---

## Stil-Block (zuerst schicken)

```
You will create a set of matching images for my own original 2D fighting game "Stickman Duelist"
(simple black-outlined stick figures fight on floating platforms). Use ONE consistent art style for every image I ask for:
- stylized 2D game art, clean painterly vector look, soft gradients, subtle paper/brush texture
- bold, simple, readable shapes; gentle rim light; soft atmospheric depth (far layers lighter and bluer)
- rich but slightly muted colors, so small brightly colored characters in front stay easy to see
- NO text, NO letters, NO numbers, NO logos, NO watermark, NO signature, NO UI, NO frames or borders
- NO characters, NO people, NO stick figures, NO animals unless I ask for them
- not a copy of any existing game; original designs only
Reply only with the image each time. Confirm with "ready".
```

---

## A) Arena-Hintergründe (14 Bilder, Querformat 16:9)

Für jeden Hintergrund gilt zusätzlich, einfach mitschicken:
`Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple (platforms will be drawn on top there). No ground platforms in the foreground.`

**bg-sky**
```
Arena background "Floating Islands in the Sky": bright blue sky with soft white cumulus clouds, a few distant
floating rock islands with tiny waterfalls and green grass tops, warm sunlight from the upper left. Colors: #5fb4f5 to #d8f1ff.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-sunset**
```
Arena background "Sunset Valley": large low orange sun, layered hills and mesas as silhouettes in purple and rose,
glowing orange-pink sky with thin clouds. Colors: #ff7e5f to #feb47b, hills #5a3d5c.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-night**
```
Arena background "Starry Night": deep navy night sky full of stars, a big pale moon, faint milky way,
distant mountain ridge silhouettes with a few warm tiny window lights. Colors: #0b1026 to #2b3a67, accents #7a8cff.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-lava**
```
Arena background "Volcano Core": dark red-brown cave of basalt, distant erupting volcano, rivers of glowing lava far away,
floating embers and ash, orange glow from below. Colors: #2a0a05 to #7a1f0a, glow #ff7b2e.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-ocean**
```
Arena background "Harbor Sea": open ocean with gentle waves, distant lighthouse on a rocky cliff, a few sailing boat
silhouettes on the horizon, seagull-free sky with soft clouds. Colors: #1b5c8f to #8fd3ff, sand #e8d49a.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-ice**
```
Arena background "Ice Temple": pale blue glacier valley, giant ice crystals and frozen pillars of an ancient temple,
light snowfall, cold bright light. Colors: #a8d8ff to #f0fbff, ice #7aa7c7.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-neon**
```
Arena background "Neon City": dark purple synthwave city skyline at night, glowing magenta and cyan neon lines,
a perspective grid floor fading into the horizon, a large striped retro sun. Colors: #120024 to #3a0060, neon #ff2bd6.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-forest**
```
Arena background "Deep Forest": layered pine and oak forest, sunbeams through the canopy, soft mist between tree layers,
moss and ferns far in the back. Colors: #4a7c59 to #c9e4a0, wood #4a3b2a.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-desert**
```
Arena background "Desert Tower": warm sand dunes, a tall ancient sandstone tower and ruins in the distance,
heat haze, a few cacti silhouettes, bright pale yellow sky. Colors: #f6c56b to #fff1c7, stone #b5803d.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-cave**
```
Arena background "Crystal Cave": dark grey-blue cavern, stalactites hanging from the top, glowing purple and blue crystals
on the walls, faint light rays from a crack above. Colors: #15151c to #2c2c3a, rock #3e3e4e.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-graveyard** (Zombie-Survival)
```
Arena background "Haunted Graveyard": spooky but not gory, crooked tombstones and dead trees as silhouettes,
an old chapel far away, green fog, full moon behind thin clouds, a few crows on branches. Colors: #1d1f2e to #4b3f5e, moss #6d8a5a.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-stadium**
```
Arena background "Night Stadium": big football stadium seen from the pitch, packed stands as soft colorful blurry dots,
four floodlight towers with bright beams, dark green night sky. Colors: #0f2a14 to #2f6f3a.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-sakura**
```
Arena background "Cherry Blossom Garden": pink cherry trees, a small wooden bridge and a pagoda far away,
falling petals, soft pastel morning light. Colors: #ffc3d8 to #fff0f5, wood #6b4a5a.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

**bg-storm**
```
Arena background "Thunderstorm": dark grey storm clouds, lightning bolts in the distance, heavy slanted rain,
a rocky coastline and a ruined tower silhouette. Colors: #20242c to #4a5260, light #9aa3b5.
Landscape 16:9, 1920x1080. Background only. Keep the lower-middle third calm and simple. No ground platforms in the foreground.
```

---

## B) Plattform-Texturen (14 Bilder, quadratisch, nahtlos kachelbar)

Für jede Textur zusätzlich mitschicken:
`Seamless tileable texture, square 1:1, 1024x1024, viewed straight from the front, flat even lighting, no perspective, no shadows at the edges, no objects.`

| Dateiname | Prompt |
|---|---|
| **tile-sky** | `Grey-blue stone blocks with rounded edges and small cracks, like a floating island underside. Base color #5b6b7a.` |
| **tile-sunset** | `Purple-brown sandstone layers with soft horizontal strata. Base color #5a3d5c.` |
| **tile-night** | `Dark blue-violet cobblestone wall, smooth worn stones. Base color #2e3557.` |
| **tile-lava** | `Black basalt rock with thin glowing orange cracks. Base color #3b2a26.` |
| **tile-ocean** | `Weathered wooden dock planks, horizontal boards with nails. Base color #6b5a3f.` |
| **tile-ice** | `Light blue packed ice with white frost lines and tiny bubbles. Base color #7aa7c7.` |
| **tile-neon** | `Dark metal panels with thin glowing magenta seams, sci-fi. Base color #1d1d3a.` |
| **tile-forest** | `Dark earth with roots and small pebbles. Base color #4a3b2a.` |
| **tile-desert** | `Warm sandstone bricks, slightly eroded. Base color #b5803d.` |
| **tile-cave** | `Rough grey cave rock with a few tiny blue crystal specks. Base color #3e3e4e.` |
| **tile-graveyard** | `Old mossy grey stone bricks, cracked. Base color #3b3540.` |
| **tile-stadium** | `Light grey concrete with subtle seams. Base color #cfd6cf.` |
| **tile-sakura** | `Dark reddish wood with fine grain, Japanese garden style. Base color #6b4a5a.` |
| **tile-storm** | `Wet dark slate stone tiles. Base color #3a3f4a.` |

**obj-crate**
```
A single wooden crate seen exactly from the front, square, with a dark frame and an X brace, filling the whole image edge to edge.
Square 1:1, 1024x1024, flat even lighting, no perspective, no background visible.
```

---

## C) Hauptmenü

**ui-menu** (Hintergrund hinter dem Hauptmenü)
```
Wide key art background for the main menu: an epic floating arena high above the clouds at dusk, several floating platforms
connected by light bridges, dramatic purple-blue sky with warm orange rim light, glowing particles.
Keep the center calm and darker (a logo and buttons will sit on top). No characters.
Landscape 16:9, 1920x1080.
```

---

## D) Modus-Bilder (10 Bilder, Querformat 2:1)

Für jedes zusätzlich: `Wide banner 2:1, 1600x800, illustration for a game menu button, simple bold composition, centered subject, no text.`
Hier dürfen Stickmen vorkommen: `simple black-outlined stick figures with round heads` (nur bei den Modi, die es unten erwähnen).

| Dateiname | Prompt |
|---|---|
| **card-1p** | `One blue stick figure with a katana in a heroic pose on a floating platform, blue color theme.` |
| **card-2p** | `Two stick figures, red and blue, clashing a sword and a laser sword, sparks, green color theme.` |
| **card-3p** | `Three stick figures with a scythe, a trident and a pistol in a triangle standoff, yellow color theme.` |
| **card-4p** | `Four stick figures with hammer, axe, spear and bow in a chaotic brawl, red color theme.` |
| **card-boss** | `A huge dark armored stick figure boss with glowing red eyes and a giant hammer, towering over a tiny hero, dark red theme.` |
| **card-survival** | `Cartoon zombie stick figures with green skin, torn clothes and glowing eyes shambling out of fog in a graveyard, one brave hero in front, green theme, spooky but not gory.` |
| **card-mini** | `Playful collage: a soccer ball, a falling block puzzle, a race finish flag and a sumo ring, purple theme. No characters.` |
| **card-editor** | `A blueprint-style workshop: grid paper, floating platform pieces, a pencil and a wrench, teal theme. No characters.` |
| **card-shop** | `A treasure chest overflowing with gold coins, fancy hats and shiny weapons, green theme. No characters.` |
| **card-daily** | `A gift box with a golden ribbon bursting with light and coins, pink theme. No characters.` |

---

## E) Waffen-Bilder (für Shop und Auswahl, optional)

Diesen Satz **einmal** schicken, danach nur noch die Waffe aus der Liste nennen (z. B. „icon-katana: Katana“):
```
From now on draw single weapon icons in the same style: one weapon, diagonal from bottom-left to top-right, centered,
filling about 80% of the image, thick dark outline, bright readable colors, soft highlight.
Background: one flat solid pure magenta color #FF00FF, no gradient, no shadow on the background.
Square 1:1, 1024x1024. No text, no hands, no characters.
```

Dateiname = `icon-<id>`. Liste (id: Beschreibung):

sword: classic steel sword · dualsaber: double-bladed cyan energy saber · katana: katana with gold guard ·
rapier: thin rapier with round guard · scythe: purple reaper scythe · axe: wood-handled battle axe ·
hammer: big sledgehammer · spear: wooden spear · lance: knight's lance · staff: fighting staff with gold caps ·
dagger: short dagger · nunchucks: nunchucks · boxing: red boxing glove · gauntlet: armored fist gauntlet ·
shieldw: round shield with gold rim · saw: spinning circular saw on a handle · pickaxe: pickaxe ·
flail: spiked morning star flail · lasersword: glowing laser sword · yoyo: yo-yo · boots: combat boot ·
icecream: ice cream cone as a weapon · lollipop: giant swirl lollipop · bow: wooden bow · crossbow: crossbow ·
sniper: long sniper rifle · gun: cartoon pistol · plasma: sci-fi plasma pistol · bazooka: bazooka tube ·
armcannon: arm-mounted energy cannon · bomb: round black bomb with fuse · boomerang: boomerang ·
shuriken: four-point shuriken · kunai: kunai knife · blades: pair of throwing blades · cards: fan of playing cards ·
slingshot: slingshot · snowball: snowball · thunderbolt: yellow lightning bolt · fan: folding war fan ·
flashlight: flashlight with beam · laptop: laptop · shell: spiky blue turtle shell · football: american football ·
portalgun: sci-fi portal gun · magnet: red horseshoe magnet · grapple: grappling hook gun · guitar: electric guitar ·
harp: golden harp · paintbrush: big paintbrush · atom: glowing atom · potion: round potion flask ·
scepter: royal scepter with gem · trident: golden trident · anchor: ship anchor · battleaxe: double-headed battle axe ·
hoverboard: hoverboard · lightwheels: glowing light wheel · lantern: old lantern · snowflake: ice snowflake ·
soap: soap bar with bubbles · spring: big metal spring · umbrella: umbrella · wrench: wrench · shovel: shovel ·
basketball: basketball · firelance: flaming lance · claws: green zombie claws

---

## Was ich daraus mache

- Hintergründe: auf 1920×1080 zugeschnitten, leicht abgedunkelt, damit die Kämpfer gut sichtbar bleiben, mit Parallax-Bewegung.
- Texturen: nahtlos gemacht und auf alle Plattformen der passenden Arena gelegt. Die Oberkante zeichnet das Spiel weiter selbst (Gras, Schnee, Neon …).
- Waffen-Bilder: Magenta wird entfernt, die Bilder erscheinen im Shop und in der Auswahl.
- Alles bleibt offline in der App. Auf iPhone/iPad werden die Bilder ebenfalls nativ (Metal) gezeichnet.

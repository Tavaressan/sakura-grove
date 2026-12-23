# Caféy: what is old, a new structure and the media to pick from (#178)

A proposal for the owner. The text below is a draft; nothing is published until he has read it. The claim-by-claim check is in [REVIEW.md](REVIEW.md).

## Why it reads badly today

- **The hardware story is told twice and is the wrong one.** Architecture names a solid-state relay, Decisions spends an item on revision B (SSR, USB charger, breaker), Implementation on revision B's ERC. The module that was built is revision R3: a 15 A relay with a driver, 10 A and 1 A fuses, a varistor, a 12 V Hi-Link supply and an HLW8032 energy meter (Caféy talk notes, `docs/apresentacoes/roteiro.md` on `origin/main`; photos of the open module).
- **Results end before the product exists.** The only result is a breadboard test, followed by "That was not the assembled revision-B module". The assembled module brewed coffee from the app, the button and a schedule, and the paper was presented at EnGeTec 2026.
- **The credit is wrong.** "Solo capstone project" and "I did it on my own: … the electronic schematic and the assembly" contradict the owner's fact of 2026-12-23.
- **Limitations are partly stale** (the thermal test is done) and miss the honest ones the owner's notes state (no automated test on the ESP32; the brew time is fixed).
- **Three of the four images predate the build** (below).

## Proposed structure

The page keeps the schema's fixed order (`CASE_STUDY_SECTIONS` in `src/content/projects/schema.ts`) and the editorial rule (two sentences an item, three items a section). What changes is what each section holds: the device once in Architecture, its history once in Decisions, the build in Results.

**Summary:** role "Capstone: software solo, hardware with Alfabra Elevadores" · "Kotlin, ESP32 and C++, PostgreSQL" · "Research prototype, assembled and demonstrated".

| Section | Items (draft, first person) | Sources |
| --- | --- | --- |
| Context | 1. Kept: the base sits between the socket and an ordinary coffee maker, which is never opened. 2. "It was my capstone for the sixth semester of a software development degree, and I presented it as a paper at EnGeTec 2026." | readme; résumé |
| Objective | 1. Kept: remote switching, recurring schedules, automatic shut-off. 2. Kept, with the caveat: schedules run on the device, so a brew starts without Wi-Fi or internet "once its clock has synced". | readme, firmware; talk notes (#399) |
| Role | 1. "I built the software on my own: the firmware, the backend, the apps and the cloud setup." 2. "The hardware was built with major support from Alfabra Elevadores: my mentor, Alexandre Carobelli, Alfabra's CEO, and its engineers Ismael Lucena and Adalton Teixeira." 3. Optional, from the owner's LinkedIn text: "They reviewed my first circuit, and we soldered the boards together over three days." | owner, 2026-12-23 (new evidence `owner-credit`, private document); post 06 text |
| Architecture | 1. "An ESP32 with C++ firmware on ESP-IDF and FreeRTOS switches the coffee maker through a 15 A relay and measures its power with an HLW8032 meter. A button with an RGB ring, a temperature and humidity sensor and a buzzer are the local interface." 2. Kept: AWS IoT Core over MQTT with mutual TLS; Spring Boot and PostgreSQL. 3. Kept: Kotlin Multiplatform apps, and Bluetooth LE without internet. | firmware, hardware, talk notes; readme |
| Stack | Kept as is (it is a list of names). | readme, firmware, ci |
| Decisions | 1. Kept, merged: schedules in non-volatile memory, and the relay output held low at boot so the load stays off. 2. "The hardware went through three versions: a relay module on a breadboard, a solid-state relay, and the assembled R3 board with a 15 A relay, two fuses, a varistor and an energy meter." Why each change happened is not written down in one place: **owner to supply or approve**. 3. Kept: the enclosure moved from bent sheet metal to one 3D-printed body. | readme, firmware, status, hardware, talk notes, physical |
| Implementation | 1. Kept: CI for firmware, backend and apps; deploy workflows. 2. Kept: demo mode with mocked data. 3. "The power reading also checks each command: the app warns when the coffee maker should be on and draws no power." On `origin/main`: the app's diagnostic text "Preparo comandado, mas sem consumo detectado", with a test. | ci, status, talk notes, app source |
| Results | 1. "The assembled module brewed coffee in a real coffee maker from the app, from its button and from a schedule." 2. "I presented it at EnGeTec 2026, where the paper was accepted, and to the examining board at my college." 3. Kept: a backend and a web app were deployed for the course delivery. | talk notes, lab videos; résumé, talk videos; readme |
| Limitations | 1. "It is a research prototype, not a certified product." plus the safety sentence the owner chooses (REVIEW.md, question 2). 2. "The automated tests run on a PC with mocks, not on the ESP32. The brew time is fixed, because the coffee maker's extraction time was not measured." 3. Kept: no over-the-air updates; flashed over USB. | hardware, talk notes, spike-ota |

Left out on purpose: the cost (the owner's own figures differ, R$ 150 and R$ 250, and it is a metric without a source); "bivolt, up to 1200 W" (the hardware README says bivolt is not declared until validation); the brew that ends when the power draw stops, which is only on the branch of 2026-12-19, not on `main`; the professor's name, the co-presenter and everyone in the photos other than the three people the owner named.

Columbina follows by itself: her Caféy answers quote these sections. Her `team-or-solo` entry needs one hand edit: "Caféy was his capstone: he built the software on his own, and the hardware was built with major support from Alfabra Elevadores."

## Current images and why they are old

| File | Shows | From | Verdict |
| --- | --- | --- | --- |
| `bench-prototype.avif` | Breadboard, ESP32, button, LEDs, a two-channel relay module | Article figures, 2026 September | **Old**: hardware revision A on a breadboard; the module was built since |
| `app-home-prototype.avif` | Light design prototype of the home screen, illustrative data | Article figures (`home_mobile_prototype.png`, committed 2026-09-16) | **Old**: a design prototype; the built app, in the videos of December, is dark with a red "Preparar agora" button |
| `app-schedule-prototype.avif` | Light design prototype of the schedules screen | Same | **Old**, same reason |
| `symbol.avif` | Orange bean outline with a blue star | Brand assets | **Current**: it matches the app's launcher, desktop and web icons |

## Media catalogue

Read only; nothing was moved or changed. The folders the owner named: `~/Videos/cafey_videos/` (without `descartados/`), `~/Pictures`, `~/Projects/orca/cafey` and `~/Projects/orca/workspaces/cafey`. Duplicates were found by checksum and are listed once. A contact sheet with these IDs is outside the repository, at `/tmp/claude-1000/s/223306403062/scratchpad/w178/cafey-contact-sheet.jpg`.

"People": **faces** (a recognisable person other than the owner), **owner** (the owner only), **hands** (hands only), **none**. "Newer": newer than the current case-study images.

### Photos and video frames

| ID | Path (under `~/Projects/orca/cafey/docs/`) | Type | File date | Size | Resolution | Shows | People | Newer |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C01 | `midia/frames/2026-12-13-laboratorio/cafeteira_na_base_luzes_acesas.jpg` (= `mostruario/01-…`) | Frame | 2026-12-13 | 70 KB | 478×850 | Coffee maker on the red base, the name plate and the lit button | none | Yes |
| C02 | `midia/frames/…/cafeteira_na_base_lateral.jpg` | Frame | 2026-12-13 | 64 KB | 478×850 | Same, from the side | none | Yes |
| C03 | `midia/frames/…/botao_fisico_da_base.jpg` | Frame | 2026-12-13 | 71 KB | 478×850 | A finger on the base's button | hands (a wrist brace shows) | Yes |
| C04 | `midia/frames/…/app_preparando_com_cafeteira_na_base.jpg` (= `mostruario/03-…`) | Frame | 2026-12-13 | 61 KB | 478×850 | Phone app counting down a brew, coffee maker behind | hands | Yes |
| C05 | `midia/frames/…/app_pronta_com_cafeteira_na_base.jpg` | Frame | 2026-12-13 | 53 KB | 478×850 | App "Pronta", coffee maker behind | hands | Yes |
| C06 | `midia/frames/…/app_tela_inicio_em_primeiro_plano.jpg` | Frame | 2026-12-13 | 60 KB | 478×850 | App home screen in front | hands | Yes |
| C07 | `midia/frames/…/modulo_aberto_visao_geral.jpg` (= `mostruario/02-…`) | Frame | 2026-12-13 | 98 KB | 478×850 | Open module: power and logic boards | none | Yes, **inside of the module** |
| C08 | `midia/frames/…/modulo_aberto_placa_de_potencia.jpg` | Frame | 2026-12-13 | 102 KB | 478×850 | Power board, close | none | Yes, inside |
| C09 | `midia/frames/…/modulo_aberto_placa_logica_leds_acesos.jpg` | Frame | 2026-12-13 | 114 KB | 478×850 | Logic board with LEDs on | none | Yes, inside |
| C10 | `midia/frames/…/modulo_aberto_carcaca_levantada.jpg` | Frame | 2026-12-13 | 93 KB | 478×850 | Enclosure lifted off the boards | none | Yes, inside |
| C11 | `mostruario/alternativas/modulo-aberto-placa-de-potencia.jpg` | Photo | 2026-12-13 | 330 KB | 1800×863 | Power board, sharp: relay, fuse, Hi-Link supply, energy meter | none | Yes, inside |
| C12 | `mostruario/alternativas/modulo-aberto-closeup-esp32.jpg` | Photo | 2026-12-13 (taken 2026-11-25) | 312 KB | 1100×880 | Logic board: ESP32, sensor, buzzer | none | Yes, inside. **EXIF: phone make and model, date** (GPS fields empty) |
| C13 | `mostruario/alternativas/modulo-aberto-na-bancada.jpg` | Photo | 2026-12-13 | 894 KB | 2200×1266 | Open module and a multimeter on the bench | none | Yes, inside |
| C14 | `mostruario/alternativas/modulo-com-cafeteira-e-equipe-lab.jpg` | Photo | 2026-12-13 | 513 KB | 2200×1370 | Four people behind the module and coffee maker | **faces** | Yes |
| C15 | `mostruario/alternativas/modulo-com-cafeteira-recorte-foto-lab.jpg` | Photo | 2026-12-13 | 117 KB | 760×760 | Crop of C14: the module, torsos behind | bodies, no faces | Yes |
| C16 | `mostruario/alternativas/app-projetado-na-apresentacao.jpg` | Photo | 2026-12-13 | 35 KB | 1024×576 | App projected in a talk, a presenter far away | owner, small | Yes |
| C17 | `mostruario/alternativas/render-3d-carcaca.png` | Render | 2026-12-13 | 42 KB | 800×550 | Round enclosure | none | Newer, but **not what was built** |
| C18 | `mostruario/alternativas/render-3d-carcaca-explodida.png` | Render | 2026-12-13 | 54 KB | 800×650 | Round enclosure, exploded | none | Same |
| C19 | `mostruario/alternativas/app-telas-prototipo.png` | Image | 2026-12-13 | 329 KB | 1561×963 | Three design-prototype screens (home, schedules, care) | none | No: the same prototype family as today's |
| C20 | `mostruario/alternativas/diagrama-arquitetura.png` (= `cafey_presentation/Cafey Architecture.png`) | Diagram | 2026-11-10 | 194 KB | 1855×998 | Architecture diagram | none | Yes; check that it matches R3 |
| C21 | `~/Videos/cafey_videos/apresentacao_cafey_engetec_fatec_zl.jpeg` (= `posts_linkedin/07_engetec_foto_equipe.jpeg`) | Photo | 2026-12-12 | 1.3 MB | 4160×3120 | The owner with three people at EnGeTec | **faces** | Yes |

Also in the folders, not recommended: the article's other figures (rev A schematic, sheet-metal CAD views, prototype screens for rhythm, care and a dark base screen; 2026-11-05); 15 Swagger screenshots of the API for a course assignment (`docs/av2/evidencias/backend/`, 2026-11-19; they show request and response bodies); slide templates and coffee artwork (`cafey_presentation/`, copied byte for byte in `~/Pictures/presentations/`); the app's icons.

### Videos

| ID | Path (under `~/Videos/cafey_videos/` unless noted) | Date | Size | Resolution | Length | Shows | People |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V05 | `cafey_montado_ideal.mp4` (= `~/Projects/orca/cafey/docs/midia/videos/…/cafey_preparo_pelo_app.mp4`; the LinkedIn post 01 is a re-encode) | 2026-12-15 | 7.6 MB | 478×850 | 0:33 | "Preparar agora" in the app starts the coffee maker on the base | hands |
| V06 | `cafey_montado_bom.mp4` (= `…/cafey_cafeteira_na_base_e_botao_fisico.mp4`) | 2026-12-15 | 11.6 MB | 478×850 | 0:57 | Coffee maker on the base, then the button | hands |
| V07 | `cafey_montado_interior.mp4` (= `…/cafey_modulo_aberto_placas_internas.mp4`) | 2026-12-15 | 23.7 MB | 478×850 | 2:19 | The open module, boards and wiring | hands with a wrist brace; **inside of the module**, which the owner kept out of LinkedIn |
| V18 | `~/Projects/orca/workspaces/cafey/preparo-aquecimento/docs/apresentacoes/backup_preparar_pelo_app.mp4` | 2026-12-18 | 3.3 MB | 478×850 | 0:13 | The app starting a brew | hands |
| V01 | `apresentacao_cafey__engetec_fatec_zl.mp4` | 2026-12-12 | 69.6 MB | 1024×576 | 12:48 | The EnGeTec talk | **faces** (co-presenter, session chair) |
| V02 | `apresentacao_cafey_completa_fatec_itaquera.mp4` | 2026-12-12 | 105.9 MB | 1024×576 | 19:30 | The full college talk, app on the screen, module on a stand | **faces** (co-presenter) |
| V03, V04 | `apresentacao_cafey_fatec_itaquera_fragmento_01.mp4`, `_02.mp4` | 2026-12-12 | 15.2, 21.1 MB | 1024×576 | 2:47, 3:53 | Parts of V02 | **faces** |
| V09–V14 | `posts_linkedin/03_…`, `05_…` (and its 10 MB copy), `06_…`, `07_…`, `08_…` | 2026-12-15 | 4.4–12.2 MB | 1024×576 | 0:33–1:13 | Cuts of the talks for the LinkedIn posts | **faces** |

`~/Pictures/Screenshots` (440 files): three are Caféy's, all superseded designs (a rectangular enclosure in FreeCAD, a round enclosure with the SSR, the DHT11 in a simulator); one shows an article submission page with a personal email address. The rest are course quizzes, an online job fair and games. `~/Pictures/Cafey_apresentacao/`, which the talk notes name for the original phone videos, does not exist on this computer.

## Recommendation

Up to five figures, in this order:

1. **C01**, the coffee maker on the base: the product as built, no people. Replaces the breadboard.
2. **C04**, the real app counting down a brew, coffee maker behind. Replaces both design prototypes.
3. **C03** (or a frame of V06), the button: the brew without a phone. The wrist brace shows; if the owner prefers, a frame of V06 without it.
4. **C11**, the power board, only if the owner allows the inside to be shown. It is the sharpest photo and shows R3 (relay, fuse, supply, energy meter). Otherwise skip it.
5. **The symbol**, kept.

Not recommended: C14, C21 and every talk video (faces of people who have not agreed; the owner's permission covers three names, not photos); C17 and C18 (a design that was not built); C19 (the same prototypes as today).

The frames are 478×850, from videos sent through a messaging app. If the original phone files exist, frames taken from them would be sharper.

## How the picked files would enter the repository

Only after the owner picks, in the issue that makes the change: resize, convert to AVIF with metadata stripped (`magick <in> -auto-orient -strip -resize <w>x <out>.avif`), then check that `identify -format '%[EXIF:*]'` prints nothing (C12 is the one candidate with EXIF today). Look at each output for faces, names, plates, addresses and documents before committing. Each figure keeps a caption that says what it shows; none of these is a prototype screen any more, except where the caption says so. No video enters the repository; embedding videos is the subject of #179.

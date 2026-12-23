# Sound: ambience, cues, music and the control

Issue [#176](https://github.com/Tavaressan/sakura-grove/issues/176), M06.2 ([blueprint](../../blueprints/m06-finish.md), S3, D4 and D8). Built on 2026-12-23 from `main` at `4d9d943`. Evidence from the static build in headless Brave over CDP, with the scene loaded (`.scene-stage[data-ready="true"]`) and the tab visible.

## What the owner picked

The owner picked these on 2026-12-23, from the [samples](samples/SAMPLES.md).

- **The control:** A, a speaker icon in the header, left of the menu. It opens a panel with Sound on/off and three volumes: Ambience, Effects and Music.
- **The music:** no YouTube player. The scene plays a free piano piece in the same mood through the control. The panel carries a link to "Merry Christmas Mr. Lawrence" (Ryuichi Sakamoto) on YouTube. The link opens in a new tab with `rel="noopener"`. No audio of Sakamoto's piece is in the repository, and the site has no iframe.

## What was built

- **[SoundControl.tsx](../../../src/components/sound/SoundControl.tsx):** the button and its panel.
  - The panel closes on Escape, which gives the focus back to the button. It also closes on a press outside it, and the menu closes when the panel opens.
  - While the panel is open the header stays in sight, even scrolling down. Measured at 390×844 after 400 px: `data-header="hidden"`, opacity 1.
  - The icon takes the header's ink (#158).
  - Without script the control is hidden, as the motion button is, because it cannot play.
- **[settings.ts](../../../src/components/sound/settings.ts):** what persists.
  - **Every visit starts with the sound off.** The three volumes are kept in `localStorage` (`groveSound`). The on/off state is not kept, so the sound never starts by itself, even after a visit that left it on (decision below).
- **[engine.ts](../../../src/components/sound/engine.ts):** the sound itself, made with Web Audio.
  - **Loading:** a chunk that the control imports only when the visitor turns the sound on. The `AudioContext` and the music's element are created inside that click, which some browsers require.
  - **Ambience:** five layers.
    - Wind: low noise in slow gusts.
    - Leaves: a band of noise that rustles with the gusts.
    - Birds: phrases of two to five chirps.
    - Insects: two crickets, in trills of three or four pulses.
    - Water: a slow lapping, and drops now and then.
  - **The mix:** [mix.ts](../../../src/components/sound/mix.ts) gives each layer's level from the journey's progress, through `timeOfDay` and `dawnAt` (scene/timeOfDay.ts). These are the same functions the scene and the header use. Reduced motion snaps the progress as the camera does. The layers follow it in about a second, so every change is a crossfade.
    - Afternoon: wind, leaves and birds.
    - Golden hour: the birds thin out and quieten, and the insects come in.
    - Night: insects and water, no birds.
    - Dawn: the birds return.
  - **Cues:** a soft bell on the effects bus.
    - The constellations' reveal: once, when the stars pass half their light on the way forward.
    - A star's button focused from the keyboard. A pointer gets no focus cue, only the selection.
    - A star's panel opening or closing.
    - Columbina's panel opening or closing.
    - The same cue twice within 120 ms plays once. Nothing sounds on a pointer move, so hovering never makes a sound. The engine reads these from the page (attributes and events), so no other component changed.
  - **Hidden tab:** the context is suspended and the music pauses. Turning the sound off fades out in about 0.3 s, then stops everything.
- **[credits.ts](../../../src/components/sound/credits.ts):** every file in `public/sound/` with its source, author, licence, link and changes. A test keeps the folder and the list equal. [SoundCredit.tsx](../../../src/components/sound/SoundCredit.tsx) shows it at the horizon, beside the bird's credit.

### The music

**Erik Satie, *Gymnopédie No. 1*, played by Robin Alciatore for Musopen**, from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg).

- **The licence, checked on the file page on 2026-12-23.**
  - The Commons API returned: LicenseShortName "Public domain", `Copyrighted: False`, `AttributionRequired: false`.
  - The wikitext reads `{{PD-author|Robin Alciatore}}` and "Public domain music from musopen.com".
  - Musopen asks, as a courtesy, for credit. The site gives it.
  - The composition is in the public domain: Satie died in 1925 (Lei 9.610/98, art. 41, see [music.md](../../investigations/music.md)).
- **Why this recording:** it is the candidate the music study already found and checked. It is a solo piano piece, slow and quiet, in the same mood (opinion). It is public domain, so no credit conflict. Synthesising a piece in the browser would add only code, but it would be a new composition with no reference to judge it by.
- **The file:** 3,696,351 bytes of Ogg Vorbis, 183.6 s, sha1 `96b2343c…8233`.
  - Changes: the first 1.5 s of silence cut, downmixed to mono, AAC (Advanced Audio Coding) at 64 kb/s.
  - Result: [gymnopedie-1.m4a](../../../public/sound/gymnopedie-1.m4a), **1,489,321 bytes**, 182 s, looped.
  - AAC in MP4 plays in Chrome, Firefox and Safari. Ogg would not play in older Safari.

## Bytes

Measured with [bytes.py](method/bytes.py). It gzips (level 9) `index.html` and every JS and CSS file that `index.html` references, before (`main` at `4d9d943`) and after.

| | gzip bytes |
|---|---:|
| First visit, before | 207,450 |
| First visit, after | 209,627 |
| **Added to the first visit** | **+2,177** (the control's markup, CSS and script; no audio) |
| The engine's chunk, loaded on turning the sound on | 2,326 |
| The music, loaded on turning the sound on | 1,489,321 (AAC; gzip saves 2 %, 1,453,636) |

**The first visit's audio bytes are zero.** Before the visitor turns the sound on, the network list has no `/sound/` file and no engine chunk. After the turn, it has both. That was measured on the first visit and on a return visit with `{"on":true,…}` stored: the switch stays off, no `AudioContext` exists, and nothing from `/sound/` is requested ([results-control.json](method/results-control.json), `returning`). The page's own bytes do grow by 2,177 gzip bytes, for the button and its panel.

## Recordings

Each recording is what the page sent to its output. A tap on the `AudioContext`'s destination was recorded with `MediaRecorder` ([run.mjs](method/run.mjs)), then converted to MP3 so that it plays anywhere. Default volumes. Reduced motion is on, except in the crossfade, so the view holds.

| File | Where | Integrated loudness | Peak |
|---|---|---:|---:|
| [ambience-afternoon.mp3](sound/ambience-afternoon.mp3) | `#arrival`, ambience only | −30.6 LUFS | −12.4 dBFS |
| [ambience-golden-hour.mp3](sound/ambience-golden-hour.mp3) | `#katawaredoki` | −36.2 LUFS | −18.7 dBFS |
| [ambience-night.mp3](sound/ambience-night.mp3) | `#constellations` | −37.1 LUFS | −23.9 dBFS |
| [ambience-dawn.mp3](sound/ambience-dawn.mp3) | `#horizon` | −34.8 LUFS | −12.9 dBFS |
| [crossfade-golden-to-night.mp3](sound/crossfade-golden-to-night.mp3) | Scrolled from `#katawaredoki` to `#constellations` over 24 s | −34.6 LUFS | −19.7 dBFS |
| [cues.mp3](sound/cues.mp3) | Effects only: the reveal, a star selected and closed, a star focused by Tab, Columbina's panel opened and closed with Escape | −30.8 LUFS | −18.6 dBFS |
| [music-with-ambience.mp3](sound/music-with-ambience.mp3) | `#arrival`, all on | −29.4 LUFS | −12.3 dBFS |

[spectrograms.jpg](sound/spectrograms.jpg) shows each one (0 to 8 kHz).

- **Afternoon:** chirps at 2.5 to 5 kHz over the wind.
- **Golden hour:** a few chirps, and the crickets coming in.
- **Night:** the crickets' trills at 4.4 and 5 kHz, and the water.
- **Dawn:** the birds again.
- **Cues:** all six can be told apart, at the times of the steps.

Loudness is measured with ffmpeg's `ebur128`, the EBU R 128 loudness measure, in LUFS (loudness units relative to full scale). The ambience sits between −30.6 and −37.1 LUFS. The music alone, at its default volume, is −33.8 LUFS. Both are quiet as a background (opinion). The night is the quietest, on purpose. The music played through, with no silence over 1 s in either recording (`silencedetect` at −60 dB).

**A limit of the recording rig, not of the site.** Headless Brave paused any playing `<audio>` by itself after 1 to 8 s, about every other try. That happened even on a bare test page with no Web Audio. With `--disable-features=HardwareMediaKeyHandling,GlobalMediaControls,MediaSessionService` it played through, 6 times out of 6. This is an inference: the system's media session (another player on the machine) paused it. The same happens in any browser when the visitor's system pauses media. The server also has to answer Range requests, as GitHub Pages does (checked: `206` with `content-range` on the published `og-image.png`). [serve.py](method/serve.py) does.

## The control

Boards: [control-desktop.jpg](control-desktop.jpg) (1440×900), [control-phone.jpg](control-phone.jpg) (390×844 at 2×, touch), [control-small.jpg](control-small.jpg) (360×640 at 2×, touch). Each shows off on a first visit, the panel open with the sound on, and on at night with the panel closed. The desktop board adds the keyboard run.

- **360×640, the name at the opening:** the panel's rows for the volumes are 36 px tall (2.25 rem). The switch keeps 44 px. The panel ends at y = 293. The hero's name starts at y = 330, so 37 px stay clear. At 390×844 the panel ends at 293 and the name starts at 518. The header's own name is never under the panel.
- **The ink:** dark over the afternoon sky, light at night (`data-header-ink`), as the name and the menu.
- **Keyboard only (desktop, measured):**
  - Tab ×3 from the top reaches the button. Enter opens the panel.
  - Tab, then Space, turns the sound on (`aria-pressed="true"`).
  - Tab, then → → moves Ambience from 60 to 70.
  - Escape closes the panel and the focus is back on the button.
  - The focus rings are the site's (sakura, 2 px).
- **The button:** its accessible name is "Sound", with `aria-expanded` and `aria-controls`. The switch is a toggle button with `aria-pressed`. The sliders are labelled.
- **Reduced motion:** the sound works the same. Its time of day follows the snapped views, as the camera does. Nothing in the control animates.
- **Without WebGL:** browser started with `--disable-gpu --disable-3d-apis`, giving `data-scene="static"` and no `<canvas>`. **The control stays and works.**
  - The `AudioContext` ran, and the panel opened at 1440×900 and 360×640 ([static-desktop.jpg](static-desktop.jpg), [static-small.jpg](static-small.jpg)).
  - The afternoon ambience recorded at −30.4 LUFS.
  - Why it stays: sound does not need the scene. The ambience stays at the afternoon's, since there is no journey to follow. The music and Columbina's panel cues still work. The motion button hides there because there is no motion to pause. Sound has no such reason.
- **Without script:** hidden (`@media (scripting: none)`).

## Tests

New tests, in new files; no existing test changed:

- [settings.test.ts](../../../src/components/sound/settings.test.ts):
  - a first visit starts with the sound off;
  - a visit never starts on, even after one that left it on;
  - the volumes are kept;
  - broken or foreign values fall back to the defaults, volume by volume;
  - storage that throws does not throw.
- [mix.test.ts](../../../src/components/sound/mix.test.ts):
  - the four times of day add up to 1 everywhere;
  - each view gets its time of day;
  - birds, insects and water at the right times;
  - no jump between near progresses, which is the crossfade;
  - the reveal cue fires once, going forward only.
- [credits.test.ts](../../../src/components/sound/credits.test.ts): every file in `public/sound/` is credited with a public-domain or CC0 licence and a link.

`npm run validate` passes: lint (one warning, in `docs/review/m06-14`, from before this issue), typecheck, 201 tests, build.

## How to repeat

1. Build with `npm run build`, then serve `out/` with Range support: `python3 method/serve.py 3176 out`.
2. Start headless Brave with `--remote-debugging-port=9376 --disable-features=HardwareMediaKeyHandling,GlobalMediaControls,MediaSessionService`. For the case without WebGL, use `--disable-gpu --disable-3d-apis`.
3. Run `node method/run.mjs <out dir> method/jobs-final.json` for the recordings, `jobs-shots.json` for the control and `jobs-static.json` for the case without WebGL. The scripts write one `results.json` per run; the copies here are [results-recordings.json](method/results-recordings.json), [results-control.json](method/results-control.json) and [results-static.json](method/results-static.json).
4. `python3 method/board2.py <shots dir> <out dir>` makes the boards. `python3 method/bytes.py <out dir> createStereoPanner` gives the bytes.

## What was not verified

- A real phone, Safari and Firefox. The click that starts the music, then stops it, is there for iOS, which allows media to play only from a tap. It was not run on iOS.
- How the mix sounds on speakers. The levels were set from loudness and spectrograms, not by ear. The owner should listen to the recordings.
- Columbina's typing, the papers and the case studies make no sound. The issue named star focus and selection, the reveal, and panels.
- The wind of the scene (scene/wind.ts) does not drive the sound's gusts. Importing it would pull three.js into the sound's chunk, which matters without WebGL. The gusts are their own.

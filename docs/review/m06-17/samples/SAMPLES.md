# Sound: where the control and the music player sit (samples)

> The owner picked A, the header, and **no player** (2026-12-23): see [REVIEW.md](../REVIEW.md).

Issue [#176](https://github.com/Tavaressan/sakura-grove/issues/176), M06.2 ([blueprint](../../../blueprints/m06-finish.md), S3 and D4). Samples made on 2026-12-23 against `main` at `4d9d943`, before any sound is built. Nothing in `src/` changed. The owner's decision on the music (comment on #176, after [music.md](../../../investigations/music.md)): a visible youtube-nocookie player for video `1OZDaRhHHyM`, created only when the visitor asks for it, driven by the sound control through the IFrame API.

The control and the card are a mock, drawn over the real static build by [mock.js](method/mock.js) after the scene loaded (`.scene-stage[data-ready="true"]`), with reduced motion on and the view held. The black box with the red button stands in for the YouTube player at its real size. No request went to YouTube.

**Recommendation (opinion, from the boards; the overlaps are measured):** the control in the **header, left of the menu (A)**. For the player, the **top right card, under the control (2)** on every screen.

- On the desktop, every player place is clear (0 overlaps), and 2 sits under the control that drives it.
- On phones no place is clear, because the player must be at least 200×200 px. 2 covers star names and buttons on the right side at night. 1 and 3 cover the Columbina card and its "Ask Columbina" button, and the Constellations card. With 2, the cards and their buttons stay usable, and the × closes the player and stops the music.

**The simpler alternative:** on phones, no player. The same "Play the video" opens the video on YouTube in a new tab. The desktop keeps 2. Nothing covers the scene on a phone, at the cost of leaving the site to listen.

## The options

**Control** (speaker icon, 44×44 px, struck through while off). It opens a panel with: Sound on/off, Ambience volume, Effects volume, and the music: "Merry Christmas Mr. Lawrence, Ryuichi Sakamoto, YouTube" with **Play the video**, which is how the visitor asks for the player.

| | Where | What the boards show |
|---|---|---|
| **A. Header** | Left of the menu button; the panel drops under it, as the menu does | It hides and returns with the header (#148) and takes its ink (#158): dark at arrival on the desktop, light at night. The panel lies over the scene's top right, clear of the hero copy on the desktop. At 390×844 it stops above the hero's text; at 360×640 it covers the name "Vitor Tavares" of the hero while open. |
| **B. In the menu** | A "Sound" block at the end of the folded menu | No new icon in the header. The menu gets longer: at 360×640 the music row falls below the fold and the list scrolls. It is two taps away, and the menu closes when a link is chosen. |
| **C. Corner** | A round button fixed at the bottom right; the panel opens above it | Always in sight, even with the header hidden. On phones it sits on the Constellations card's corner and, open, over the hero copy and its buttons. |

**Player** (desktop 356×200 px; phones 200×200 px, as the minimum in YouTube's Required Minimum Functionality; a bar on top with the title and × to close).

| | Where | Desktop | Phones (390×844, 360×640) |
|---|---|---|---|
| **1** | Bottom right | Clear | Covers part of the Columbina card and its button, and of the Constellations card |
| **2** | Top right, under the header | Clear | Covers part of the bird at the companion, and the star names and buttons on the right at night (measured: `.sky-name`, `.tool-star`) |
| **3** | Bottom left; on phones, a full-width sheet at the bottom | Clear | Covers the lower half of the Columbina card and the whole Constellations card |

## Boards

Control: arrival and night with the control off, then the panel open for A, B and C.

- [control-desktop.jpg](control-desktop.jpg), 1440×900
- [control-phone.jpg](control-phone.jpg), 390×844 at 2×, touch
- [control-small.jpg](control-small.jpg), 360×640 at 2×, touch

Player: 1, 2 and 3 at the companion (Columbina's card) and at `#constellations` (stars, names and the card), with A in the header.

- [player-desktop.jpg](player-desktop.jpg)
- [player-phone.jpg](player-phone.jpg)
- [player-small.jpg](player-small.jpg)

## Measures

[boxes.json](method/boxes.json) has, per capture, the boxes of the header, star buttons and names, the cards, the hero copy and the mock. An overlap is counted when the mock's box meets one of them. On the desktop there are none. On phones: the hero copy under C's button and under every open panel at arrival; the Columbina card under 1 and 3; the star names and buttons under 2 at night. The Constellations card is not in the list of selectors, so its overlaps (1 and 3 on phones) come from the boards. The md5 sums of the 39 captures are in [md5.txt](method/md5.txt); 39 of 39 differ.

## How to repeat

`npm run build`, then serve `out/` on port 3176 (`python3 -m http.server 3176 -d out`) and start headless Brave with `--remote-debugging-port=9376`. Then run `node capture.mjs <out dir> jobs-mock.json mock.js` and `python3 board.py <out dir> <boards dir>`. Every file is in [samples/method/](method/).

## Not decided here

The sounds themselves, the no-WebGL case and the bytes come after the owner picks. Recordings of each ambience and captures of the built control will be added to this folder.

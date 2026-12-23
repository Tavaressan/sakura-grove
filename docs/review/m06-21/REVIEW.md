# Samples: V1, the ume over him, clearing the header and keeping the sky's names

Issue [#192](https://github.com/Tavaressan/sakura-grove/issues/192). Made on 2026-12-23 against `main` at `cd401d8`, after #175's samples ([m06-16](../m06-16/REVIEW.md)), where the owner chose V1. Samples only: nothing in `src/`, `assets/` or `public/` changed. The variants are shown by [hill192.patch](hill192.patch), which is #175's patch with one more address parameter:

- `?camj=<JSON>`: a whole camera set (the `HillCam` shape of the patch's `hill175.ts`) in the address, so that a new camera needs no new build. The sets used here are in [cams.json](cams.json).

Every sample has the right-hand tree moved 4 m right (`?tree=15.2,-11.6,4,0`), the owner's pick, built in #191.

## Recommendation

The numbers are measured. The judgement is my opinion from the boards and the checks.

1. **The header: prune the crown.** Turning it, moving it a little or moving the Katawaredoki camera does not clear "Vitor Tavares" while keeping the crown over him (below). Pruning does. It removes the limbs that pass behind the header and keeps the rest of V1 exactly as it was. The header keeps no patch behind it, as #158 left it.
   - **V1r** prunes behind the name and behind the sound button, at Katawaredoki and at `#horizon`. It passes every check of the header, the suns, the stars and the travels (the phones' night is point 3). It costs half the crown: 767 flowers of 1,468, and 56% of his body under the crown instead of 88%. At the dawn the ume leaves the desktop's frame, and only a few twigs stay on the phones.
   - **V1q** prunes behind the name only. It keeps more of the tree: 935 flowers, and 87% of his body under the crown. It fails one check: **at the dawn on the phones its limbs pass behind the sound button, at 1.19:1.** That button did not exist when #175 measured V1.
   - **My pick is V1r**, because it passes those checks. If the owner prefers V1q's fuller crown, the sound button at the dawn needs another answer, such as a small change of the phone's dawn camera (not sampled).
2. **The night: a new desktop camera keeps all 15 names.** It sits 2.8 m nearer the lake and 0.4 m lower, at today's pitch, and turns 0.8° to the left (camera set `night-a`).
   - The crown touches no star button or name.
   - **On the desktop the sky's names depend only on the camera's pitch.** In 22,008 desktop poses, every pose pitched −5°, −5.4° or −5.65° (today's) kept all 15 names; −5.2° lost one, and the pitches from −2° to −8° lost one to four.
3. **The phones: no camera found does everything.** The owner picks one of two.
   - **A** (`night-a`, used in the main boards): all of today's names stay, and two more show on 360×640. **He lies under the introduction's card,** so the night has no figure in it.
   - **B** (#175's phone camera, `night-b`): he lies above the card, small at the foot of the sky, as in #175. **It loses 2 of 10 names on the phone and 1 of 7 on the small screen,** as #175 did.
   - In the last round, 444 of 23,400 phone cameras keep the names and clear the crown and the trees. In all 54,600 phone cameras tried, none that does so has him above the card, except at the screen's right edge (x 381 to 389 of 390 px).
   - My opinion is B: the night is his view of the sky. That gives up "keep the names today in frame" on the phones, so it is the owner's call.
4. **The build will touch `horizonTravel.test.ts`.** Details are under "The test" below.
   - Each new night camera is over the test's `y > 3.4`: the desktop one at 3.5 m. #175's V1 sat at exactly 3.4 m.
   - The new dawn travel passes the test's other rules only with the right-hand tree where #191 put it, at x 19.2. The test still lists it at x 15.2 (#191 left the test alone).
   - **So the build must move that entry, which changes an existing assertion.** That needs the owner's yes.

**A simpler alternative to weigh first:** #175 found that #169's F with the tree move passes every check with today's cameras. F stands by the water, not over him. Everything in this issue is the cost of having the larger ume over him.

## The variants

His place is `LYING` (10.6, −6.6), head toward +Z. "Cover" is the share of his body's ground that has the crown over it (10 cm cells, 1 m up or more). "Over" is the share of the tree's points above his body. Both are as #175 measured them.

| | Ume (x, z, scale, yaw) | What changes from V1 | Flowers (light + stalked) | Cover / over | Night camera |
|---|---|---|---:|---|---|
| V1 (#175) | 9.2, −7.6, 1.6, 210 | — | 519 + 871 | 0.88 / 0.25 | `v1` (#175) |
| **V1q** | as V1 | 6 limbs and 46 shoots pruned: those behind the name at Katawaredoki or `#horizon` | 195 + 699 (935 placed) | 0.87 / 0.37 | `night-a` |
| V1p | as V1 | V1q's and also those behind the name at `#constellations`: 7 limbs, 60 shoots | 118 + 587 (750 placed) | 0.74 / 0.34 | `night-a` |
| **V1r** | as V1 | V1q's and those behind the sound button: 5 limbs, 61 shoots | 195 + 538 (767 placed) | 0.56 / 0.27 | `night-a`; `night-b` on the phones |
| V1t | **8.8, −6.8**, 1.6, **260** | turned 50°, moved 0.4 m left and 0.8 m toward the camera; not pruned | 551 + 844 | 0.58 / 0.14 | `night-a` |

Addresses: `?ume=<x,z,scale,yaw>&umeglb=<v1q|v1p|v1r|v1t>&tree=15.2,-11.6,4,0&camj=<cams.json's night-a or night-b, URL-encoded>`, then `#katawaredoki`, `#constellations` or `#horizon`. [jobs.json](jobs.json) has every address used.

### The header at Katawaredoki: which way and why

These checks were run first, on the geometry ([header.ts](header.ts)). Each counts V1's points in "Vitor Tavares"'s box, grown by 4 px, at Katawaredoki on the three screens. The box is 115.8×35.2 px at (48, 20.4) on the desktop and at (16, 20.4) on the phones, as measured in the page. The counts are in [search-summary.json](search-summary.json).

- **Moving the Katawaredoki camera: no.**
  - Desktop: of 768 poses (up to 1.5 m right, 0.4 m up and 1.2 m back; turned −2° to +12°; pitched −3° to +1.5°), 3 clear the name and both suns. All 3 leave him out of the frame.
  - Phones: of 768 poses, 4 clear the name and keep him whole, but he lies at the screen's left edge, 1 to 94 px in.
  - The reason: the crown fills the frame's top-left, where the name is, and he lies under it.
- **Turning the crown at its place: no.** At V1's place, none of the 24 yaws, every 15°, clears the 360×640 screen; between 42 and 828 points stay in the box.
- **Turning and moving: yes, but it costs the cover and fails other checks.** Of 9,360 placements (x 8.0 to 10.4, z −9.0 to −6.2, every 0.2 m; scale 1.45 and 1.6; every 15° of yaw), 116 clear the name and both suns. The best of them covers 42% of him. A finer look found V1t (58%). Its frames fail elsewhere (below).
- **Pruning: yes.** [build_ume192.py](build_ume192.py) is #175's builder with one change. A limb is not drawn, with everything that grows from it, when any part of it falls inside a header box (grown by 6 px) in the chosen views. The variant's cameras decide which views.
  - The rest of the tree is V1's, limb for limb. A pruned limb is still drawn into a mesh that is thrown away, so that the random draws after it stay the same.
  - Every wood vertex of the pruned tree is a vertex of V1's wood (checked: 2,809 of 2,809).
  - The flowers on the remaining twigs are placed again, from the same generator.

### The night camera search

[nightsearch.ts](nightsearch.ts) is #175's `camsearch.ts` with more checks. [nightpick.py](nightpick.py) keeps the cameras that pass them all and sorts them by how far they move from today's camera. The checks are:

- **The names shown,** and which of today's names are lost.
- **The ume's points** in the name's box.
- **The star buttons and names** touched by every other tree of the grove ([grove.ts](grove.ts)), not only the right-hand tree.
- **The camera's distance to the canopies** in `horizonTravel.test.ts`'s `NEAR_TREES`.
- **Where he lies on the screen.**

The rounds (counts in [search-summary.json](search-summary.json)):

1. **34,560 poses** with the right-hand tree only. None passed.
   - On the desktop, every pose lost a name.
   - The lost names follow the pitch alone. In the 15,960 desktop poses of round 2, the count of lost names was the same for every pose with the same pitch: 0 at −5°, 1 at −6°, 4 at −8°.
   - My inference is that the names follow the open sky's rectangle, which depends on the pitch and not on the camera's place or yaw. I did not trace this in `skyNames`.
2. **26,040 and 6,048 poses**, finer, at the pitches that keep the names. One desktop pose cleared everything, but it stood inside the small sakura's canopy at (15.5, −2.2), which the dawn test forbids. That sakura was also missing from the check. That is why every tree and the canopies were added.
3. **39,600 poses** with every tree and the canopies.
   - **Desktop:** the camera chosen is (12.6, 3.5, −4.0), yaw −14°, pitch −5.65°. The crown touches no star button or name.
     - By the geometry, 2 to 8 of the crown's vertices stay at the edge of the name's box at night. No pose tried had none.
     - In the frames the name's contrast stays at 17.43:1 or more (today 17.78:1), because at night the name is light on a dark sky. V1p shows that pruning for this costs 185 flowers and gains nothing measurable.
   - **Phones:** 444 poses keep every name and clear the crown and the trees. Each puts him under the card (`.constellations-intro`, its top at 692.8 and 488.8 px) or at the screen's edge. Camera A is (13.4, 6.0, 0.6), yaw −24°, pitch 13°, sky floor 12°.
     - The first pass did not check the card. The boards showed it, and `nightpick.py` now checks it.
     - Camera A was picked before that check, and before round 3 finished. Round 3 has A-like poses nearer today's yaw, such as (12.2, 6.5, 1.4), yaw −14°, pitch 11.5°. They all put him under the card too, so the choice between A and B is the same.
4. **The dawn travel:** the night cameras moved, so the travel to the dawn was searched again with #175's [viasearch.ts](../m06-16/viasearch.ts).
   - Of 2,131 `via` and `targetVia` pairs, 90 pass the test's rules on both screens, with the right-hand tree moved.
   - Chosen: `via` (14, 3.8, −12) and `targetVia` (2, 2.4, −10). It goes around his right, between him and the small sakura, and keeps 2 m from the ume (1.96 m on the phones).

## Boards

The columns are Katawaredoki, `#constellations` (stars and names on), the dawn travel at 1,050 svh (motion on, 5 s in) and `#horizon`. The rows are today, the tree move alone, V1 (#175), V1q, V1p, V1r and V1t. The page text is on, and reduced motion is on except in the travel column.

- [board-1440.jpg](board-1440.jpg): 1440×900 at 1×.
- [board-390.jpg](board-390.jpg): 390×844 at 2×, touch, with camera A.
- [board-360.jpg](board-360.jpg): 360×640 at 2×, touch, with camera A.
- [phones-night-390.jpg](phones-night-390.jpg) and [phones-night-360.jpg](phones-night-360.jpg): the night and the dawn travel on the phones. They show today, V1, then V1q and V1r with camera A and with camera B.

What they show (my opinion):

- **V1q and V1p, Katawaredoki:** the same large ume as V1. The crown keeps its arch over him, and the top-left corner is open sky behind the name.
- **V1r, Katawaredoki:** as V1q, with the same top-left.
- **V1r, `#horizon`:** the ume is out of the frame on the desktop. On the phones a few twigs stay at the right edge (0.3% and 0.9% of the frame changes).
- **The desktop night (camera A):** he lies large in the lower left, nearer than today. The crown is at the top-left, under the stars, and the 15 names sit over the lake.
- **The phone night, camera A:** the crown stands in the middle of the lower sky, and he is under the card.
- **The phone night, camera B:** he is small at the right, above the card, and the crown is in the lower sky.
- **V1t:** at `#horizon` on the desktop its limbs cross the sun. At night its crown reaches into the stars.

## The checks

These were measured as #175 measured them.

- **On the frames:** each frame is compared with the same camera's frame with no ume and the right-hand tree hidden. A pixel counts as changed when a channel differs by more than 16 of 255 ([../m06-16/coverage.py](../m06-16/coverage.py); [coverage.jsonl](coverage.jsonl)).
- **Contrast:** the WCAG ratio of each header and Horizon text against the darkest and brightest 5% behind it, with the text made transparent ([../m06-16/contrast.py](../m06-16/contrast.py); [contrast.jsonl](contrast.jsonl)).
- **On the geometry:** [measure192.ts](measure192.ts), which is #175's `measure.ts` plus the names, the header, the other trees and the dawn test's rules ([measure.json](measure.json)).

| | Today | Tree +4 | V1 | V1q | V1p | V1r | V1t |
|---|---|---|---|---|---|---|---|
| **"Vitor Tavares", Katawaredoki** (desktop / phone / small) | 7.74 / 5.60 / 9.25 | as today | **1.18 / 1.13 / 1.18** | as today | as today | as today | as today |
| "Vitor Tavares", `#constellations`, desktop | 17.78 | 17.78 | 16.32 | 17.46 | 17.77 | 17.54 | 17.43 |
| "Vitor Tavares", `#horizon` | 8.99 / 11.08 / 10.98 | as today | as today | as today | as today | as today | **phone 1.20** |
| **Sound button, `#horizon`** (phone / small) | 11.66 / 11.57 | as today | **1.19 / 1.19** | **1.19 / 1.19** | **1.19 / 1.19** | as today | as today |
| Sound button, Katawaredoki (desktop / phone / small) | **1.15** / 5.52 / 5.91 | **1.49** / 5.52 / 5.91 | **1.49** / … | **1.49** / … | **1.49** / … | **1.49** / … | **1.49** / 4.40 / **1.25** |
| **Names shown**, `#constellations` (desktop / phone / small) | 15 / 10 / 7 | 15 / 10 / 7 | **11 / 8 / 6** | 15 / 10 / 9 (A); 15 / **8 / 6** (B) | 15 / 10 / 9 | 15 / 10 / 9 (A); 15 / **8 / 6** (B) | 15 / 10 / 9 |
| Star buttons / names covered | 9 / 6 / 9 stars; 3 / 1 / 2 names | 0 | 0 | 0 | 0 | 0 | **5 / 0 / 1 stars; 3 / 1 / 1 names** |
| Sun at Katawaredoki | clear | clear | clear | clear | clear | clear | clear |
| Sun at `#horizon` | clear | clear | clear | clear | clear | clear | **desktop: 69% of the disc, centre covered**; phones 21 / 23% |
| He, at night on the phones | above the card | above | above | **under (A)**; above (B) | **under (A)** | **under (A)**; above (B) | **under (A)** |
| Camera to the ume, travel to Katawaredoki (desktop / phones) | — | — | 2.72 / 3.06 m | 3.29 / 3.63 m | 3.29 / 3.63 m | 3.29 / 3.63 m | 2.94 / 3.20 m |
| Camera to the ume, travel to the night | — | — | 2.63 / 3.06 m | 2.79 / 3.71 m | 2.81 / 3.71 m | 3.51 / 4.18 m | 2.46 / 3.56 m |
| **Camera to the ume, dawn travel** | — | — | 2.33 / 2.27 m | 1.99 / 1.96 m (B: 1.83 m) | 2.00 / 1.93 m | 2.35 / 2.33 m (B: 2.40 m) | 1.60 / **1.05 m** |
| **Fails** | stars, names, Sound (desktop) | Sound (desktop) | header, names | **Sound at the dawn (phones)**; him (A) or names (B) on the phones | as V1q | **him (A) or names (B) on the phones** | header at the dawn, sun at the dawn, stars, names, Sound, dawn travel |

**The sound button at Katawaredoki on the desktop is not the ume's.** It is 1.15:1 today and 1.49:1 with the tree move alone. It sits over the trees on the right of the frame, and every variant keeps the tree move's number. This was found here and is not in this issue's scope.

**The sound button is an icon, not text.** Its ratio is taken against the button's colour, which the icon's stroke uses (`stroke: currentcolor` in `globals.css`), over its 44 px box. WCAG 2.2 SC 1.4.11 (non-text contrast) asks 3:1 for it; SC 1.4.3 asks 4.5:1 for the name.

**The frames and the geometry agree,** with these differences:

- The name's box at night on the desktop: the geometry finds a few vertices of V1q and V1r there, and the frames change 57 px of it without lowering the contrast.
- V1t's dawn sun: the geometry puts its nearest vertex 71 px from the sun, but the limbs' faces cover the disc.

### The test (`horizonTravel.test.ts`)

These are the dawn travel's rules, from the night to `#horizon`, 201 steps. Each cell is lowest height / nearest to him / margin to the canopies / largest turn in a step.

| Camera set | Wide | Narrow | With the test's right-hand tree at 15.2 (today's test) |
|---|---|---|---|
| `v1` (#175) | **3.40** / 2.56 m / 1.07 m / 2.04° | 3.45 / 2.68 / 0.15 / 1.56° | **fails**: margin −1.48 / −1.20 m |
| `night-a` | 3.50 / 2.41 / 1.41 / 1.87° | 3.45 / 2.61 / **0.01** / 1.51° | **fails**: −1.46 / −1.30 m |
| `night-b` (phones) | as `night-a` | 3.45 / 2.28 / 0.51 / 1.50° | **fails**: narrow −1.30 m |

- **`y > 3.4`:** #175's night camera sat at exactly 3.4 m, so it failed this rule. `night-a`'s desktop camera is at 3.5 m. The narrow travel's lowest point, 3.45 m, is the dawn view itself, as today.
- **The right-hand tree's entry:** a travel around his right passes through the 4.5 m circle around x 15.2, where the tree stood before #191. Around his left it goes through the ume. So a build of any of these needs that entry moved to 19.2. That changes an existing assertion, so it is for the owner to approve.
- **Camera A's margin of 0.01 m** is to the small sakura's canopy. It passes, but with nothing to spare.

## Cost

| | Triangles | GLB (meshopt) | gzip -9 | Draw calls (browser, Katawaredoki, desktop) |
|---|---:|---:|---:|---:|
| V1 | 145,741 | 183,684 B | 130,148 B | 37 (+4) |
| V1q | 103,038 | 137,156 B | 95,087 B | 37 (+4) |
| V1p | 83,648 | 114,572 B | 78,344 B | 37 (+4) |
| V1r | 82,291 | 113,096 B | 77,824 B | 37 (+4) |
| V1t | 144,313 | 181,828 B | 129,283 B | 37 (+4) |

- **The browser's triangle counts match the files.** At Katawaredoki on the desktop, the tree move alone draws 876,915 triangles, and each variant adds exactly its own count (for V1r, 959,206).
- **Pruning makes the tree cheaper.** V1r costs 44% fewer triangles and 40% fewer gzip bytes than V1.
- **GPU time was not measured.** One-second readings were taken but are too noisy to cite.

## Method and limits

- **The builds.**
  - Two static builds: `cd401d8` (`/today/`), and the same with [hill192.patch](hill192.patch) (`/proto/`).
  - The patch without parameters gives today's frames, byte for byte: md5 at Katawaredoki on the desktop and the phone.
  - The trees: `HILL_CAM='<cams.json entry>' PRUNE=6 [PRUNE_VIEWS=katawaredoki,horizon] [PRUNE_SOUND=1] blender --background --factory-startup --python-exit-code 1 --python docs/review/m06-21/build_ume192.py -- <raw.glb> <x> <z> <scale> <yaw> <ground>`, then `node docs/investigations/dawn-spike/optimize_ume.mjs`. The arguments and reports are in [builds.jsonl](builds.jsonl). V1 rebuilt from #175's arguments came out the same: 343,380 B raw and 183,684 B optimized.
- **The captures.**
  - Headless Brave with Vulkan ANGLE, driven by raw CDP with #175's [capture.mjs](../m06-16/capture.mjs), unchanged. [jobs.json](jobs.json) lists all 255 captures.
  - Before each capture the scene had loaded (`.scene-stage[data-ready="true"]`) and the tab was visible.
  - Frames that should differ do: V1q, V1p and V1r differ at the phone's Katawaredoki (md5).
  - Each image cited was looked at.
- **The page boxes** were measured in the page: the name, the sound button, and the card at `#constellations`.
- **To reproduce:** apply the patch, build, serve `out/` at `/proto/`, and drop the GLBs into `models/environment/` as `ume-<name>.glb`. Then run the geometry scripts from the repository root, for example `CAMS=docs/review/m06-21/cams.json node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-21/measure192.ts <variants.json>`. [variants.json](variants.json) names the raw GLBs. The boards are the spike's [board.py](../../investigations/dawn-spike/board.py).
- **Not done:**
  - a real phone, and other GPUs and browsers; GPU time;
  - shadows and wind on the ume (the patch has neither), and #169's mesh check;
  - a change of the phone's dawn camera to clear the sound button with V1q's crown;
  - a phone night search that changes the sky's rectangle or the names' region (code in `starPlaces.ts` and `skyNames.ts`);
  - V1t's own night search (with `night-a` it fails; it was already out on the dawn sun);
  - recordings of the travels.

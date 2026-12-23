# The ume V1 over him: the phones' night camera first

Issue [#196](https://github.com/Tavaressan/sakura-grove/issues/196). Made on 2026-12-23 against `main` at `69e8ab0`, where the right-hand tree already stands at x 19.2 (#191). This first part is samples only: nothing in `src/`, `assets/` or `public/` changed. The build waits for the owner's pick below.

The tree is V1 as #175 built it, unpruned (the owner's pick), built again with [build_ume192.py](../m06-21/build_ume192.py) without `PRUNE` and with the camera set `night-a` (stalked flowers chosen for that path). 1,468 flowers, 144,209 triangles.

## What the owner asked

On the desktop, #192's `night-a`: he lies large in the lower left, the crown at the top left, all 15 names. The owner wants the same kind of close view on the phones, with him visible above the introduction's card (`.constellations-intro`, its top measured at 692.8 px on 390×844 and 488.8 px on 360×640).

## Result

**No phone camera tried shows him close and keeps the crown off the stars.** On an upright screen the crown that stands over him fills the sky above him. On the desktop's wide frame it fits in the top-left corner. The numbers are measured, and the reason is my inference from the boards.

- In 177,840 phone poses (x 10 to 15, y 3.5 to 6.5, z −6 to 8; yaw −50° to 20°; pitch −6° to 18°; sky floor 6°, 12° and 18°), 5,360 keep him above the card and the crown off every star button and name. In all of them he is at most 61 px long on the 390 px screen (today 53 px). None is close.
- A first pass, stopped part way, laid the stars out for every pose (y 3.5 m, z −6 to 3). It found 332 poses where he is 130 px long or more and above the card. All of them put the crown under 13 to 31 star buttons and 2 to 10 names.
- A change of `starPlaces.ts` that keeps the stars to the open sky right of the crown (the sky's left edge moved, [hill196.patch](hill196.patch)) helps only part of the way. In 370,575 more poses, 5 clear the crown, all at a middle distance (him about 78 px long), and they lose many names.

The counts are in [search-summary.json](search-summary.json). [phonescan.ts](phonescan.ts) is the search.

## The options

Boards ([phones-night-390.jpg](phones-night-390.jpg), [phones-night-360.jpg](phones-night-360.jpg)) show today and the four options at `#constellations`, with the page's text. The desktop is `night-a` in all of them.

| | Camera (phone) | Him on the phone (px long) | Names, phone (of today's 10) | Names, small (of today's 7) | Crown on star buttons / names (frames, phone; small) | "Vitor Tavares" at night (phone / small) | Dawn travel (test's rules, narrow) |
|---|---|---:|---|---|---|---|---|
| Today | (12.6, 3.9, −1.2), no ume | 53 | 10 | 7 | — | 18.11 / 18.11 | passes |
| **C1, close** | (12, 3.5, −4), yaw −15°, pitch −4°, floor 6° | 143 | 8: loses Data and messaging, Embedded and hardware | 6: loses Cloud and delivery, Agent tooling; Content shows | **16 / 4; 13 / 2** | **3.59 / 3.38** | passes (ume 1.66 m) |
| **C2, close, turned** | (13, 3.5, −4), yaw −30°, pitch −2°, floor 6° | 147 | 9: loses Embedded and hardware | 7: loses Cloud and delivery, Agent tooling; Content, Data and messaging show | **19 / 4; 17 / 4** | 4.88 / 4.71 | passes (ume 2.26 m) |
| M, middle, sky right of the crown | (12.75, 3.5, −2.25), yaw −5°, pitch −5°, floor 4°, sky's left edge −7° | 78 | 7: loses Data and messaging, Embedded and hardware, Testing | **3**: keeps AI, Cloud and delivery, Agent tooling | 0; 0 | 18.11 / **4.10** | passes |
| D, crown clear | (15, 5.5, 2), yaw −5°, pitch 2°, floor 12° | 47 | 10 | 6: loses Cloud and delivery, Agent tooling; Content shows | 0; 0 | 18.11 / 18.11 | **fails**: 1.11 m inside the small sakura's canopy |

The camera sets are in [cams.json](cams.json) and the captures in [jobs.json](jobs.json).

What the boards show (my opinion):

- **C1 and C2** are the desktop's kind of view: he lies large over the card, the crown arches over him from the top left. The stars and names on the left half lie over the flowers. The crown also reaches behind "Vitor Tavares": light ink over pale flowers. C1 is under WCAG 2.2's 4.5:1 for that text (SC 1.4.3); C2 is just over it.
- **M**: the crown is a strip at the left edge and he is small at the left. The small screen keeps only 3 names.
- **D**: he is smaller than today, at the screen's left edge, and only a corner of the crown shows. Its dawn travel would need a new `via`.

## Recommendation

My pick is **C2**, if the owner accepts the stars and names over the flowers on the left half. It is the only option that gives the phones the close view asked for. It keeps 9 of 10 names on the phone and 7 names on the small screen, and its header passes, just. The cost is the crown under 19 star buttons (17 on the small screen). The stars stay tappable, but on the left they are drawn over the flowers instead of the open sky.

If the stars must stay off the crown, no phone camera is close. Then the choice is #192's B (him small above the card) or D (as today, crown clear, needs a new dawn `via`).

## Method and limits

- **The builds.** A static build of `69e8ab0` with #192's [hill192.patch](../m06-21/hill192.patch) and [hill196.patch](hill196.patch) on it (`sky.leftNarrow`, the sky's left edge on upright screens, for M), served at `/proto/`. With no parameters the page is today's.
- **The captures.** Headless Brave with Vulkan ANGLE by raw CDP, with #175's [capture.mjs](../m06-16/capture.mjs) unchanged. Each capture waited for `.scene-stage[data-ready="true"]` with the tab visible. No two captures share an md5. Each image cited was looked at.
- **The crown on the stars** comes from the frames: [coverage.py](../m06-16/coverage.py) against the same camera without the ume, in each star button and name box ([coverage.jsonl](coverage.jsonl)). **The header** comes from [contrast.py](../m06-16/contrast.py) ([contrast.jsonl](contrast.jsonl)). **The travel** comes from [travelcheck.ts](travelcheck.ts), the test's rules with the right-hand tree at 19.2 ([travel.jsonl](travel.jsonl)).
- **The search's geometry** uses every 9th point of the ume and his body's two ends. It does not check the grove's other trees or whether something hides him. The frames do show those.
- **Not done:** a real phone; the desktop (unchanged, `night-a`); the dawn travel's frames; a phone camera that also changes the names' region (`skyNames.ts`).

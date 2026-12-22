# M05.3: tree touch-up

Issue [#106](https://github.com/Tavaressan/sakura-grove/issues/106), delivery step 2 of the [M05 blueprint](../../blueprints/m05-horizon.md) (D9 to D11). 2026-12-21.

**Status: decided by the owner and done, 2026-12-21.** The owner approved the crown and chose **place A**, without the large flowers close to the camera in `#wishes`. The branch, the papers and Columbina are there now, and the opening stills show the new crown.

## Result

**Captures:** [`#wishes` and `#companion` at 1440×900](final/desktop.jpg); [the same at 390×844 and 360×640](final/phones.jpg).

| | 1440×900 | 390×844 | 360×640 |
|---|---|---|---|
| Papers in view, with the link over them taking the pointer | 5 of 5 | 5 of 5 | 5 of 5 |
| Pointing at or tapping the third paper shows its name | Yes | Yes | Yes |
| Smallest touch target | 96×345 px | 44×152 px | 44×140 px |
| Space between the lowest paper and the "The wishes" card | 32 px | 32 px | 32 px |
| Scroll position of `#wishes` / `#companion`, the same as before | 2700 / 3600 px | 2532 / 3376 px | 1920 / 2560 px |
| Horizontal scroll | No | No | No |

Rays from the camera to the papers and to Columbina meet no flower, twig or branch (0% hidden). On the small phone the menu's shade still covers the top of Columbina, as it did before.

### Flowers before the papers

`build_grove.py` (`before_the_papers`) drops a flower of the tree when any of its vertices is inside the `#wishes` view, on a desktop or a phone, and nearer to the camera than the papers. **19 flowers** of the crown went, and none of the low limb. The Tanabata branch's own flowers stay. The 50 flowers of the tree still in the desktop view, some of them large at the left edge, are all beyond the plane of the papers; none is over a paper or a cord.

The rule that clears flowers from the wood now counts the Tanabata branch too. A separate count on the published files, against the tree and the branch: **0 flowers cut**, of 5,267 in the crown and 79 on the low limb. That is 98.9% of the 5,408 the tree had. In the opening, grove and profile views the crown looks as full as the one the owner approved.

### The camera

Watched in 40 still frames from the profile to Katawaredoki, on [a desktop](final/camera.jpg) and [a phone](final/camera-phone.jpg) (16 of them in each sheet).

- **Profile to `#wishes`: no flower crosses the screen.** Straight to place A it would: at two points petals covered most of the view. So the camera now goes over the low blossoms (`via` in `waypoints.ts`). It is 10.4 m long instead of 6.3 m, turns up to 44°, and is within 10 cm of a flower or a branch for 1% of the way instead of 29%. It still goes through the crown, under a limb that fills the top of the view for a moment.
- **`#wishes` to `#companion`:** clear.
- **`#companion` to Katawaredoki: one flower comes close**, at the right edge, and takes about a third of the width for a moment just after the camera leaves Columbina. On the phone, two or three do the same at the bottom. Before this change petals crossed the whole view there. The `via` moved to (5, 5, 4).

### Size

| Published file | Before, raw | After, raw | Before, gzip -9 | After, gzip -9 |
|---|---:|---:|---:|---:|
| `grove-environment.glb` | 991,364 B | 989,164 B | 718,828 B | **716,624 B** |
| `tanabata.glb` | 137,028 B | 130,648 B | 98,587 B | **93,530 B** |

### Opening stills

Redone by the method of the [scene-still review](../m03/scene-still/REVIEW.md#the-stills), and compared with the live scene the same way: [desktop](final/still-desktop.jpg), [phone](final/still-phone.jpg), live on the left.

| Still | Before | After | Compared at | Offset | Mean difference, of 255 |
|---|---:|---:|---|---:|---:|
| `hero-wide.avif` | 136,551 B | 135,408 B | 1440×900 | 0 px | 5.1 |
| `hero-portrait.avif` | 58,284 B | 57,541 B | 390×844 (pixel ratio 2) | 0 px | 3.1 |
| `hero-narrow.avif` | 43,667 B | 43,198 B | 1024×768 | 0 px | 9.8 |

These are the differences M04 had (5.2, 3.1 and 10.0).

The two sections below are what the owner decided on. Their numbers are from before the pick.

## Flowers out of the wood

`build_grove.py` moves each flower that a branch cuts through by the shortest way out, up to 6 cm (a flower's radius), and drops those with no way out. No flower is turned or scaled. It prints the counts:

| | Flowers | Cut before | Cut after | Dropped |
|---|---:|---:|---:|---:|
| Crown (`Sakura_Hero_Blossoms`) | 5,327 | 4,633 | **0** | 41 |
| Low limb (`Sakura_LowBranch_Blossoms`) | 81 | 31 | **0** | 2 |

- "Cut" means any triangle of the flower crosses any triangle of the wood. Most of the 4,633 had only a thin twig through the heart; the count does not tell those from the ones a limb split in two.
- The same count, made again by a separate script on the published file (`public/models/`, after compression), gives 4,633 and 31 before, 0 and 0 after.
- 99.2% of the flowers stay (5,365 of 5,408). The other nodes of the file did not change, and two builds give the same file.
- The build takes about a minute and a half; it took 6 seconds.

| `grove-environment.glb` (published) | Before | After |
|---|---:|---:|
| Raw | 991,364 B | 989,808 B |
| gzip -9 | 718,828 B | 717,233 B |

**Before and after**, before on the left: [opening](crown/arrival.jpg), [opening on a phone](crown/arrival-phone.jpg), [grove](crown/grove.jpg), [profile](crown/profile.jpg), and nearer than the journey goes: [the crown](crown/close-up.jpg), [the limb by his finger](crown/close-up-finger.jpg).

The crown looks a little fuller and pinker, because the hearts of the flowers are no longer behind the twigs.

## Where the papers and Columbina go: the three places

**Chosen on 2026-12-21: A.**

**[The board](candidates/board.jpg)**: `#wishes` and `#companion` on a desktop and a phone, one row per place. Each place also has its own sheet, with the small phone, the opening view and the tree from outside: [today](candidates/today.jpg), [A](candidates/A.jpg), [B](candidates/B.jpg), [C](candidates/C.jpg).

Today's branch is grafted on the trunk and reaches past the crown. In A, B and C it grows from a limb of the tree, no thicker than that limb.

- **A, the limb toward the lake.** Close to today's place, 0.9 m nearer the trunk and 15 cm higher. The lake stays behind the papers, and blossoms of the tree now frame them.
- **B, the limb beside the path.** On the other side of the tree, with the most open water behind. The branch enters from the right.
- **C, the limb toward the field.** No lake: the field and the hills behind.

| | Today | A | B | C |
|---|---|---|---|---|
| Papers and Columbina hidden by the scene, three screens | 0% | 0% | 0% | 0% |
| Papers whose link is over them and takes the pointer, three screens | 5 of 5 | 5 of 5 | 5 of 5 | 5 of 5 |
| Touch target at 390×844, smallest | 44×152 px | 44×152 px | 44×152 px | 44×152 px |
| Touch target at 360×640, smallest | 44×140 px | 44×140 px | 44×140 px | 44×141 px |
| Paper against what is behind it, lowest contrast | 1.17 | 1.18 | 1.15 | 1.19 |
| Brightness of the papers (0 to 1) | 0.75 | 0.75 | 0.75 | 0.59, in shade |
| Seen from the opening view | No | No | **Yes**: the tip, Columbina and some papers, small, over the lake | A little, at the right edge |
| Camera from the profile: length, turn | 7.2 m, 25° | 6.3 m, 35° | 9.0 m, 123° | 4.0 m, 125° |
| Share of that way within 10 cm of a flower or branch | 17% | 29% | 0% | 0% |
| Camera on to Katawaredoki: length, turn | 11.6 m, 49° | 12.4 m, 57° | 19.3 m, 54° | 9.8 m, 140° |
| Share of that way within 10 cm of a flower or branch | 13% | 1% | 0% | 0% |
| Tree flowers the branch would cut (the build can clear them too) | 1 | 1 | 6 | 0 |
| `tanabata.glb`, gzip -9 | 98,587 B | 93,527 B | 97,555 B | 98,111 B |

| | For | Against |
|---|---|---|
| **A** | Keeps the lake and the mood approved in M03; the opening does not change; the smallest change to the camera | The camera brushes more blossoms on the way in than today. A way around them exists, but turns the camera 127° |
| **B** | The cleanest water behind the papers; clear of branches all the way | The opening gives the papers away; the way to Katawaredoki is 66% longer over the same scroll, with a faster turn |
| **C** | The shortest and clearest camera | Loses the lake; papers and bird in shade; a small sakura crowds the right of `#companion`; the camera swings the most |

**Recommendation: A.** It puts the branch on the tree itself and changes the least of what was already approved. This is a judgment about the look; the measurements do not rule out B or C.

The scroll positions are the same in all of them (2700 and 3600 px at 1440×900), and the unit tests pass with each. [candidates.json](candidates/candidates.json) has the positions and cameras. The script that made the three branches started from the old one, so it only works at commit `4d31222`.

## Method

Each candidate was built as its own copy of the site, outside the repository, and opened in headless Brave with the GPU, with reduced motion, at 1440×900, 390×844 and 360×640. "Hidden" is measured with rays from the camera to each paper and to points on the bird, against the tree and the branch. The camera ways in the table of places are computed for the desktop. The final captures are of the production build of this branch, with motion on for the camera frames; each was taken only after the four models had loaded. The crown and tree close-ups come from the test page of the [tree D investigation](../../investigations/sapling-tree-d.md).

## Not checked

- No real phone, and no other browser.
- The camera was watched in still frames, not as a video at reading speed.

## Note, 2026-12-22: the flowers before the papers are back (#115)

After the phone pass the owner preferred place A as first shown, with the large flowers between the camera and the papers at `#wishes`. The section "Flowers before the papers" above no longer holds: `before_the_papers` and the `WISHES_*` view constants are gone from `build_grove.py`, and the 19 crown flowers it dropped are in the model again. Everything else in this review stands: the flowers pushed out of the wood, the 43 with no way out still dropped, and the papers and Columbina on the limb toward the lake. The `via` of `wishes` in `waypoints.ts` stays; it shapes the travel, not the view.

Captures of the production build, in [`flowers-back/`](flowers-back/): `desktop-wishes.jpg` (1440×900), `phone-wishes.jpg` (390×844), `small-wishes.jpg` (360×640), to set beside [candidate A](candidates/A.jpg). The five paper links are the topmost element at their center at all three sizes. Frame sheets of the way in and out (`sheet-*.jpg`, 24 frames each): on the way in, one frame is mostly blossoms of the crown (the camera passes through them before the papers); on the way out, past Columbina, one large flower fills a third or more of the view for a moment, as it did before #106. Reported, not changed. `grove-environment.glb`: 989,164 B raw and 716,624 B gzip -9 before; 989,808 B and 717,233 B after.

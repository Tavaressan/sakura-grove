# M05.3: tree touch-up

Issue [#106](https://github.com/Tavaressan/sakura-grove/issues/106), delivery step 2 of the [M05 blueprint](../../blueprints/m05-horizon.md) (D9 to D11). 2026-12-21.

**Status: waiting for the owner.** The flowers are fixed and in the model. The papers and Columbina have not moved: the owner approves the crown and picks a place below. The final captures of `#wishes` and `#companion`, and the opening stills, come after the pick. Until then the stills show the crown as it was before this change.

## Flowers out of the wood

`build_grove.py` moves each flower that a branch cuts through by the shortest way out, up to 6 cm (a flower's radius), and drops those with no way out. No flower is turned or scaled. It prints the counts:

| | Flowers | Cut before | Cut after | Dropped |
|---|---:|---:|---:|---:|
| Crown (`Sakura_Hero_Blossoms`) | 5,327 | 4,633 | **0** | 41 |
| Low limb (`Sakura_LowBranch_Blossoms`) | 81 | 31 | **0** | 2 |

- "Cut" means any triangle of the flower crosses any triangle of the wood. Most of the 4,633 had only a thin twig through the heart; the count does not tell those from the ones a limb split in two.
- The same count, made again by a separate script on the published file (`public/models/`, after compression), gives 4,633 and 31 before, 0 and 0 after.
- 99.2% of the flowers stay (5,365 of 5,408). The other nodes of the file did not change, and two builds give the same file.
- The build takes about 2 minutes; it took 6 seconds.

| `grove-environment.glb` (published) | Before | After |
|---|---:|---:|
| Raw | 991,364 B | 989,808 B |
| gzip -9 | 718,828 B | 717,233 B |

**Before and after**, before on the left: [opening](crown/arrival.jpg), [opening on a phone](crown/arrival-phone.jpg), [grove](crown/grove.jpg), [profile](crown/profile.jpg), and nearer than the journey goes: [the crown](crown/close-up.jpg), [the limb by his finger](crown/close-up-finger.jpg).

The crown looks a little fuller and pinker, because the hearts of the flowers are no longer behind the twigs.

## Where the papers and Columbina go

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

The scroll positions are the same in all of them (2700 and 3600 px at 1440×900), and the unit tests pass with each. [candidates.json](candidates/candidates.json) has the positions and cameras, and [build_candidate.py](candidates/build_candidate.py) makes each branch again.

## Method

Each place was built as its own copy of the site, outside the repository, and opened in headless Brave with the GPU, with reduced motion, at 1440×900, 390×844 and 360×640. "Hidden" is measured with rays from the camera to each paper and to points on the bird, against the tree and the branch. The camera ways are computed for the desktop. The crown and tree close-ups come from the test page of the [tree D investigation](../../investigations/sapling-tree-d.md).

## Not checked

- No real phone, and no other browser.
- The camera ways were computed, not watched in motion.
- On the small phone the menu's shade covers the top of Columbina, today and in every candidate.

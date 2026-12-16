# M04.9 review: Constellation shapes and a tighter hover

Issue #95, blueprint milestone 6 (S2), from the owner's review of #81 and #82 on 2026-12-15. Run on 2026-12-15 on branch `feat/95-m04-9-constellation-shapes`, with the static export served locally and captured in Chromium (`/usr/bin/chromium`, Vulkan ANGLE), reduced motion. One run each, no phone.

## Result

- **Each domain has its own shape:** fixed, irregular, and the same on every screen. Its lines join neighbouring stars only. The 11 constellations are spread over the open sky of `#constellations`, no longer in two rows of zigzags.
- **The desktop hover hugs the star:** with a precise pointer, each star's button is 24 px, the WCAG 2.2 AA minimum (SC 2.5.8), centered on the star. A pointer 16 px from a star's center (4 px outside its circle) does not light it.
- **Phones keep their targets:** touch still gets the largest target that fits: 32 px at 390×844 and 28 px at 360×640, the sizes accepted in #81.
- **Unchanged:** the 33 tool texts, roles and domains, `scene/selectedTool.ts`, the panel dialog, the camera and the open sky (`skyRect`). The lake reflection (#82) reads the stars' new positions from `Stars.tsx`, so it follows them with no change of its own.

## The shapes

`constellations/skyLayout.ts` draws each shape as a small picture: one character per cell, the letters are the domain's tools in order (`a` the first), and `links` names the joined pairs. Cells are one step apart (the target plus 4 px), so the shapes still pack where the sky is short.

| Domain | Picture | Lines | The figure |
|---|---|---|---|
| Languages (6) | `a...` / `.bcd` / `..fe` | ab bc cd de ef fc | A dipper: TypeScript, Kotlin and Java the handle, Rust, Python and C++ with Java the bowl |
| Front end (3) | `ab.` / `..c` | ab bc | A bent line: Next.js, React, then Tailwind CSS down |
| Back end (1) | `a` | none | One star: Spring Boot |
| Data and messaging (4) | `b.c` / `.ad` | ab ac ad | A hub: PostgreSQL in the middle, pgvector, Flyway and RabbitMQ around it |
| AI (2) | `a.` / `.b` | ab | A pair falling to the right |
| Cross-platform apps (2) | `.b` / `a.` | ab | A pair rising to the right |
| Embedded and hardware (5) | `.bc.` / `a.ed` | ab bc cd de | A hook |
| Cloud and delivery (4) | `a..d` / `.bc.` | ab bc cd | A cup |
| Content (1) | `a` | none | One star: Sanity |
| Testing (2) | `a` / `b` | ab | An upright pair |
| Agent tooling (3) | `a.` / `cb` | ab bc ca | A triangle |

Back end and Content keep one star each: their domains have one tool.

## Over the sky

Three arrangements set where each shape sits, in cells. They were found once by an offline search (a backtracking packer, then a relaxation pass on the wide one), and are stored as data, so the sky never changes between visits. The search kept arrangements where no two stars come within a cell, no line crosses another constellation's, and the domains run roughly in list order, so Tab moves across the sky without jumping too far.

| Arrangement | Grid | Used at | The constellations |
|---|---|---|---|
| Wide | 14×5 cells, shapes off whole cells | 1440×900 | Apart: at least one empty cell between them, and not on shared rows |
| Upright | 7×6 cells | 390×844 | Packed, 9 empty cells |
| Short | 9×4 cells | 360×640 | Packed, 3 empty cells: the lines tell them apart |

For each viewport the layout takes the largest target size, then the loosest arrangement that fits it. It scales the grid to the open sky, never more than 1.5 times wider than tall or the reverse. Each star then strays from its cell by up to a quarter of a cell, as far as the room allows while keeping a step from its neighbours. Last, the layout checks every pair of targets and drops an arrangement that would bring two closer than a step.

## Pointer and touch

`Stars.tsx` reads `(hover: hover) and (pointer: fine)` with `matchMedia` and follows its changes. When it matches, `targetSizes(true)` gives the one size `POINTER_TARGET` (24 px). Otherwise it gives the touch sizes, 44 to 24 px. The no-overlap rule uses that size, so the 24 px desktop target leaves more room for the shapes. The CSS is unchanged: `.tool-star` is still as wide and tall as `--star-target`, which `Stars.tsx` sets from the layout. I chose the media query over the quality profile because the profile also sends a low-memory or narrow desktop with a mouse to `mobile`.

## Measurements

Chromium, the static export, reduced motion. "Reachable" counts the buttons that are the topmost element at their own center (`elementFromPoint`).

| Viewport | Input | Target | Tool stars | Overlapping targets | Over the menu | Reachable | Line length | Closest centers |
|---|---|---|---|---|---|---|---|---|
| 1440×900 | mouse | 24 px | 33 | 0 | 0 | 33 | 30–62 px | 29.7 px |
| 390×844 | touch | 32 px | 33 | 0 | 0 | 33 | 37–61 px | 36.4 px |
| 360×640 | touch | 28 px | 33 | 0 | 0 | 33 | 32–47 px | 32.1 px |

The line lengths and center distances come from `starPlaces` at the measured menu bottom (64, 175 and 175 px). "Closest centers" is the larger of the x and y gaps.

- **Hover (1440×900):** the mouse 16 px right of React's center leaves `#star-react` not hovered and the sky unchanged. On the center it is hovered, and React and the Front end lines brighten. The 44 px target of #81 reached 22 px from the center, so the same point would have been inside the button (from the geometry, not captured).
- **Tap (390×844):** tapping React opens its panel (`aria-expanded="true"`).

## Tests

- `constellations/skyLayout.test.ts`, run on the open sky of each of the three viewports (1440×900 with a mouse, the phones with touch). At each: every tool fits, with a target of exactly 24, 32 or 28 px; no two targets overlap and all stay inside the sky. The stars span at least 80% of the sky's width and height. Each constellation keeps its shape (a cell left of or above another stays left of or above it), and no line crosses another constellation's line. Across the domains: every domain has a shape with one star per tool, its lines join all its stars, no two shapes of two or more stars are the same, and none of three or more is a straight row or column. Also: the lines are the shapes' links, a precise pointer gets 24 px and touch the larger sizes, a domain without a shape and a sky too small give no layout, and the layout is stable.
- `scene/starPlaces.test.ts`: at the three viewports, now with their input, each target has the expected size, lies over its star, under the menu, above the sky floor and clear of the others.

`npm run validate` passes.

## Captures

| | Desktop 1440×900 | Phone 390×844 | Small phone 360×640 |
|---|---|---|---|
| The sky | [sky-desktop](sky-desktop.jpg) | [sky-phone](sky-phone.jpg) | [sky-small-phone](sky-small-phone.jpg) |
| Pointing | [hover-desktop](hover-desktop.jpg) (React), [hover-desktop-detail](hover-desktop-detail.jpg) (the sky, enlarged) | [tap-phone](tap-phone.jpg) (React, tapped) | |
| Before (#81) | [m04-6 sky-desktop](../m04-6/sky-desktop.jpg) | [m04-6 sky-phone](../m04-6/sky-phone.jpg) | [m04-6 sky-small-phone](../m04-6/sky-small-phone.jpg) |

With the pointer beside the star the frame is the same as [sky-desktop](sky-desktop.jpg) (the same file size), so it is not kept.

## Deviations and open points

- **Phones still look like a grid:** at 32 and 28 px targets the 33 stars fill most of the sky (closest centers 36.4 and 32.1 px, against steps of 36 and 32 px). There is almost no room for a star to stray, so the stars sit close to their cells and the shapes show through the lines alone. At 360×640 the arrangement is a full 9×4 grid but for three cells. Only the desktop, with its 24 px targets, has room for a loose sky.
- **New content needs a shape:** a domain that gains or loses a tool, or a new visible domain, needs a shape and a place in all three arrangements. Until then the layout returns null and `#constellations` shows the plain list. The `skyLayout` tests fail first, in `npm run validate`.
- **Near the trees at 1440×900:** the top-right constellations sit near the leaves of the near tree, inside the open sky of #81 (`skyRect`, unchanged).
- **Other viewports:** the three arrangements were tuned to the three sizes above. A sky that none of them fits at any size shows the list, as before.

# M06-3 review: names in the night sky, and stars that are not a grid (#137)

## What changed
- **Names.** At `#constellations` each constellation's domain is written in the sky touching its group (Cormorant Garamond italic: 16 px, 14 px on a phone), and, from 640 px of width up, the main tools to the right or left of their stars (Inter 12 px). They are page text laid over the scene (HTML at the projected star positions, as the paper names of #133), not WebGL: sharp at any pixel ratio, the site's fonts, no GPU cost. They are `aria-hidden`: the headings and star buttons already name them.
- **Which tools.** The content's own rule, `role: "main"`: a tool two or more projects back (D13, enforced by `validateTools`): 10 of 33 (TypeScript, Kotlin, Java, Next.js, React, Spring Boot, PostgreSQL, Kotlin Multiplatform, Docker, GitHub Actions). The others stay unnamed and are in the list.
- **Domain names touch their group, on one side.** Over a group or under it, the same for every domain of a screen (the side that names more; under, on the three sizes), centered on the group or slid along its edge where something is in the way. No place on that side: the name is left out, never moved elsewhere. Names stay clear of every star and of each other, inside the open sky, under the menu and above the card.
- **Phones write only the domains** (width under 640 px): the tool names beside a dense sky made it ambiguous and crowded; the tools are in the list and the buttons. The desktop keeps tool names.
- **Shown only with the scene.** `display: none` by default; `Stars.tsx` turns on the ones that fit when the stars shine; they fade with the stars and leave with them. Without script or WebGL, nothing changes. They do not animate, so the pause control and reduced motion change nothing (checked: all shown, opacity 1, with reduced motion and with "paused").
- **Stars drawn off the grid, also on phones.** The touch target stays where the layout puts it (the tests pin it), but the star is now drawn off the middle of its target, as far as the target keeps it inside (`sx`, `sy` in `skyLayout.ts`; `starPlaces` gives the scene `drawn` apart from `position`, where the button lies). The offsets come from a deterministic search (hash of the slug, no `Math.random`) that keeps every line at least 14° off the screen's axes, no two lines of a star at a right angle, no crossing of another constellation's lines, and stars 14 px apart. Before it, the targets themselves wander off their grid cells (same kind of search, keeping their cell order). Each star also has its own size (±22%) and brightness (down to 86%), from its slug.

## Which names show
| Screen | Target | Domains | Main tools |
|---|---|---|---|
| 1440×900 (mouse) | 24 px | 7 of 11 (Languages, Front end, Back end, AI, Content, Testing, Agent tooling) | 6 of 10 (TypeScript, Kotlin, Next.js, React, Spring Boot, Docker) |
| 390×844 | 36 px | 10 of 11 (not Content) | none (phone) |
| 360×640 | 32 px | 7 of 11 (Languages, Front end, Back end, AI, Cloud and delivery, Testing, Agent tooling) | none (phone) |

`skyNames.test.ts` pins these lists, and that each domain name touches its group on one side; `skyLook.test.ts` pins the angles of the drawn stars.

## Measures (headless Brave over CDP, static builds, tab visible, scene ready)
- **Before** is a build of origin/main (3d80725) made apart from the branch: no names, the old shapes.
- **Overlaps and cover**, from the DOM rectangles of the names shown: none between names, none with the header, the menu or the card, all inside the screen, at the three sizes.
- **Contrast on pixels.** A capture with the names transparent (halo kept) gives the sky under each name; each glyph pixel of the capture with names is compared with the sky under it (WCAG luminance, text `#f6ede2`, halo now four layers). Lowest over all names: 13.8:1 (1440×900), 8.8:1 (390×844), 13.8:1 (360×640): at least 5:1 everywhere.
- **Lines near an axis** (drawn stars): none within 14° on the three sizes (before, the grid had many); no right angle between two lines of a star.
- **GPU time** at the night view (`EXT_disjoint_timer_query_webgl2`, 3 rounds, Vulkan ANGLE, another worker using the machine): 1440×900 3.32 ms before, 2.80 after; 390×844 1.33, 1.20; 360×640 1.17, 0.95. Same draw calls (74/64/64) and triangles: the differences are noise.

## Captures
`sky-before-after-1440x900.png`, `-390x844.png`, `-360x640.png`: before on the left, after on the right.

## Not done / not verified
- The desktop names fewer domains than it has room for: a name under a group that has another group's star right below it is left out, by the rule. A looser sky layout (more room between groups) would name them all.
- On a phone the star and its target no longer coincide: the star is up to 11 px (at 36 px targets) off the middle of the button. The ring that shows on hover or focus is centered on the target.
- Contrast is of one frame at rest; a name over a star glow in motion was not measured.
- Not tested on a real phone.

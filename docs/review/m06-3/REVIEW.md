# M06-3 review: names in the night sky (#137)

## What changed
- **Names.** At `#constellations` each constellation's domain is written in the sky near its group (Cormorant Garamond italic, 16 px), and the main tools beside their stars (Inter 12 px). The names are page text laid over the scene (HTML placed over the projected star positions, as the paper names of #133), not drawn in WebGL: they stay sharp at any pixel ratio, use the two fonts already loaded and cost no GPU (draw calls and triangles are the same before and after).
- **Which tools.** The rule is the content's own: `role: "main"`, a tool that two or more projects back (D13; `validateTools` enforces it). That picks 10 of the 33: TypeScript, Kotlin, Java, Next.js, React, Spring Boot, PostgreSQL, Kotlin Multiplatform, Docker, GitHub Actions. The others stay unnamed and are in the list.
- **Placement** (`constellations/skyNames.ts`, pure): domains first, then main tools; each name takes the free box nearest what it names (within 44 px of its group, 14 px of its star) that is inside the open sky, clear of every star and of the names already placed, under the menu and above the card at the bottom. A name with no place is left out, so on a small screen fewer show. `constellations/skyNames.test.ts` pins which show at each size.
- **Shown only with the scene.** The elements are in the list's markup, `display: none` by default; `Stars.tsx` turns on the ones that fit when the stars shine, and they fade with the stars (`--sky-out`) and leave with them on the way to the horizon. Without script or WebGL nothing changes. They are `aria-hidden`: the headings and the star buttons already name them. They do not animate, so the pause control and reduced motion change nothing (checked: 17 of 17 shown, opacity 1, with reduced motion and with the choice "paused").
- **Stars no longer a matrix** (scope added on 2026-12-22). `skyLayout.ts` kept the shapes and arrangements, but each star now wanders off its cell: `scatter` tries, for each star, a stable pseudo-random sequence of places (hash of the slug, no `Math.random`) and keeps the first that leaves the targets apart, keeps the constellation's cell order, crosses no other constellation's line and keeps its lines off the axes and off right angles; later sweeps let a star move again once its neighbours have. `Stars.tsx` also gives each star its own size (±22%) and brightness (down to 86%), from its slug.

## Which names show
| Screen | Target | Domains | Main tools |
|---|---|---|---|
| 1440×900 (mouse) | 24 px | 11 of 11 | 8 of 10 (not Kotlin Multiplatform, GitHub Actions) |
| 390×844 | 36 px | 10 of 11 (not Content) | 7 of 10 (not TypeScript, Spring Boot, Kotlin Multiplatform) |
| 360×640 | 32 px | 9 of 11 (not Front end, Cross-platform apps) | 7 of 10 (same) |

## Measures (headless Brave over CDP, static build, tab visible, scene ready)
- **Overlaps and cover**, from the DOM rectangles of the names that show: none between names; none with the header, the menu or the card, and all inside the screen, at the three sizes.
- **Contrast on pixels.** A capture with the names transparent (their halo kept) gives the sky under each name; the glyph pixels of the capture with the names give their place; each glyph pixel is compared with the sky under it (WCAG relative luminance, text `#f6ede2`). Lowest over all names: 1440×900 **13.8:1**, 390×844 **5.5:1**, 360×640 **4.54:1** (AI, over a bright patch of leaves). The 1st-percentile figures are 13.8, 11.9 and 5.4. All at least 4.5:1, the small phone only just.
- **GPU time** at the night view (`EXT_disjoint_timer_query_webgl2`, 3 rounds of 3 s each, median per round, Vulkan ANGLE): 1440×900 3.32 ms before, 3.20 after; 390×844 1.33 before, 1.38 after; 360×640 1.17 before, 1.09 after. Same draw calls (74 / 64 / 64) and triangles; the differences are noise (another worker was using the machine; the first pair of runs, taken earlier, gave 2.72 / 1.07 / 0.87 ms after).
- **Layout.** Lines within 10° of an axis (of 24): desktop 0, phone 3, small phone 5; right angles between two lines of a star: 0 on the desktop. Targets never overlap and stay at the sizes the existing tests pin.

## Captures
`sky-before-*` and `sky-after-*` at `1440x900`, `390x844`, `360x640`.

## Not done
- On the phones the sky is packed with targets (33 squares of 32 to 36 px in a short, narrow sky), so a star can only move where its neighbours leave room: 3 lines of 24 on the 390 px phone and 5 on the 360 px one still run within 10° of an axis. More would need smaller targets (24 px is the WCAG 2.2 minimum); `skyLayout.test.ts` and `starPlaces.test.ts` pin `layout.size` at the sizes they test (28 and 32 px with the old menu height), so that was not changed.
- The existing tests use the menu bottom of before #122 (175 px) on the phones; the names tests use the folded menu (76 px), which is what the browser has.
- The contrast figure is on the capture of one frame, and the sky behind the names is the sky of the night view at rest; a name over a moving star glow was not measured.

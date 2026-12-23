# M06-15 review: a star's ring on its star (#174)

## Cause
The hypothesis of the issue holds. Since #137 (#145) the layout gives each star two places (`constellations/skyLayout.ts`): the centre of its touch target (`x`, `y`) and, inside the target, the place where the star is drawn (`sx`, `sy`), up to `size / 2 - 7` px off on each axis, so the constellations are not a grid. The button lay over the target, and its ring was the button's own border, so the ring was centred on the target, not on the star. The projection was not the cause: the button and the star go through the same scene camera every frame. The m06-3 review had already noted it ("the ring that shows on hover or focus is centered on the target").

## Fix
- The button, which is the touch target, stays where it was. The ring is now the button's `::before`, the same size, moved by `--ring-x`/`--ring-y`. Every frame, `Stars.tsx` sets these to the projected drawn star minus the projected target, in whole px (`placeOnScreen` in `scene/starPlaces.ts`). The hover ring, the focus outline (`:focus-visible`) and the ring of an open panel all go around the star.
- The name inside the button is hidden with `font-size: 0`, not with `overflow: hidden` and `text-indent`, so that the button does not clip the ring. It is still the button's accessible name.
- The drawn stars, the names in the sky and the panels do not change. The blueprint's boundary holds: "the drawn stars do not move to fit the buttons".

## Measures (headless Brave over CDP, static builds, tab visible, scene ready, at rest at `#constellations`)
- **Ring centre**: the centre of the button's rectangle, plus the ring offset after the fix. After the fix it was checked against the computed `translate` of the `::before`, which gives the same place.
- **Star centre**: the world position of the star's sprite, projected with the camera of the last on-screen render. The capture script gets the scene and the camera through three.js's `__THREE_DEVTOOLS__` hook, which only that script installs; the delivered code exposes nothing. Cross-check: on stars bright enough to find in the pixels (peak above 80), the brightness centroid agrees with the projection within 0.2 px on the phones and 1.05 px on the desktop. Some stars cannot be checked in the pixels because the tree on the right covers them (see "Not done").
- **Screens**: 390×844 and 360×640 at DPR 2 with touch emulated; 1440×900 with a mouse. Headless Brave has no pointer, so the script answers "yes" to Stars.tsx's own `(hover: hover) and (pointer: fine)` query, and only to that one. The desktop is also measured by touch, which gives 40 px targets.

| Screen | Target | Worst before | Stars over 2 px before | Worst after |
|---|---|---|---|---|
| 390×844 | 36 px | 14.1 px (git-worktree) | 7 of 33 | 0.75 px |
| 360×640 | 32 px | 9.1 px (freertos) | 11 of 33 | 0.66 px |
| 1440×900, mouse | 24 px | 5.5 px (freertos) | 7 of 33 | 0.62 px |
| 1440×900, touch | 40 px | 15.7 px (java) | 7 of 33 | 0.55 px |

After the fix, what is left is rounding to whole px (at most 0.5 px on each axis), under the 2 px of the criterion on every star of every screen.

- **Unchanged**: the button rectangles (position and size) are identical before and after on the phones (difference 0 px). The targets keep their sizes (36, 32 and 24 px, 40 by touch on the desktop). The names in the sky shown and their places are identical on the four screens (10, 7, 13 and 15 names). The projected star positions are identical (0 px).
- **Interaction** (phones, on the star that was worst before): a touch on the drawn star opens its panel. Tab reaches the same star with `:focus-visible`, and the focus outline goes around the star.

## Test
`src/components/experience/scene/starRing.test.ts` (new). On the four screens, each button lies on its target within 0.5 px, and each ring is centred on the projected drawn star within 2 px. It also checks that the stars really are drawn off their targets, so that the rule is not empty. The CSS check makes sure the ring is the `::before` moved by `--ring-x`/`--ring-y`, that the button clips nothing, and that hover, focus and the open panel colour the ring. No existing test changed.

## Captures
- `rings-before-after-<screen>.png`: every ring drawn in red (forced by the capture script), before on the left and after on the right, with the names hidden in the measured frame but shown here.
- `tap-and-focus-390x844.png`, `tap-and-focus-360x640.png`: the worst star of each phone, tapped (the ring of the open panel) and focused by Tab, before and after, at 3×.
- `measure/offsets.tsv`: every star on every screen, with the ring and star centres. `measure/*.mjs` are the capture scripts (Brave on CDP port 9374, the build served on 3174).

## Not done / not verified
- **The ring and the touch target no longer coincide.** The ring goes around the star, and the target stays where it was, up to `size / 2 - 7` px away on each axis (11 px on the 36 px targets of 390×844, 13 px on 40 px targets). A touch on the star always lands on its button, because the layout keeps the star inside its target (at most `size / 2 - 7` px off its centre on each axis, inside the round button too); checked by touch on the worst star of each phone. A touch on the rim of the ring, on the side away from the target, may miss. I did not move the targets onto the stars: in a packed sky they would overlap.
- **With every ring forced on**, as in the captures, the rings of close stars overlap (for example in Languages on the phone). In use only one ring shows at a time, plus the open panel's.
- **The tree on the right covers some stars** at 390×844 (rabbitmq, mqtt) and on the desktop (around Content and Agent tooling). That is outside #174; it is part of S2's study of the right-hand tree.
- Not tested on a real phone, Safari or Firefox. Safari's support for `translate` with `var()` on a `::before` is assumed, not checked.
- The camera in motion was not measured. The offset is projected every frame, so it should hold as well while moving.

## Every star, worst first (distance in CSS px from the ring's centre to the drawn star's)

### 390x844 (target 36 px)

| # | Star | Before, px | After, px |
|---|---|---|---|
| 1 | git-worktree | 14.1 | 0.6 |
| 2 | github-actions | 11.5 | 0.3 |
| 3 | cpp | 10.5 | 0.3 |
| 4 | react | 10.1 | 0.4 |
| 5 | java | 9.9 | 0.7 |
| 6 | python | 8.4 | 0.4 |
| 7 | deno | 3.6 | 0.5 |
| 8 | mqtt | 0.8 | 0.8 |
| 9 | aws-iot-core | 0.8 | 0.8 |
| 10 | junit | 0.7 | 0.7 |
| 11 | vertex-ai | 0.7 | 0.7 |
| 12 | tailwind-css | 0.7 | 0.7 |
| 13 | rust | 0.7 | 0.7 |
| 14 | kotlin | 0.6 | 0.6 |
| 15 | esp32 | 0.6 | 0.6 |
| 16 | vercel | 0.6 | 0.6 |
| 17 | esp-idf | 0.5 | 0.5 |
| 18 | nextjs | 0.5 | 0.5 |
| 19 | pgvector | 0.5 | 0.5 |
| 20 | kotlin-multiplatform | 0.5 | 0.5 |
| 21 | typescript | 0.5 | 0.5 |
| 22 | rabbitmq | 0.4 | 0.4 |
| 23 | flyway | 0.4 | 0.4 |
| 24 | kicad | 0.4 | 0.4 |
| 25 | sanity | 0.2 | 0.2 |
| 26 | postgresql | 0.2 | 0.2 |
| 27 | spring-boot | 0.2 | 0.2 |
| 28 | jacoco | 0.2 | 0.2 |
| 29 | ktor | 0.1 | 0.1 |
| 30 | ollama | 0.1 | 0.1 |
| 31 | freertos | 0.1 | 0.1 |
| 32 | github-cli | 0.1 | 0.1 |
| 33 | docker | 0.1 | 0.1 |

### 360x640 (target 32 px)

| # | Star | Before, px | After, px |
|---|---|---|---|
| 1 | freertos | 9.1 | 0.1 |
| 2 | react | 8.7 | 0.5 |
| 3 | rabbitmq | 8.1 | 0.2 |
| 4 | github-actions | 8.0 | 0.1 |
| 5 | git-worktree | 7.9 | 0.2 |
| 6 | kotlin | 7.8 | 0.7 |
| 7 | cpp | 7.1 | 0.3 |
| 8 | kicad | 6.1 | 0.5 |
| 9 | rust | 5.4 | 0.3 |
| 10 | flyway | 5.1 | 0.1 |
| 11 | jacoco | 4.6 | 0.4 |
| 12 | java | 1.9 | 0.1 |
| 13 | postgresql | 0.5 | 0.5 |
| 14 | sanity | 0.5 | 0.5 |
| 15 | ktor | 0.5 | 0.5 |
| 16 | ollama | 0.5 | 0.5 |
| 17 | kotlin-multiplatform | 0.4 | 0.4 |
| 18 | aws-iot-core | 0.4 | 0.4 |
| 19 | python | 0.4 | 0.4 |
| 20 | mqtt | 0.4 | 0.4 |
| 21 | vertex-ai | 0.4 | 0.4 |
| 22 | esp-idf | 0.4 | 0.4 |
| 23 | esp32 | 0.4 | 0.4 |
| 24 | vercel | 0.4 | 0.4 |
| 25 | pgvector | 0.4 | 0.4 |
| 26 | nextjs | 0.4 | 0.4 |
| 27 | docker | 0.4 | 0.4 |
| 28 | spring-boot | 0.3 | 0.3 |
| 29 | junit | 0.3 | 0.3 |
| 30 | deno | 0.3 | 0.3 |
| 31 | tailwind-css | 0.2 | 0.2 |
| 32 | typescript | 0.1 | 0.1 |
| 33 | github-cli | 0.1 | 0.1 |

### 1440x900 (target 24 px)

| # | Star | Before, px | After, px |
|---|---|---|---|
| 1 | freertos | 5.5 | 0.3 |
| 2 | github-actions | 5.3 | 0.3 |
| 3 | git-worktree | 5.1 | 0.1 |
| 4 | cpp | 4.5 | 0.1 |
| 5 | flyway | 3.4 | 0.5 |
| 6 | rust | 2.8 | 0.0 |
| 7 | react | 2.3 | 0.4 |
| 8 | jacoco | 1.9 | 0.1 |
| 9 | vercel | 0.6 | 0.6 |
| 10 | rabbitmq | 0.6 | 0.6 |
| 11 | java | 0.6 | 0.6 |
| 12 | ktor | 0.5 | 0.5 |
| 13 | sanity | 0.5 | 0.5 |
| 14 | kotlin-multiplatform | 0.5 | 0.5 |
| 15 | kicad | 0.5 | 0.5 |
| 16 | mqtt | 0.5 | 0.5 |
| 17 | nextjs | 0.5 | 0.5 |
| 18 | spring-boot | 0.4 | 0.4 |
| 19 | aws-iot-core | 0.4 | 0.4 |
| 20 | kotlin | 0.3 | 0.3 |
| 21 | esp32 | 0.3 | 0.3 |
| 22 | typescript | 0.3 | 0.3 |
| 23 | github-cli | 0.3 | 0.3 |
| 24 | postgresql | 0.3 | 0.3 |
| 25 | deno | 0.3 | 0.3 |
| 26 | python | 0.2 | 0.2 |
| 27 | docker | 0.2 | 0.2 |
| 28 | vertex-ai | 0.2 | 0.2 |
| 29 | ollama | 0.2 | 0.2 |
| 30 | junit | 0.2 | 0.2 |
| 31 | pgvector | 0.1 | 0.1 |
| 32 | tailwind-css | 0.1 | 0.1 |
| 33 | esp-idf | 0.0 | 0.0 |

### 1440x900-touch (target 40 px)

| # | Star | Before, px | After, px |
|---|---|---|---|
| 1 | java | 15.7 | 0.1 |
| 2 | react | 12.6 | 0.2 |
| 3 | kicad | 12.1 | 0.1 |
| 4 | rabbitmq | 9.3 | 0.3 |
| 5 | cpp | 8.7 | 0.5 |
| 6 | freertos | 6.7 | 0.3 |
| 7 | git-worktree | 6.1 | 0.2 |
| 8 | github-actions | 0.6 | 0.6 |
| 9 | jacoco | 0.5 | 0.5 |
| 10 | kotlin | 0.5 | 0.5 |
| 11 | github-cli | 0.5 | 0.5 |
| 12 | rust | 0.4 | 0.4 |
| 13 | tailwind-css | 0.4 | 0.4 |
| 14 | deno | 0.4 | 0.4 |
| 15 | pgvector | 0.4 | 0.4 |
| 16 | python | 0.4 | 0.4 |
| 17 | esp-idf | 0.4 | 0.4 |
| 18 | typescript | 0.4 | 0.4 |
| 19 | postgresql | 0.4 | 0.4 |
| 20 | nextjs | 0.4 | 0.4 |
| 21 | spring-boot | 0.3 | 0.3 |
| 22 | esp32 | 0.3 | 0.3 |
| 23 | kotlin-multiplatform | 0.3 | 0.3 |
| 24 | flyway | 0.2 | 0.2 |
| 25 | ollama | 0.2 | 0.2 |
| 26 | mqtt | 0.2 | 0.2 |
| 27 | ktor | 0.2 | 0.2 |
| 28 | aws-iot-core | 0.2 | 0.2 |
| 29 | junit | 0.1 | 0.1 |
| 30 | vertex-ai | 0.1 | 0.1 |
| 31 | vercel | 0.1 | 0.1 |
| 32 | docker | 0.1 | 0.1 |
| 33 | sanity | 0.0 | 0.0 |

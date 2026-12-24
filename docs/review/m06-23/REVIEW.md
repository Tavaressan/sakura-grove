# M06-23 review: the sky's names, the star buttons and the Constellations card stay put and fade (#197)

## Cause (confirmed in captures)
The hypothesis of the issue holds. While the stars are lit, `.constellations-screen` is `position: sticky`, but it only sticks from the constellations' view (980 svh of scroll) to the stars leaving (1050 svh, `--stay` in `globals.css`). The stars rise over the 30 svh before the view (`STARRISE`, `scene/timeOfDay.ts`), so the names, the star buttons and the card show while the screen is still scrolling up from below. `Stars.tsx` writes `--x`/`--y` in px of the viewport, from the camera, but the names and buttons were `absolute` in that screen, so they sat below their stars by the screen's offset and slid up with the page. The card (`.constellations-intro`) and the panels slid with it too.

Measured before the fix (offset = the element's on-screen centre minus the place `Stars.tsx` computed; for the card, its bottom minus 2rem above the bottom of the viewport):

| Scroll (svh) | Stars out | 1440×900 names / buttons / card | 390×844 names / buttons / card |
|---|---|---|---|
| 958 | 0.08 | 198 / 198 / 198 px | 185 / 185 / 185 px |
| 965 | 0.50 | 135 / 135 / 135 px | 126 / 126 / 126 px |
| 972 | 0.92 | 72 / 72 / 72 px | 67 / 67 / 67 px |
| 977 | 1 | 27 / 27 / 27 px | 25 / 25 / 25 px |
| 980 to 1049 | | 0 | 0 (0.19 px at 980) |
| 1051 to 1065 | | 9 to 135 px, hidden | 8 to 127 px, hidden |

The names and buttons showed (`data-in-view="true"`) from 958 svh on, so the visible slide was on the way in. On the way out they were already hidden by `data-in-view="false"` (by 1030 svh) before the screen moved, but that hide, and the `data-left` one, were a jump from 0.89 to 0 in one frame, with no transition.

The star buttons had the same offset (the same container and the same coordinates), so they got the same fix.

## Fix (`src/app/globals.css`, the `html[data-stars="lit"]` block only)
- `.sky-name[data-shown="true"]`, `.tool-star`, `.constellations-intro` and `.tool-panel` are now `position: fixed` instead of `absolute`. Their `top`/`left`/`bottom` were already viewport coordinates (`--x`/`--y` from the camera, `bottom: 2rem` and `left: 50%` for the card and the panels), so nothing else needed to change. No ancestor has a `transform`, `filter`, `contain` or `will-change`, so the viewport is their containing block. The screen's `overflow: clip` does not clip them, but nothing of theirs was clipped before at rest either.
- `.sky-name` gets `transition: opacity 280ms ease`, the panels' duration, and 160 ms with `prefers-reduced-motion`, as the panels have. That covers the stars' own fade (`--sky-out`) and the `data-in-view` and `data-left` hides. The card and the panels already faded by opacity.
- I did not make `Stars.tsx` subtract the screen's offset: that would read layout (`getBoundingClientRect`) every frame and would still leave the card sliding. The CSS change needs no script.

## Measured after (same positions, same scripts)
- Names, star buttons and card: **0 px** offset at all 14 positions on both screens (940 to 1065 svh), against up to 198 px before. The screen itself still moves exactly as before (`screenTop` is identical), only these elements no longer move with it.
- Name against star: the place `Stars.tsx` computes for each button, plus its ring offset, lies within 0.66 px of the star's sprite projected with the scene camera at every position where the stars show, before and after (unchanged; the place does not depend on the scroll).
- Fade, sampled every frame (`measure/after-check.json`): leaving the stars (`data-in-view` turns false) a name goes 0.86, 0.55, 0.26, 0.11, 0.03, 0 over about 280 ms on 1440×900, and 1, 0.71, 0.36, 0.16, 0.05, 0 on 390×844. Coming back it goes 0.04, 0.38, 0.71, 0.88, 0.97, 1. With reduced motion, past `data-left`: 1, 0.69, 0.18, 0.02, 0 in about 160 ms. Before, all of these were jumps between 0 and 0.89 or 1 in one frame.

## Unchanged (checked)
- Keyboard: from the top of the page, Tab to the first star focuses it with `:focus-visible` and scrolls to the constellations' view (980 svh; 700 svh with reduced motion), before and after. Enter opens its panel and moves the focus into it, before and after.
- At rest at the view, the card and the open panel are where they were: card `[537, 749, 352, 119]` on 1440×900 and `[19, 693, 352, 119]` on 390×844, before and after; the panel's top differs by 1 px on 390×844 (473 before, 472 after, from rounding), and is identical on 1440×900.
- The static and no-script fallbacks: the changed rules are only inside `html[data-stars="lit"]:has(.scene-stage[data-ready="true"])`, which neither fallback matches. This is from reading the CSS; I did not capture the fallbacks.
- `npm run validate` passes (215 tests). No test changed and none was added: the change is CSS, with no pure logic to test.

## Captures
- `scroll-before-after-1440x900.gif`, `scroll-before-after-390x844.gif`: the scroll from 935 to 1075 svh and back to 1000, before on the left and after on the right (one frame in three, a few frames apart, so faster than real time and the fades are shorter than they are).
- `before-after-<screen>-965.jpg` (on the way in, the names before 135 px and 126 px below their stars, and the card cut off at the bottom) and `-980.jpg` (at the view, the same before and after).
- `measure/`: the capture scripts (headless Brave over CDP port 9397, the static build served on 3197) and their output, `before.json` / `after.json` (offsets at each position) and `*-check.json` (fades, focus, panel).

## Not done / not verified
- Not tested on a real phone, Safari or Firefox. With a phone's collapsing address bar the fixed elements follow the layout viewport while the canvas is `100svh` tall from the top; their tops match, so the names should stay on the stars, but I did not see it.
- The GIFs step the scroll; the camera's smoothing while scrolling by hand was not measured. The names are placed every frame from the same camera, so they should follow as before.
- `globals.css` was already not Prettier-clean on main (one line, `--font-body`); I left it as it was.

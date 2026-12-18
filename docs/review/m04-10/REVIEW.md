# M04.10 review: The menu no longer covers the focus at 400% zoom

Issue #98, from the open point of the [M04 review](../m04/REVIEW.md#open-points). Run on 2026-12-18 on branch `fix/98-zoom-menu`, with the static export served locally and captured in Brave headless (`/opt/brave-bin/brave`, Chromium 159, Vulkan ANGLE), normal motion, driven with Playwright. A zoom of 200% or 400% on 1440×900 is emulated as a 720×450 or 360×225 CSS px window, as in M04. One run each.

## Result

- **At 400% on 1440×900 no focused element is hidden by the menu:** 0 of 213 tab stops, against 213 of 213 before (193 entirely under it, SC 2.4.11 Focus Not Obscured, Minimum).
- **The same holds at 200%** (0 of 213, against 25 before, 17 entirely hidden), which the issue did not ask for but had the same cause.
- **The menu at 100% and on the phones is unchanged:** still fixed, same height (64, 175 and 175 px), 0 hidden before and after.

## The fix

`.site-header` goes from `position: fixed` to `absolute` in a window at most 30rem (480 px) tall (`src/app/globals.css`). Over it the menu scrolls with the page, as it already did without the scene (`data-scene="static"`, no JavaScript). Nothing else changes.

**Why this one.** At 400% the menu wraps to four rows and ends at 175 of the 225 px of the window, so any fixed menu leaves 50 px for the content. A `scroll-padding-top` would keep the focus out of the menu's rows but would leave a 50 px strip to read in, and needs the menu's real height (it wraps differently at each width), which means measuring it in JavaScript. Letting it scroll away needs no measurement and uses a behaviour the page already has. This also meets SC 1.4.10 (Reflow): at 360 CSS px wide, nothing is lost and nothing scrolls sideways.

**The cost.** In a window at most 480 px tall, the menu is no longer on screen after the page has scrolled: one has to go back to the top, or use the keyboard. That covers a zoom of 200% or more on a desktop, and a phone turned sideways (about 360 to 430 px tall) too. I judged that fair, because the fixed menu there takes a third of the height or more. Upright phones (390×844, 360×640) and the desktop at 100% are over 30rem tall, so they do not change. If the owner wants a landscape phone to keep the fixed menu, the limit can drop to 20rem (320 px), which still covers 400% (225 px) and 300%, but not 200% (450 px).

## Measurements

Every tab stop of the page, in order, from the skip link to the end of the list (the skip link and the links of the menu itself are left out: the first has `z-index` over the menu, the others are the menu). The scroll is let settle after each Tab. "Center hidden" is a focused element whose center is inside the menu's box; "entirely hidden" is one wholly inside it.

| Window         | Menu                     | Tab stops | Wishes | Companion | Constellations | Center hidden (before → after) | Entirely hidden (before → after) |
| -------------- | ------------------------ | --------- | ------ | --------- | -------------- | ------------------------------ | -------------------------------- |
| 400% (360×225) | fixed → absolute, 175 px | 213       | 40     | 4         | 163            | 213 → 0                        | 193 → 0                          |
| 200% (720×450) | fixed → absolute, 138 px | 213       | 40     | 4         | 163            | 25 → 0                         | 17 → 0                           |
| 1440×900       | fixed, 64 px             | 201       | 50     | 5         | 138            | 0 → 0                          | 0 → 0                            |
| 390×844        | fixed, 175 px            | 201       | 50     | 5         | 138            | 0 → 0                          | 0 → 0                            |
| 360×640        | fixed, 175 px            | 201       | 50     | 5         | 138            | 0 → 0                          | 0 → 0                            |

"Before" is the code of `main`; "after" the fix. The counts are tab stops, not distinct elements: the lists of the sections repeat their links (a panel for each tool), and the run stops when the focus returns to the skip link. The wishes give fewer stops at 200% and 400% than at 100% (40 against 50); I did not look into why.

## Captures

At 400%, the page top before and after: [before](before-400pct-1440x900-top.jpg), [after](after-400pct-1440x900-top.jpg). Focused at 400% after the fix: [a wish](after-zoom400-focus-wishes.jpg) (its link at 104 to 202 px, the menu above the viewport), [the companion](after-zoom400-focus-companion.jpg), [a constellation link](after-zoom400-focus-constellations.jpg) (Caféy). The before state of the focus is [zoom400-focus](../m04/zoom400-focus.jpg).

At 100%, 200% and the phones, the top of the page before and after: `before-*` and `after-*` for [100%](after-100pct-1440x900-top.jpg), [200%](after-200pct-1440x900-top.jpg), [390×844](after-390x844-top.jpg) and [360×640](after-360x640-top.jpg).

## Not measured

- The menu on a real landscape phone: only the rule is checked, not a device.
- A zoom captured in the browser's own zoom: the windows are resized, as in M04.
- Screen readers.

# M06-30: an invitation to scroll, and a button to the next stop (#216)

**The owner chose A** (2026-12-24). B differed only in its texts.

**Folded on 2026-12-24**, as the owner asked: "Scroll to walk" stays at the opening; at the other stops the button is only its petal, 44 px round, and opens to "Next: …" under the pointer or the keyboard's focus. A touch screen has no pointer to open it: there it stays a petal, and a tap goes on. Its name for a screen reader is the same as before. The images below show it always open.

The samples below were taken before the turning sky (#228) added a ninth stop. With it, pressing the button was checked again on the three screens, and at 390 with reduced motion: all nine stops in order ("Next: The turning sky", then "Next: The Horizon"), and nothing under the button.

| | Opening | Other stops |
|---|---|---|
| **A (recommended)** | Scroll to walk | Next: The wishes |
| **B** | Scroll or press to walk | Walk on: The wishes |

![1440×900, A at the left, B at the right](board-1440.jpg)
![390×844, A above, B below](board-390.jpg)
![360×640, A above, B below](board-360.jpg)

In motion, with three presses: [390×844, A and B side by side](walk-390-a-b.gif) and [1440×900, A](walk-1440-a.gif).

**Why A:** "Next:" says at once that there is more and that this is a button. It is also the shorter one: on a phone, B reaches farther over him at the profile view. B says outright that it can be pressed, and keeps the image of the walk.

## What it is

One link (`scroll/NextStop.tsx`), in one place all along, the bottom right corner, so that pressing again goes on. The stops and their names come from `camera/waypoints.ts`; its texts are together at the top of the component.

- **Opening:** the invitation, with a petal that falls into its place. It leaves after 8% of a screen of scroll.
- **Other stops:** the name of the next one, while the camera frames the stop. None at the horizon.
- **On the way** it is gone: its opacity is 0 from 0.2 s after the press until the camera is there ([trace.mjs](method/trace.mjs)). One exception: with the keyboard's focus on it, it stays in sight, since a focus must be visible.
- **The page never moves by itself:** 6 s alone, 0 px of scroll.

## The three actions of the opening

Kept where they are. "See the work" does skip the grove and the profile view, and that is its use: the short way to the projects. The walk now has its own way in, in the other corner, that skips nothing. Changing the words, the link or the class of "See the work" would need a change in `src/app/pageCopy.test.ts` (the test of the opening).

## Checked in the browser

Headless Brave (Chromium 159), static build, with [probe.mjs](method/probe.mjs); results in [results.json](method/results.json).

| Check | Result |
|---|---|
| Pressing from the opening, by mouse (1440), touch (390, 360) and Enter (1440) | All eight stops in order, then no button |
| The same with reduced motion (1440, 390) | Same; the petal is still |
| "Pause motion" | The petal is still, the text stays |
| Texts, links, papers, stars, cards and panels under it, at each stop, on the three screens | None |
| Keyboard | One Tab after "Pause motion"; the focus stays on it from stop to stop, and at the end goes to the horizon, where the next Tab is "Email" |
| Screen reader names | "Scroll to walk. Next: The grove"; each arrival is announced in a status |
| Size and contrast | 44 px tall; at least 4.5:1 over pure white and pure black (test) |
| No WebGL, no JavaScript (three screens) | No invitation: a plain link, "Next: The wishes", to the list below |

![No JavaScript at 390, no WebGL at 1440, an open star, an open paper, a very small phone, a phone on its side](other-modes.jpg)

It leaves for the open conversation and, on an upright screen, for the open panel of a star. On upright windows under 480 px of height it is not shown.

## What else changed

- **Columbina:** any link to `#companion` opens her conversation, for the menu. The button only goes there (`Conversation.tsx`, one condition).
- **Upright screens:** the cards of the papers and of the stars keep clear of the button's strip. The stars' card stands 24 px higher and is a little shorter, clear of him at 360×640.
- **Windows under 576 px of height:** the captions, and the list of tools where there is no room for the stars, end above the strip.

## Known limits

- At the profile view on a phone he fills the bottom of the screen: the button covers part of his trousers and, at 360×640, the tips of his fingers. The caption already lies over him there. The right corner covers the least.
- At 360×560 the stars' card covers him, as part of it did before.

## Not verified

A real phone, Safari, Firefox and a real screen reader. Existing tests: none changed.

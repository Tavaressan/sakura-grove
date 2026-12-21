# M05.4: the Horizon

Issue [#107](https://github.com/Tavaressan/sakura-grove/issues/107), the rest of delivery step 3 of the [M05 blueprint](../../blueprints/m05-horizon.md) (S1 to S4, D1, D12, D14, D16). 2026-12-21, over the tree, papers and stills of [M05.3](../m05-3/REVIEW.md).

**Status: done, waiting for the owner's look in #108.** The camera was picked by the agent from three candidates; the owner has not seen it yet.

## Result

`#horizon` on [a desktop](horizon-desktop.jpg), [a phone](horizon-phone.jpg), [a small phone](horizon-small-phone.jpg) and [a tablet](horizon-tablet.jpg).

| | 1440×900 | 390×844 | 360×640 |
|---|---|---|---|
| He and the hat in the frame, clear of the text | Yes, right of it | Yes, over it | Yes, over it |
| His head, his feet and the hat, from the top | 748 to 835 px | 433 to 450 px | 330 to 346 px |
| Top of the text / bottom of the menu | 599 / 64 px | 590 / 175 px | 367 / 175 px |
| Scrolling inside the section | None | None | None (it was 15 px) |
| Lowest contrast of the text, on the brightest pixel behind it | 7.15 | 13.00 | 12.96 |
| Contact links, smallest target | 44×44 px | 44×44 px | 44×44 px |
| Scroll position, with motion / reduced | 1120 / 800 svh | the same | the same |

WCAG AA asks for a contrast of 4.5. The lowest found on any screen tried is 5.75, on the tablet, where the title crosses a small sakura.

## The camera: three candidates

[The board](candidates.jpg): A, B and C from top to bottom, on the three screens.

| | A, chosen | B, higher | C, nearer |
|---|---|---|---|
| Camera, desktop | 8 m high, 9.7 m behind him | 9.5 m, 11.7 m | 6.2 m, 7.7 m |
| Camera, phones | 5.6 m high | 8 m | 5.4 m |
| The lake | Open from the rise to the low bank at its end | The most water | The least, and the rise takes more |
| The sky | One row of constellations and a half | One row, partly under the menu | Three rows: still close to `#constellations` |
| He and the hat | Small and easy to find | The smallest | The largest |
| On 360×640 | Between the lake and the text | **Behind the title** | Clear of the text |

**Why A.** B fails the small phone, where the title covers him (D16). C passes everywhere but changes the view the least, and D1 asks the release to come from the view opening. A opens it on every screen and keeps him in sight. This is a judgment about the look; the measurements rule out B only as it is framed here.

The track did not grow: the 140 svh the skeleton gave the way there are enough. No earlier view moved: 151, 302, 420, 560, 700 and 980 svh from the grove to the constellations, and 108, 216, 300, 400, 500 and 700 with reduced motion, as the tests of #104 pin.

## The way there

15 frames, 10 svh apart, on [a desktop](way-desktop.jpg) and [a phone](way-phone.jpg). The camera only rises. It goes through no tree, ground or character, and a test keeps it out of the four trees around the rise.

## The star buttons leave

They leave halfway to the horizon, which is also where the reduced-motion camera jumps. Checked in a browser on the three screens, with and without reduced motion:

- **At `#constellations`:** 33 of 33 buttons lie over their star and take the pointer. Selecting one opens its [panel](constellations-panel-desktop.jpg) ([small phone](constellations-panel-small-phone.jpg)), and Escape gives the focus back to the star.
- **At `#horizon`:** 0 of 33 visible, 0 in the accessibility tree. Tab from the last star goes to "GitHub", and Shift+Tab from "GitHub" goes to "Ask Columbina".
- **A panel open while the page scrolls on:** it closes and the focus stays in the section, so the next Tab goes to "GitHub". Back at the stars, selecting works again.

Two things to know:

- **The buttons used to slip off their stars.** Since #104 the journey goes on after the constellations, so the buttons scrolled away while the stars stayed. Their screen now sticks until they leave: 0 px off at 20 and 45 svh past the view.
- **Going backward with the keyboard skips the tools.** It follows from "no star button is focusable" at the horizon. The menu, or scrolling back, brings them.

## The text

- It sits in the bottom left corner, and the dark veil over the whole screen became a scrim that goes with the text. The full veil stays while the scene is still loading, when a daylight still is behind.
- On a phone the notes are 13 px and the closing line is 15 px, so that he, the lake and the text fit over 640 px. "Source" now follows the bird's credit, on the same line. No words changed.
- In [short windows](short-windows.jpg) (200% and 400% zoom, a phone on its side) the section no longer leaves room for a menu that is not there. At 400% it scrolls inside, as before. On a phone on its side he is at the edge of the text.

## Reduced motion, no WebGL, no JavaScript

- **Reduced motion:** two captures 1.5 s apart are byte-identical on each screen ([desktop](reduced-horizon-desktop.jpg), [phone](reduced-horizon-phone.jpg), [small phone](reduced-horizon-small-phone.jpg)). With motion on they differ, as he breathes.
- **[No WebGL](no-webgl.jpg) and no JavaScript:** `#horizon` and `#about` land on the section with all its links, and no model is requested, on the three screens.

## Method

Production build served locally, headless Brave with the GPU, driven over the DevTools protocol. Each capture was taken after the scene was ready and with the tab visible: a hidden tab keeps an old frame, which had made three candidates the same picture. No two frames in the sheets are the same file. The candidates came from a build with a temporary hook for the camera, which is not in the repository.

## Not checked

- No real phone, no other browser and no screen reader (the accessibility tree was read instead).
- The way there was watched in still frames, not as a video.

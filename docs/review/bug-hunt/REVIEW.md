# Bug hunt and the simple version

2026-12-25. The owner reported that "Back to the grove" led to the plain HTML page with the project cards over one another, asked for a search for other bugs, and for a clean way to choose the simple presentation. Everything below was reproduced in the static export, in a headless Chromium with a GPU, before and after the change.

## Back to the grove

![Before, above: the list for two seconds, then every card and panel at once. After, below: the loading screen, then the papers](./back-before-after.jpg)

The link loads the page again. Two causes, one after the other:

1. **A wait with nothing composed to show.** A visitor who had seen the scene got no loading screen for 1.5 s (more, when the page was busy). That was meant for the opening, whose still is the same view. At the papers there is only the list, over the wrong still.
2. **The change of hands was animated.** The cards of the list and those over the papers are the same elements. When the scene became ready, the hidden ones faded out for 280 ms, all in the same place: five project cards, and the 33 panels of the tools.

Now the inline script shows the loading screen at once anywhere but the opening; the transitions that the change starts are ended before the paint (`runtime/cutTransitions.ts`); and the link is a step back in the history when the visitor came from the grove (`BackLink.tsx`), so the browser returns the living scene with no load at all.

`method/matrix.mjs` counts, frame by frame, the time with the bare list in sight and the most cards and panels in sight over the scene:

| Desktop | List in sight | Cards | Panels |
|---|---:|---:|---:|
| From the grove, link at the foot: before / after | 1,860 ms / 0 | 5 / 1 | 33 / 0 |
| Opened by its address, link: before / after | 0 / 0 | 5 / 1 | 33 / 0 |
| "Write to me", to the horizon: before / after | 1,333 ms / 0 | 5 / 0 | 33 / 0 |

After the change, 0 ms, at most one card and no panel in English and Portuguese, at 1440x900 and 390x844, by the link at the foot or at the top, the name, "Write to me", the browser's Back and a reload.

**Not reproduced:** the owner saw the list stay "until some action". Here it always left by itself, in about 2 s (up to 3 s with the processor 5x slower, when the loading screen came over it).

## Other bugs, by how much they hurt

| Bug | Cause | Fix | Checked |
|---|---|---|---|
| A phone that turns back upright, or a window that changes height, jumps to another view (constellations to wishes) | The track is measured in screens; the scroll stayed in pixels | `journeyProgress.ts` returns to the same progress | 0.700, turned and back: 0.321 before, 0.700 after; test |
| One flick of a trackpad may skip a stop when a frame is late | The browser adds up the late wheel events in one, which `stopGate.ts` took for a new push | A new push must also be stronger for the time it took | A 50 ms hiccup skipped a stop; none up to 160 ms after; test. Past 200 ms of silence it still counts as a new gesture |
| With the page pinched larger, the wheel changes view instead of moving over the page | The stops took every wheel event | They let go while `visualViewport` is scaled | At 2x the screen now moves over the page |
| A link pressed from the keyboard during a walk between stops is ignored | The walk undid the browser's own scroll at each frame | A link or Tab ends the walk | Menu to the wishes, from a walk: 0.700 before, 0.300 after |
| A phone on its side (and a desktop at 200% zoom) opened with a list of cards instead of the constellations; turned there from upright, it got the stars, with the sentence and the panel of a tool cut in a strip 64 px tall | On a short window the header goes with the page, but its place was read at the top of it, so the stars had to leave room for a menu that is not there. The strip of land under them has room for one line | `starPlaces.ts` leaves that room only to a fixed header; the sentence is one line and the panel takes the side of the screen | 844x390, 667x375 and 720x450; test. At 568x320 the stars do not fit, and the list stays |
| On short, wide screens the name in the header is dark over the dark scrim | The scrim of the opening reaches the top | It starts under the header | Good at 720x450. At 844x390 the name still falls on the dark leaves of a tree: see below |
| Escape in Columbina's panel, opened from the menu, loses the focus | It went back to a link in a closed menu | It goes to "Ask Columbina" | Keyboard |
| After too many losses of the GPU there was no way to try again | It counted as a browser without WebGL | It counts as a scene that failed | Four losses in a row, then "Full experience" brings the scene back |

![On its side, before: the list, and the stars after a turn. After, on the right: the stars, and the panel of a tool](./phone-on-its-side.jpg)

This picture is from before the names of the constellations and tools were hidden until pointed at.

## The simple version

![The menu with the scene, and in the simple version](./menu-desktop.jpg)
![The same on a phone](./menu-phone.jpg)

The last item of the menu, under a line, and the button of the loading screen, which used to close it and let the scene take the place of the page later. The choice stops the scene and its downloads, starts the page from its beginning, leaves the focus on the menu button and tells a screen reader. It is kept for the visit. "Full experience", in the same spot, loads the page again. There is no item without JavaScript or without WebGL.

Its layout is also what those visitors get: one left margin, the projects in a row, the tools as text by domain instead of 33 paper cards (4,574 px tall instead of 8,321 at 1440 wide), dark ink in the header, over the still.

![Desktop](./simple-desktop.jpg)
![Phone, in Portuguese](./simple-phone.jpg)

It does not speak of a scene that is not there: the owner chose plain names for it (Top, Projects, Columbina, Tools) and took out the button to the wishes, which went to the same place as "See the work".

Checked: from the menu by keyboard, from the loading screen before the models start, in the middle of their download (they stop) and before the scripts of the page arrive; through a project and back, by link and by address; to the other language; back to the full experience; and Back to a page kept with the other version.

## For the owner to decide

- At the opening the header has no halo, as asked before (`headerHalo.ts`). On a phone on its side the name is hard to read there, over a tree; the halo of the rest of the journey would solve it. The simple version follows the same decision.
- The 404 page is the default one of Next.js: in English, unstyled, with no link home. With two root layouts it needs `experimental.globalNotFound`.

**Not checked:** real phones, Firefox, Safari, screen readers.

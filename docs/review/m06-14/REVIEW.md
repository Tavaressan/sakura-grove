# M06.0: typing to Columbina on a phone

Issue [#173](https://github.com/Tavaressan/sakura-grove/issues/173). 2026-12-23. Blueprint [`m06-finish.md`](../../blueprints/m06-finish.md), S1.

**Status: fixed and checked on the static build, in headless Brave with emulated phones; not yet seen on a real phone.**

## What happened

Since #160 the panel closes when the camera leaves the bird (`restsAt("companion", progress)` turns false). On a phone, tapping the field brings up the soft keyboard, and the keyboard moves the journey in one of two ways:

- **It resizes the page** (Firefox on Android, and Chrome before 108 or with `interactive-widget=resizes-content`: both viewports shrink, and with them the `svh` units of the track). The scroll position stays in pixels while the track gets shorter, so the progress jumps: from the bird (0.50) to **0.83** at 390×844 with a 336 px keyboard, to **0.89** at 360×640 with a 280 px one.
- **It scrolls the page** to show the field above the keyboard (the visual viewport shrinks, the layout one does not, as in Safari on iOS and Chrome 108+). The window of the bird is narrow: 0.4775 to 0.5313, about 25 svh before her and 35 svh after, 295 px at 390×844 and 224 px at 360×640. A 336 px scroll takes the progress to **0.536**, out of it.

Either way the panel closed at once and dropped the focus from the field: the visitor could not type at all. Both were reproduced, in all eight phone cases below. Which of the two the owner's phone does is not known; the fix covers both.

Which browsers do which is from Chrome's article on the change in Chrome 108 ([Prepare for viewport resize behavior changes coming to Chrome on Android](https://developer.chrome.com/blog/viewport-resize-behavior), 2022): Safari on iOS resizes only the visual viewport, Firefox on Android both. The scroll that shows the field is the browser's (inference, not in that article); here it is simulated with a scroll of the keyboard's height.

The other suspects were ruled out on the before build: the tap on the field lands in the panel, so the popover's light dismiss does not fire; the button's `scrollIntoView` runs only with `:focus-visible`, which a tap does not give; and the focus on the question after asking (`heading.focus()`) only hides the keyboard, as intended.

## The fix

[`leaving.ts`](../../../src/components/companion/leaving.ts), `closesPanel(from, to, typing)`: a move of the journey closes the panel when it takes the camera away from the bird, **or farther away**, and the visitor is not typing on a touch screen (`(pointer: coarse)` and the focus in the field). [`Conversation.tsx`](../../../src/components/companion/Conversation.tsx) calls it on every scroll and resize, with the progress before and after.

- While the visitor types, the keyboard's resize or scroll does not close it.
- When the keyboard goes down it may leave the page scrolled, out of the window: that move goes back toward the bird, so it does not close it either. Asking again works.
- The next scroll away closes it, as before. On the desktop (a fine pointer) the rule closes exactly where the old one did: leaving the window is a move away.
- The card (#154) still follows `restsAt` alone.

Test: [`leaving.test.ts`](../../../src/components/companion/leaving.test.ts), with the progresses measured here: a resize while typing does not close the panel, nor the scroll that shows the field, nor the keyboard going down; the next scroll away does; scrolling toward the bird (as from the link in the navigation) never does.

## Captures

Headless Brave (Chromium 159) over CDP, Vulkan, the static build served locally, cache off. Before each case `.scene-stage[data-ready="true"]`, the loading screen gone and the tab visible. Touch emulated (`pointer: coarse` confirmed in every phone case); taps are touch events on the button and the field; typing is `Input.insertText` and Enter. The keyboard is simulated as described: `resize` shrinks the emulated viewport by its height, `scroll` scrolls the page by it, `both` does the two. Each case: at the bird, tap "Ask Columbina", tap the field, keyboard up, type, send (keyboard down), tap the field again, ask again, then scroll 1.2 screens away. Each frame is labelled with the panel's state, the focus and the progress. Scripts and raw results in [`measure/`](measure/) ([`repro.mjs`](measure/repro.mjs), [`matrix-before.txt`](measure/matrix-before.txt), [`matrix-after.txt`](measure/matrix-after.txt); `<scratch>` there is the worker's scratch folder). md5 of every frame in [`measure/frames-md5.txt`](measure/frames-md5.txt): the only identical frames are the reduced-motion ones before the keyboard (the camera held at the bird) and the no-WebGL and no-script captures, which should not change.

| Case | Before | After |
|---|---|---|
| 390×844, resize | [GIF](before-390-resize.gif), [strip](before-390-resize-strip.jpg): closes at the keyboard, the field loses the focus | [GIF](after-390-resize.gif), [strip](after-390-resize-strip.jpg): types, sends, reads, asks again; closes on the scroll away |
| 390×844, scroll | [GIF](before-390-scroll.gif), [strip](before-390-scroll-strip.jpg): closes | [GIF](after-390-scroll.gif), [strip](after-390-scroll-strip.jpg): works |
| 390×844, both | [GIF](before-390-both.gif), [strip](before-390-both-strip.jpg): closes | [GIF](after-390-both.gif), [strip](after-390-both-strip.jpg): works |
| 360×640, resize | [strip](before-360-resize-strip.jpg): closes | [strip](after-360-resize-strip.jpg): works |
| 360×640, scroll | [strip](before-360-scroll-strip.jpg): closes | [strip](after-360-scroll-strip.jpg): works |
| 360×640, both | [strip](before-360-both-strip.jpg): closes | [strip](after-360-both-strip.jpg): works |
| 390×844, both, reduced motion | [strip](before-390-both-reduced-strip.jpg): closes | [strip](after-390-both-reduced-strip.jpg): works |
| 1440×900, mouse, last scroll with the focus in the field | [strip](before-desktop-field-strip.jpg): works, closes on the scroll | [strip](after-desktop-field-strip.jpg): the same |

Also, in `matrix-*.txt`: 390×844 resize with reduced motion (closes before, works after) and the desktop with the focus on the question at the last scroll (the same before and after).

No WebGL (`getContext` returns null, `data-scene="static"`) at 390×844: the panel opens, takes the question through a simulated keyboard resize and answers, before and after (the journey is one screen, so it never closes). No script: the tap opens the native popover, before and after. Same captures before and after (md5 equal), so they are not copied here.

## Not fixed, not verified

- **With a keyboard that resizes the page, the scene behind the panel jumps** (to the night, at 0.83 or more) while the visitor types, and comes back when the keyboard goes down: the track is in `svh`, which shrinks with the viewport. The panel stays and works; the camera is a separate matter (`scroll/journeyProgress.ts`), left for a later issue or M06.4.
- With a keyboard that scrolls the page, the camera moves on from the bird by that scroll, and the panel stays over the view toward Katawaredoki until the next scroll away.
- Not checked on a real phone, Safari or Firefox (blueprint, risks: M06.4 asks the owner). The keyboard was simulated; whether a real browser scrolls, resizes or does both is the inference above.

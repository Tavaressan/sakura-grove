# M06-29: six small defects (#220)

All six were confirmed on `main` at `7245fb9` before any change, and are gone after it. Items 1 to 5 were measured in a real browser on the static build, before and after, with the same script ([probe.mjs](method/probe.mjs); results: [before](method/results-before.json), [after](method/results-after.json)).

| # | Defect | Before | After | Test |
|---|---|---|---|---|
| 1 | Stars laid out while the header is hidden | 9 of 33 under the header when it returns, 8 of them take no click | 0 and 0 | `scene/headerBottom.test.ts` |
| 2 | The sound's file fails to load | Button stays "On"; the next turns load nothing; 3 unhandled errors | Back to "Off"; the next click starts the sound; none | `sound/loadOnce.test.ts` |
| 3 | Columbina's panel without WebGL | Closes on a 60 px scroll up | Stays open | `scroll/journeyProgress.test.ts` |
| 4 | Last move to the end of the page under 8 px | Header stays hidden | Header returns | `HeaderVisibility.test.ts` |
| 5 | Window height 900 → 1000, no scroll | Ink stays light; dark only after a scroll | Dark at once | `HeaderVisibility.test.ts` |
| 6 | Node versions | 22.17.0 and 22.17.1 fail with `ERR_UNKNOWN_FILE_EXTENSION` | Minimum 22.18.0, where the tests pass | Run by hand with each version |

## 1. Stars under the header

![Before (top) and after (bottom), 1440×900, the header back after a change of width](stars-before-after.jpg)

The layout read the bottom of the header on the screen, which is 0 while CSS slides it up. It now takes the height of the header while it is fixed at the top. On a short window, where the header goes with the page, it reads what it read before.

It happened in both cases of the report: a change of width (1440 → 1300 → 1440) with the header hidden, and opening the page at `#constellations`. After the fix, both give the 33 stars the places they get with the header visible, and those places are the same as before the fix.

## 2. Sound

A failed load is now forgotten (`sound/loadOnce.ts`), its audio context closed, the error logged, and the button set to "Off". In the browser the engine's file was blocked for the first click and allowed for the second: one engine started.

## 3. Panel

The progress of the journey is 0 while `data-scene="static"`, whatever the last measure of the track was.

**Not changed:** if a running scene fails while the panel is open (four lost WebGL contexts), the panel still closes once, at that moment, because the page jumps from the long track to the short one. It did so before. Opened again, it now stays.

## 4. End of the page

![Before (top) and after (bottom), at the end of the page](end-before-after.jpg)

The end of the page is now checked before short moves are ignored. It still hides on the way down and returns on the way up, in the test and in the browser.

## 5. Ink

The header now follows the journey through `subscribeJourneyProgress`, which measures the track before it tells its listeners, instead of its own `resize` listener.

## 6. Node

`>=22.18.0` in `package.json` and the lockfile, 22.18 in the README. The range still admits other lines above it, such as early 23.x, which were not run.

## What the tests reach

- `HeaderVisibility.test.ts` runs the real component on a minimal fake page.
- Node cannot run `Stars.tsx` and `SoundControl.tsx` (JSX). Their rules are tested as functions, their use by reading the source, and the behavior by the browser runs above.
- No existing test changed.

## Not verified

Headless Brave (Chromium 159) at 1440×900 only: no phone, Firefox or Safari. The sound was checked by the engine starting and its context running, not by ear.

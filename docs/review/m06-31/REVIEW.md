# M06-31: papers and stars that ask to be tapped (#217, #218)

On 2026-12-24 the owner chose **A** for the papers and **B** for the stars, which is what the site has. The captures are of the sample, when the site had A of both and B was written over the page. The GIFs and the still rings of the stars show text A. Captured from the static build in headless Brave (Chromium 159) with [probe.mjs](method/probe.mjs); what it read is in [results.json](method/results.json).

## Papers (#217)

![A and B at the three screens](papers-variants.jpg)

| | By touch | By mouse |
|---|---|---|
| **A** (in the site) | Tap a paper to see how it was built. | Click a paper to see how it was built. |
| **B** | Tap a paper to turn it over. | Click a paper to open its project. |

After 4 seconds in view with no paper touched, the middle one turns, shows its back for a moment and turns back, once per visit: [1440](papers-1440.gif), [390](papers-390.gif), [360](papers-360.gif).

After the first tap, "Read the case study" is now a filled button, 44 px tall, on every screen. It was an underlined link.

![The card of a revealed paper](papers-revealed.jpg)

## Stars (#218)

![A and B at the three screens](stars-variants.jpg)

| | By touch | By mouse |
|---|---|---|
| **A** | Tap a star to see where I used it. | Click a star to see where I used it. |
| **B** (in the site) | Each star is a tool. Tap one to see where I used it. | Each star is a tool. Click one to see where I used it. |

Half a second after the stars are out, the rings of the ten main stars open once and fade, in 1.4 s: [1440](stars-1440.gif), [390](stars-390.gif), [360](stars-360.gif). The ring is the one a star already had, never larger than it, around the drawn star.

With reduced motion or "Pause motion" the same rings show still for 4 seconds:

![Still rings](stars-still.jpg)

## How it behaves

- **Tap or Click:** the last pointer used decides; before any, the device's main pointer. One rule for both texts (`runtime/pointer.ts`). Each sentence is whole, one per pointer, at the top of its component.
- **Once per visit:** kept in the tab's session, so a reload or a return from a case study does not repeat it. Pointing at, focusing or tapping a paper ends its turn for the visit; opening a star's panel ends the pulse. Passing a finger over a star does not.
- **Without WebGL or JavaScript** the texts are the ones from before: "Pick a paper to see how it was built." and "Each star is a tool I have used in my projects."

| Check in the browser | Result |
|---|---|
| Focus, selection and scroll position before and after the paper's turn, three screens | Unchanged |
| First tap reveals, Escape closes, second tap opens; with a mouse, hover reveals and click opens | As before |
| Keyboard: Tab reveals, Escape closes, Enter opens; no turn after it | Yes |
| Mouse and touch on one screen | "Click", then "Tap" after a touch |
| Reduced motion, "Pause motion": 6 s at the papers | No turn |
| Same tab, reloaded after the turn: 8.5 s at the papers | No second turn |
| 8 s at the bird | No turn |
| A star opens its panel, Escape closes it | As before |
| Contrast: button text; card text | 10.2:1; 12.9:1, by day and by night |

## After the code review

**A cue spent before anyone could see it.** On a direct link with a slow network, the scene already ran under the loading screen, or behind the page after "Continue without waiting", and the paper's turn and the pulse happened there, for the only time in the visit. Both now wait, by one rule (`sceneShows` in `runtime/loading.ts`, read in `runtime/cue.ts`), for the scene's first whole frame and for the loading screen to be gone. Measured at 390×844 with the character's model held for 9 s, in seconds from the load ([before](method/results-before-fix.json), [after](method/results.json)):

| Direct link | The scene shows | Cue before | Cue after |
|---|---|---|---|
| `#wishes`, first visit | 11.0 | **5.5, unseen** | 15.0 |
| `#wishes`, "Continue without waiting" | 10.2 | **5.5, unseen** | 14.2 |
| `#wishes`, scene seen before in the visit | 11.0 | **5.4, unseen** | 15.0 |
| `#wishes`, the same, model not held | 1.5 | 5.4 | 5.5 |
| `#constellations`, first visit | 11.5 | **2.4, unseen** | 12.0 |
| `#constellations`, "Continue without waiting" | 10.7 | **2.4, unseen** | 11.2 |
| `#constellations`, scene seen before in the visit | 11.5 | **2.4, unseen** | 12.0 |
| `#constellations`, the same, model not held | 2.8 | **2.4, under the screen's fade** | 3.3 |

With the WebGL context lost for 6 s before the turn, no frame runs, so nothing is spent; the turn comes after it is restored.

**Pause and play during the pulse** started it again (2 starts); now it holds and goes on (1). A change of width during it gives 1 start, before and after.

**The card on low windows.** The button makes the card 14 px taller. It covers a little more of the first paper, and none of the others:

| Window | First paper covered, link | With the button |
|---|---|---|
| 1024×560 | 7 to 16% | 12 to 21% |
| 844×390 | 7 to 12% | 8 to 13% |
| 1440×900, 360×640 | 0 | 0 |

The range is over the five projects' cards. What is covered is the lower left corner of that paper, and every link can still be tapped: left as it is.

## Notes

- **Star targets are under 44 px on phones:** 40 px at 390×844 and 28 px at 360×640. That is the layout from before (`TARGET_SIZES` in `skyLayout.ts`, the most the sky has room for), not changed here.
- No existing test changed. `pageCopy.test.ts` line 65 still looks for "Pick a paper to see how it was built.", which stays as the text without the scene; it no longer covers what shows over the papers, which `wishes/invitation.test.ts` does.

## Not verified

No real phone, Firefox or Safari, and no screen reader: that the turn is not announced follows from the page not changing. The desktop's mouse was simulated: headless reports no pointer.

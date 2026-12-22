# M06-5 review: no empty strip under the scene when a phone's toolbar hides (#141)

## The cause
The scene's stage (`.hero`, sticky) was `100svh` tall: the small viewport, the screen with the browser's toolbar shown. When the toolbar hides, the screen grows to the large viewport, and the strip between the two showed the page's background under the canvas, on every view of the journey, not only at its end.

## What changed
- `src/app/globals.css`, one block behind `@media (scripting: enabled)` and `html:not([data-scene="static"])`:
  - `.hero { height: 100lvh; margin-bottom: calc(100svh - 100lvh) }`. The stage, its canvas, its gradient and its still are as tall as the large viewport. The negative margin keeps the room it takes at one small viewport: a sticky box is held inside its containing block by its margin box ("The position box is its margin box", CSS Positioned Layout 3, §3.4, WD 2025-10-07), so the end of the sticking, the track and its anchors stay where they were, and the stage reaches past the end of the track only by the height of the toolbar, under it.
  - `.wishes-stage { box-shadow: 0 calc(100lvh - 100svh) rgb(23 26 23 / 0.72) }`, off over the hung papers. The scrim of the projects' list (before the papers hang) sticks over the scene too; the shadow continues it down and takes no room: "Shadows do not influence layout", "do not trigger scrolling or increase the size of the scrollable overflow area", and an outer shadow "is clipped inside the border-box" (CSS Backgrounds 3, §6.1.1 and §6.1.3, CRD 2024-03-11), so the translucent color is not doubled.
- `src/components/experience/scroll/journeyProgress.ts`: the progress range is the track less the stage's height **and its margin**, so it is still the track less one small viewport, as the anchors (`--journey-length - 100svh`) are.
- `src/app/viewportStrip.test.ts`, new: pins the block (lvh height, the negative margin, no `dvh`), the stage's own rule at `100svh`, the list's scrim and its exception, and the margin in the progress range.

## Why the large viewport, and not `dvh`
CSS Values 4, §6.1.2 (WD 2024-03-12): the large viewport is "sized assuming any UA interfaces that are dynamically expanded and retracted to be retracted"; the small one assumes them "expanded". The dynamic units "are not stable even while the viewport itself is unchanged", "can cause content to resize e.g. while the user scrolls the page" and are "costly in terms of performance". MDN's `<length>` page (modified 2026-07-08) says the same of `dvh` ("can cause the content to resize while a user is scrolling a page ... a performance hit") and that `svh` and `lvh` are stable unless the viewport itself is resized. With `lvh` the canvas has one size whether the toolbar is shown or hidden: no resize, no new frame layout, while scrolling. The cost: with the toolbar shown, the bottom of the canvas (the toolbar's height) is drawn under the toolbar.

## What stays in the small viewport
Text, buttons and links are untouched: the opening copy, the captions (fixed to the bottom of the visible screen), the papers' links and cards, the stars' buttons and panel, the companion and the Horizon keep their `svh` rules. The papers' and stars' HTML is placed from the camera's projection onto the canvas (`Tanabata.tsx`, `Stars.tsx`, in px from the canvas's top, at the canvas's size from R3F); their screens are sticky at the top like the canvas, so they still lie over their 3D places: the projection is unchanged and needs no adjustment.

## Captures (headless Brave over CDP, static build served locally, tab visible, scene ready, reduced motion)
Headless Chrome has no dynamic toolbar to emulate, so the toolbar was simulated in a copy of the build by writing one unit as fixed pixels in its CSS: **hidden** = a 390×844 window with `svh` written as 7.85 px (a small viewport of 785 px, a 59 px toolbar); **shown** = a 390×785 window with `lvh` written as 8.44 px. Nothing else differs from the real build.

| | before | after |
|---|---|---|
| toolbar hidden, every view | stage 785 px tall in an 844 px screen: the bottom 59 px are the page's background, flat rgb(23 26 23) | stage 844 px, the scene to the bottom edge |
| toolbar shown | stage 785 px | stage 844 px, its last 59 px under the toolbar |
| document height (`scrollHeight`) | 7065 px | 7065 px, in both states: no new scroll |
| scroll position of each anchor | as before | identical (`scrollY` 1696 profile, 2355 wishes, 5495 constellations) |
| end of the page, toolbar shown | stage top 0 | stage top 0 (the negative margin lets it stick to the end) |

- `toolbar-hidden-profile-390.jpg`, `toolbar-hidden-wishes-390.jpg`: left before, right after, toolbar hidden. The dark strip at the bottom left is the bug; on the right the scene reaches the edge.
- `toolbar-shown-profile-390.jpg`, `toolbar-shown-wishes-390.jpg`: left before, right after, toolbar shown: the framing check below.

### Framing with the toolbar shown (lvh > svh)
The camera frames the canvas, which is now one large viewport tall; the screen shows its top. On an upright phone the camera holds its horizontal field of view (`minHfov`, aspect < 3/5), so the scale does not change and the view is moved down by half the toolbar: measured, every paper +29 px (311 → 340 at the first, sheet height 155 px in both), the card +29 px (525 → 554, bottom 673 of 785), the lowest star +28 px (380 → 408; the panel stays at 634–753). With the toolbar hidden the same canvas shows whole, centred as the view was designed. On a wide screen with a dynamic toolbar (a tablet, a phone on its side) the camera holds the vertical field instead, so the view would be larger by lvh/svh (about 7% for a 59 px toolbar on 844) and lose that much at the sides; not captured. In the profile view the character's feet come down to the top of the caption's band (`toolbar-shown-profile-390.jpg`, right), touching it, not covered.

Keeping the old framing exactly with the toolbar shown is possible (a camera view offset, `setViewOffset`, framing the small viewport at the top of a taller canvas), but it means the small viewport's height in JavaScript, the camera's aspect taken from it in `JourneyCamera`, the same in `starPlaces.ts` and the stars' reflection, and stills that no longer line up with the scene. Not done: it is many times this change, for a shift of 29 px.

### No toolbar (svh = lvh): unchanged
At 390×844 and 1440×900, all 8 views (arrival, grove, profile, wishes, companion, katawaredoki, constellations, horizon), before and after: the stage, the canvas's pixel size, every paper link, card, star button, the Horizon's content, the document height and the scroll positions are identical in all 16. Of the captures, 9 of 16 are byte-identical in the final build (14 of 16 in an earlier build, which also had the two scrim shadows removed below); the others differ only inside the character's bounding box (for example 669 px at 390×844 profile, at x 68–129, y 364–632), which two runs of the **unchanged** build also differ in (his idle pose at the moment the motion pauses). With svh = lvh the new rules compute to the old values (`100lvh` = `100svh`, a 0 margin, a shadow with no offset, which the box clips).

### Without the scene
No WebGL (`--disable-3d-apis`, `data-scene="static"`): arrival, wishes and horizon at 390×844 and 1440×900, byte-identical before and after (6 of 6), the stage with no margin; again with the toolbar simulated hidden (6 of 6 identical). Static mode keeps its `100svh` stage: the track is then one screen and the page follows it, so the stage scrolls away rather than sticking over a strip. No JavaScript (Brave with `--blink-settings=scriptEnabled=false`, so `scripting: none` applies; the page is the same static layout, 10086 px tall at 390×844): the same 6 views, byte-identical before and after (6 of 6).

## Not done
- No real phone: the strip and the toolbar were simulated as above, not observed, and how each browser (Chrome on Android, Safari on iOS) moves the page as its toolbar hides was not checked. Worth a look on the owner's phone, toolbar shown and hidden, at the profile view and the end of the page.
- The scrims of the stars' list and of the Horizon (shown only before the scene is ready, or if the stars find no room) are not extended: the stars' screen is followed directly by the Horizon's, which is a scrim too, and the Horizon's ends with the page; a shadow up from it covered the bottom of the stars' list (seen in a capture, removed).
- Landscape phones and tablets with a dynamic toolbar: reasoned above, not captured.

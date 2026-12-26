# Post effects, a scroll that stops, and the petals that become the Milky Way

Asked for by the owner on 2026-12-25. Production build, headless Brave (Chromium 159), one machine with an integrated AMD GPU, and an emulated phone: no real phone, Firefox or Safari was used.

## Post effects

![Before, left, and after, right: the profile, the bird, Katawaredoki and the horizon](before-after.jpg)

The pictures are from before the new character ([review](../character-perfection/REVIEW.md)) and before the link to the source left the credits.

The scene is drawn into a picture exactly as the screen would get it, so the approved painting stays, and then goes through:

| Effect | Where | Phone |
| --- | --- | --- |
| Glow | all day; strongest on the stars | yes |
| Shafts of the sun | sunset and dawn | yes |
| Soft distance | profile, papers and bird | yes, since the second round below |
| Trail of the moving camera | between the views | no |
| Colors of the hour, darker edges, fine grain | always | yes |

Left out on purpose: chromatic aberration (against the painted look), ambient occlusion (noisy on the leaves, and dear), and SMAA/FXAA (the picture already has 4 samples).

To pay for part of it, the desktop's mirror of the lake went from 0.8 to 0.6 of the screen's resolution.

GPU time of a frame, median of about 78 frames:

| View | Desktop 1440 x 900, before | after | Phone 390 x 844 @2, before | after |
| --- | --- | --- | --- | --- |
| arrival | 14.9 ms | 15.9 ms | 7.9 ms | 10.4 ms |
| profile | 13.9 ms | 16.7 ms | 5.4 ms | 7.6 ms |
| companion | 12.4 ms | 14.3 ms | 5.8 ms | 7.4 ms |
| katawaredoki | 9.3 ms | 10.1 ms | 4.0 ms | 5.9 ms |
| petals, journey 0.65 | 9.5 ms | 10.3 ms | 5.5 ms | 7.1 ms |
| night-sky | 7.0 ms | 8.2 ms | 2.0 ms | 3.5 ms |
| horizon | 10.3 ms | 11.5 ms | 4.7 ms | 6.7 ms |

The petals' row is of the first version, which drew more of them. At the profile the desktop is at the limit of 60 frames per second on this GPU. A device that stays under 54 gives up pixels first, down to 70% of each side, and the lens last (`governor.ts`; [why](#the-soft-distance-that-a-phone-lost)).

### The soft distance on a phone

Added after the first publication, at the owner's request. Emulated phone, 390 x 844 @2, before and after at each view:

![The profile, the papers and the bird, without and with the soft distance](phone-soft-distance.jpg)

| View | Before | After |
| --- | --- | --- |
| profile | 7.8 ms | 8.8 ms |
| papers | 7.1 ms | 8.1 ms |
| bird | 7.4 ms | 8.4 ms |

Medians of two alternating runs, on a computer's GPU: a phone's own cost is not known. The trail of the camera stays out on a phone.

In the same change, `governor.ts` goes on to the next level when one brings nothing. Before, a slow phone never got to the lower resolution, because the level before it only shut a lens that the phone did not have.

### The soft distance that a phone lost

The owner reported, on 2026-12-25, that the effects did not show on a Galaxy A56. The likely cause, not measured on that phone: the governor used to take the lens away before the pixels, and it decided at the opening, where the lens is shut and weighs nothing. A phone at 52 frames per second there lost the soft distance in under 5 seconds, for good, before the first view that has it. Now the pixels go first.

Contrast of the texts, first percentile, reduced motion: no text lost more than 0.2 of its ratio. The language link at the horizon was at 1.1:1 on a wide screen before this change too; it now has the header's halo there, checked by eye, not measured.

## The scroll

| Gesture | Before | Now |
| --- | --- | --- |
| Strong swipe on the phone | 0 to 2265 px at once | the next stop |
| Weak swipe on the phone | wherever it ended | the next stop |
| Strong flick of the trackpad | not measured | the next stop |
| One notch of the wheel, an arrow, Page Down, space | a little | the next stop |
| Wheel turned for 2 s without a pause | not measured | about two stops |
| End, Home, links | anywhere | anywhere |

The invitation shows the gesture of the device: a wheel for a mouse, a finger that slides up for a touch screen. An arrow up goes back one stop.

The first time the visitor rests 4 s at a stop, the arrow down opens to the name of the next one ("Next: Columbina"), until the camera leaves; not on the way back to a stop already seen. At the constellations it stays folded on a short phone, on a phone on its side and in a narrow window, where it would cover the text. On the short phone the arrow up was hidden there, to make room for the text; now it stands over the arrow down.

![The invitation, with a mouse and by touch](invitation.jpg)

## From the turning sky to the horizon

With the camera moving, the page wrote the place of every star button and paper link in every frame, hidden ones too, and worked out its styles again. Now it does so only while they can show: the stars while they are out, the papers between the stops around them.

A ride of 5 s from the turning sky to the horizon, phone profile in desktop Chromium with the CPU slowed four times: styles took 9.3 ms per frame before and 0.3 now, and 299 frames were drawn instead of 191. At the stars and at the papers every link is where it was, to the pixel. The owner's phone was not measured.

## Arriving at the constellations

Three things held the frames there. How far the stars are out changes in every frame, and the rings and the names had a CSS transition on it: about a hundred transitions started again in every frame. It was also written on the section, and so passed to the text of the 29 panels. And the shaders of the stars were compiled in the first frame that showed them; now they are compiled as the scene loads.

The lake's mirror is drawn only while water is in view, and the blossoms and the grass in parts, only those in view.

Phone profile in desktop Chromium with the CPU slowed four times, frames of more than 40 ms: 14 before and 1 now on the way to the constellations, 12 and 1 or none on the way to the turning sky. The rings, the names and the still pictures of the stops are as they were. The owner's phone was not measured.

## A phone with its toolbar hidden

The scene was already as tall as the screen without the toolbar, but the texts kept to the height with it. On the owner's phone (384 px wide, 796 px tall without the toolbar, 677 with it) the card of a paper went up over the papers and hid the mark on them, the panel of a tool cut its text with room to spare, and the scrim of the opening ended in a straight line. Now the cards and the panels go down to the end of the screen on view, and the scene draws the end of the scrim.

Checked by simulation, with the small viewport set to 85% of the screen: a desktop browser has no toolbar that hides. That a finger still on the screen is what left the scrim cut is an inference from the owner's capture.

## The petals

He lies down under a still tree. Once the camera is on its way to the stars, petals leave the real places of the ume's flowers, and the camera passes among the nearest ones: they climb in two arms of a slow spiral, enter the plane of the galaxy where it meets the horizon, and thin out as the Milky Way comes in. Scrolling back takes them to the tree. With paused or reduced motion there are none.

The owner refused the first version: 2,600 petals that lit up like stars, in 5.5 s. Now they are 1,500 (650 on a phone), matte, the color of the flowers, under the threshold of the glow at night, in 11 s; the walk of the camera there takes up to 7 s instead of 5.4.

![Desktop](petals-desktop.jpg)
![Phone](petals-phone.jpg)

## Names in the sky

The owner asked for a cleaner screen: at rest only the domains are named (Front end, Back end, Languages), to guide the eye. Pointing at a circled star, focusing it with the keyboard or tapping it adds the name of its real constellation and, from 640 px of width up, of its tools, and the other domains step back; it all fades when the pointer or the focus leaves, or the panel closes. Before (M06-3), the constellations and the main tools were always named. On the desktop, Spring Boot and ESP32 are named only when their own star is pointed at, for lack of room; the small phone (360×640) names at least 8 of the 11 domains, as before.

![Names](names.jpg)

## Also checked

Paused motion (once the buttons fade, frames are identical), a lost and restored WebGL context, no WebGL (the page scrolls freely), reduced motion, 360 x 640 and a phone on its side (no stops there). The opening stills were redone by the [method of M03](../m03/scene-still/REVIEW.md), hiding `.next-stop` too: 210 KB, 85 KB and 98 KB.

[method/](method/) has the scripts, for a Chromium with remote debugging on port 9471, the build before on 3471 and this one on 3472.

# The night as a time-lapse, and the birds that go to roost

After the constellations the camera climbs past the ume to the south celestial pole and stays
there while the sky turns through the rest of the night. The first light puts the stars out, and
the camera comes down over the ume to the sun beside him, at the horizon.

One frame a second, scrolling at an even pace from the dusk to the end:

![Desktop](desktop.jpg)
![Phone](phone.jpg)

## What changed

- **Journey:** a new stop, `night-sky`, between `constellations` and `horizon`. The track went from
  1220 to 1500 svh (screens of scroll × 100); everything up to the constellations is at the same
  distance in screens as before. With reduced motion: 900 to 1100 svh.
- **The sky:** the stars turn clockwise around a pole 23.5° up, as seen from São Paulo looking south
  (the scene's sun sets at −Z, so south is −X). The turn is a function of the scroll (150° in all),
  so it runs back when scrolling up; at rest it keeps turning very slowly, unless motion is paused.
- **The birds:** they were switched off at once at one time of day. Now they go down to the woods one
  after the other as the sun sets, and come back in the second half of the dawn.

## Measured

Production build, headless Brave, one machine; median of 107 frames of GPU time.

| View | Desktop 1440 × 900 | Phone 390 × 844 @2 |
| --- | --- | --- |
| companion | 10.6 ms | 4.5 ms |
| constellations | 8.8 ms | 2.6 ms |
| **night-sky** | **4.1 to 4.7 ms** | **1.8 to 2.1 ms** |
| horizon | 8.0 ms | 3.2 ms |

The new stop costs less than the ones around it. This is an emulated phone: no real one was
measured.

Also looked at: reduced motion on both screens (the sky is still, with its trails), scrolling back
up on the phone, the constellations' names and panel, the header over the night and the dawn.

# The character: face, hair, cloth and gestures

Three samples on 2026-12-24, against `main` at `60f1654`. The owner saw each one before and after, and kept every part of the three. The game model of Kamisato Ayato was the reference for finish only (D15): no outfit, face, hair or asset was copied, and no image of it is in this repository.

On the first two boards, before is on top. Same shaders and daylight as the site, on a plain background.

![Face and hair, before and after](face-hair.jpg)
![Clothes and stance, before and after](clothes.jpg)
![The new gestures](gestures.jpg)

## What changed

| Part           | Change                                                                                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Face           | Thicker lash line and a drawn lid crease, a fine lower lash, streaks in the iris, brows about 4 mm lower; edited normals give the cheeks one clean shadow                                                                      |
| Hat            | 14 mm lower. No hair comes through it (8 vertices did, hidden, on `main`)                                                                                                                                                      |
| Hair           | Same cut. Strands and a drawn band of light on top; the fade ends in single short hairs instead of a blur                                                                                                                      |
| Jacket         | Larger drag folds at the waist, back and elbows, with the light and shade of the folds painted in the vertex colours                                                                                                           |
| Trousers       | Worsted weave in the shader, a soft crease, folds at the knee and hem. The inseam was open near the crotch on `main`: closed                                                                                                   |
| Stance         | Weight on the right leg, left foot ahead and turned out                                                                                                                                                                        |
| `Idle`         | 24 s: glances, weight shifts, a touch on the hat's brim and a tug at the left cuff                                                                                                                                             |
| `LookAtSakura` | The hand rises close to the body and turns to the flower only at the end. In the loop, now 10 s, the finger leaves the flower by 2 cm once and touches it again                                                                |
| `LyingDown`    | He lifts the hat off his head, brings it forward and only then lowers it; before, it went through his head. In the loop, now 10 s, he looks toward the hat and back, the raised knee sways and the fingers on his stomach stir |

`Walk` did not change; the site does not play it.

## Measures

|                                         |           Before |            After |
| --------------------------------------- | ---------------: | ---------------: |
| Finger clearance: `Idle`                |           9.5 mm |          12.8 mm |
| `LookAtSakura`                          |          16.1 mm |          15.8 mm |
| `LyingDown`                             |           5.4 mm |           5.4 mm |
| `Walk`                                  |           8.3 mm |          10.3 mm |
| Triangles                               |           63,858 |           64,602 |
| GLB, bytes                              |          666,656 |          725,504 |
| GLB, gzip -9                            |          450,151 |          486,097 |
| Draw calls, arrival / profile, 1440x900 |         109 / 81 |         109 / 81 |
| Draw calls, arrival / profile, 390x844  |          83 / 60 |          83 / 60 |
| GPU, arrival / profile, 1440x900        | 15.03 / 14.50 ms | 15.07 / 14.53 ms |
| GPU, arrival / profile, 390x844         |   7.96 / 5.80 ms |   7.99 / 5.82 ms |

- Clearances: [clearance.py](../m06-32/clearance.py). "Before" is every frame, from [m06-32](../m06-32/REVIEW.md); "after" is sampled (`Idle` and `Walk` every 3rd or 4th frame, `LookAtSakura` every 4th, `LyingDown` every 5th). The blends between clips keep 13.4 mm or more.
- `LookAtSakura` is 0.3 mm closer than before at its start, from the new stance.
- The fingertip meets the same point on the flower as before, with no error, in 186 of the loop's 241 frames; the others are the one time it lets go.
- The hat, once off the head, cuts no face of the head, trunk, sleeve or leg from 1.65 s to 3.8 s ([hat_path.py](hat_path.py), every 0.05 s).
- The three loops close with no jump, and the feet do not slide.
- GPU: median of four rounds, before and after alternated in one browser, reduced motion on, nothing else running. "390x844" is a window of that size at 2x on this computer, not a phone.

- The measures were taken before the wind in the sakura and the ume (#238) came in; the character shares no file with it. Lint, types, 348 tests and build pass with both.

## Opening stills

He is in all three, so they were captured again, with the wind's trees at rest, by the [scene-still method](../m03/scene-still/REVIEW.md#the-stills). One change to the method: everything but the canvas is hidden, or the button to the next stop would show in them.

| Still                |    Before |     After |
| -------------------- | --------: | --------: |
| `hero-wide.avif`     | 214,083 B | 214,136 B |
| `hero-narrow.avif`   |  85,759 B |  85,714 B |
| `hero-portrait.avif` |  99,929 B | 100,032 B |

## Not done, or not checked

- A real phone, Safari and Firefox.
- Whether the face still looks like the owner: only the owner can say.

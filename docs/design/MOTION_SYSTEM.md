# Motion System v3
## Vitor Tavares Portfolio · Sakura Grove

Motion represents wind, time, attention and spatial continuity. It should feel organic and cinematic while remaining predictable and accessible.

## 1. Motion Families

| Family | Meaning | Primary use |
|---|---|---|
| Wind | environmental movement | foliage, papers, transitions |
| Petal | seasonal atmosphere | sparse blossom movement |
| Flight | camera travel | continuous journey through the grove |
| Gaze | attention and presence | character and dove |
| Focus | attention hierarchy | project papers and stars |
| Draft | information reveal | project and tool details |
| Machine | interface state | filters, search and controls |
| Tide | reflection and water response | lake and constellation reflections |
| Dusk | passage of time | afternoon → golden hour → twilight → night |

## 2. Camera and Scroll

The camera has one source of truth. Scroll progress may guide camera travel, but avoid competing animation systems controlling the same transforms.

Use a continuous camera journey with defined points of interest and pauses. Scroll should guide progress, not trap the visitor.

**The scroll stops at each point of interest** (owner's decision, 2026-12-25; it replaces "No scroll-jacking"). One gesture, however strong, takes the visitor to the next stop at most; another gesture goes on from there, in either direction. What keeps it from being a trap:
- a gesture that goes on pushing passes the stop after 0.9 s;
- a new gesture, a key or a tap interrupts any travel at once;
- links, the scroll bar, Home and End are never held;
- with reduced motion the page moves only by the visitor's hand, with no travel;
- without the scene, or on a screen too short for the texts, there are no stops.

**The first scroll moves the scene.** The opening does not rest as the other views do, and the camera leaves it at the pace of the finger, slowing only as it arrives. Before, it stood still for the first 46svh, and on a phone the page seemed stuck. The opening text fades over the first 40svh.

Visitors must be able to jump directly to projects, tools and contact through normal navigation.

## 3. Character Motion

- Idle: breathing, small gaze shifts and subtle posture changes.
- Passage: natural walking cycle coordinated with camera movement.
- Sakura: restrained profile pose and hand movement near a blossom may be used as a short authored moment.
- Katawaredoki: transition into a supine lying pose, looking upward. The hat is removed and placed beside the character on the grass.
- Avoid exaggerated gestures and continuous idle motion that distracts.

## 4. Time Transition: Dusk

The scene transitions gradually:
1. afternoon daylight;
2. warmer golden-hour light;
3. sunset and twilight (*katawaredoki*);
4. first stars;
5. full night ambience.

Between 3 and 4, a wind takes petals from the ume: matte, the color of its flowers, they climb around it in a slow spiral and drift along the plane of the galaxy, and the Milky Way and the stars come in where they thin out. None let go while he lies down: they do once the camera is on its way, and it passes among the nearest ones. It follows the scroll both ways, never faster than 11 s from end to end. The owner refused a first version that was faster and shone like stars.

Do not switch instantly from day to night. Coordinate sky color, directional light, ambient intensity, environment sound and water appearance. The transition should be interruptible/seekable through navigation and must not depend on a visitor waiting through a long animation.

## 5. Constellation Focus and Tide

- Hover/focus: star brightness increases slightly; connected constellation lines become clearer; the names of the constellation and its tools fade in (280 ms), and out when the pointer leaves; the names of the other domains step back meanwhile.
- Selection: the star and constellation receive a restrained emphasis.
- Reflection: the corresponding reflected points/lines respond with a small delay and subtle water distortion.
- Detail panel: reveal with a short Draft transition.
- Closing: return focus to the sky without losing the visitor's place.

Hover sound must be extremely quiet and rate-limited to avoid repeated sounds when moving across stars. Keyboard focus must provide equivalent visual feedback; sound is never required.

## 6. Audio Motion

Audio is optional and off by default. Crossfade environmental layers instead of abruptly starting/stopping tracks.

Suggested evolution:
- afternoon: wind, leaves, distant birds;
- golden hour: birds recede, wind and distant insects become more present;
- night: crickets/insects and soft water ambience.

Interaction sounds are short and subtle: a small metal bell for each star (owner's choice of 2026-12-25), with a note of its own, higher the higher the star is in the sky, in the key of the music; the same note, very quiet, on keyboard focus, and an octave lower on close; restrained tone sequence on constellation reveal, paper/page texture on detail open and soft wind on close.

Avoid recognizable copyrighted melodies and excessive UI sound.

## 7. Timing

Starting ranges:
```text
micro       160ms
short       280ms
medium      520ms
cinematic   900–1400ms
time-shift  2500–7000ms (can be shortened or skipped)
```
Use controlled easing. No bounce, elastic easing or abrupt snapping.

## 8. Reduced Motion

With `prefers-reduced-motion: reduce`:
- disable camera parallax and scroll-linked scale;
- stop petals and nonessential environmental motion;
- replace cinematic transitions with short dissolves or static states;
- keep constellation selection, content reveals and navigation functional;
- do not require motion to understand the time transition.

## 9. Performance

Prefer transform and opacity. Avoid unnecessary layout animation. Limit particles, shadow maps and transparent overdraw. The lake reflection should use a controlled approximation rather than a costly full-scene reflection unless profiling justifies it.
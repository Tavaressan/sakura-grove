# M04.6 review: Constellations

Issue #81, blueprint milestone 6 (S2, S3, S5, decision A, D12, D14). Run on 2026-12-15 on branch `feat/81-m04-6-constellations`, with the static export served locally and captured in Chromium (`/usr/bin/chromium`, Vulkan ANGLE). One run each, no network throttling, no phone.

## Result

- **The sky:** 33 tool stars in 11 constellations, one per visible domain (`visibleDomains`), joined by faint lines, with background stars around them. Main tools are larger and brighter stars than supporting ones (D13). Names only, no logos (D14).
- **Pointing and selecting:** hovering or focusing a star's button brightens the star and its constellation's lines; selecting it (click, tap or Enter) opens the panel with the domain, the tool's name, its usage and the links to the case-study sections.
- **The panel is a non-modal dialog** (owner's decision, 2026-12-15): the open panel has `role="dialog"`, named by the tool's heading (`aria-labelledby`), and the focus moves into it when it opens. The focus is not trapped: Tab leaves it. Escape or the panel's Close button closes it and returns the focus to the star. Without the stars, where every panel shows as plain content, no panel is a dialog.
- **One store:** `scene/selectedTool.ts` keeps `selectedTool()` (the open panel, which the reflection in #82 reads) and adds `pointedTool()` and `isToolLit()` for hover and focus.
- **Text and input stay in the HTML:** the scene draws sprites and lines only, and places each `<button>` of the `#constellations` list over its star. The ids (`star-<slug>`, `constellations`) live in one module, `constellations/ids.ts`.
- **Per frame:** each star keeps its button's list item and its last place (rounded px); the style is written only when that place changes. The shared glow texture is marked `dispose={null}`, so a remount never reuses a disposed one, and the ref callbacks of the stars and lines are stable for a layout.
- **Navigation:** `#constellations` is in the menu, after Katawaredoki.
- **No WebGL, no JavaScript or a lost context:** `#constellations` is a plain list of the domains (as headings) and their tools, with every panel's text and links.

## Layout

The open sky at `#constellations` is small: on a desktop it is the gap between the near trees, under the menu and over the far tree line; on a phone, the band between a three-row menu and the hills. A fixed layout in the world cannot fit both, so the stars are laid out per viewport:

1. `scene/starPlaces.ts` finds the open sky on screen as the `#constellations` camera frames it: under the menu (measured), above 6° over the horizon, and within 18° of the view's center (22° on an upright screen).
2. `constellations/skyLayout.ts` lays the constellations out in it as two-row shapes along bands, with the largest square touch target that fits: 44 px, then 40, 36, 32, 28 and 24 (the WCAG 2.2 minimum, SC 2.5.8). No two targets overlap by construction.
3. Each spot is turned back into a point on a sphere around the camera (210 m, beyond the hills), so the stars stay put in the world while the camera travels, and land under their buttons when it rests.

On upright screens the `#constellations` camera now looks a little higher (`narrow` override in `camera/waypoints.ts`: target 1.5 m → 2.5 m higher, horizontal fov floor 40° → 52°). Without it, a 360×640 screen has about 90 px of sky under the menu, too little for 33 targets of 24 px.

## Measurements (Chromium)

| Viewport | Menu bottom | Target | Tool stars | Overlaps | Over the menu | Reachable by `elementFromPoint` |
|---|---|---|---|---|---|---|
| 1440×900 | 64 px | 44 px | 33 | 0 | 0 | 33 |
| 390×844 | 175 px | 32 px | 33 | 0 | 0 | 33 |
| 360×640 | 175 px | 28 px | 33 | 0 | 0 | 33 |

"Reachable" counts the buttons that are the topmost element at their own center, with and without a panel open: the panels stay below the lowest star (`--stars-bottom`).

Paths checked, with reduced motion and with normal motion:

- **Mouse (1440×900):** hover React brightens it and the Front end lines; click Docker opens its panel; click Rust then Escape closes it and leaves the focus on `star-rust`.
- **Keyboard (1440×900):** focus the section, Tab three times: the focus ring and the Languages lines show on Java; Enter opens its panel.
- **Dialog and keyboard (1440×900 and 360×640, reduced and normal motion):** Enter on Java opens a dialog the Chromium accessibility tree (`ariaSnapshot`) exposes as `dialog "Java"`, with its heading, text, links and Close button; the focus is inside it, it has no `aria-modal`, and Tab can leave it. Escape, and then Close, each close it and leave the focus on `star-java`. Click (desktop) or tap (phone) on Docker opens `dialog "Docker"`. The open dialog's constellation lines are lit: the mean brightness of a Languages line goes from 24 to 98 (0–255) with Java open.
- **Tab between stars (1440×900 and 360×640, reduced and normal motion):** from the section, twelve Tabs across the stars leave the scroll position unchanged: the `scrollIntoView()` on focus does not jump.
- **Touch (390×844, 360×640, `hasTouch`):** tapping Kotlin, JUnit and Rust opens their panels.
- **Fallbacks:** without JavaScript (390×844) and without WebGL (`--disable-3d-apis`, 1440×900): 11 domain headings, 33 tools, 47 links, every panel visible, no star button shown. Losing the WebGL context (`WEBGL_lose_context`) shows the same list over the still; restoring it brings the stars and buttons back.

## Tests

- `constellations/skyLayout.test.ts`: every tool fits, no two targets overlap, the targets stay in the sky, they are as large as the room allows, lines join stars of one constellation only, and the layout is stable.
- `scene/starPlaces.test.ts`: at 1440×900, 390×844 and 360×640 (with the measured menu), each star projects through the `#constellations` camera onto its button, above the sky floor, under the menu and with no overlap; a phone draws fewer background stars and every tool star.
- `scene/selectedTool.test.ts`: pointing lights a star without selecting it.
- `scene/characterPlace.test.ts` now also runs at 360×640: the hat and the lake share the frame at night and the hat stays above the introduction.

`npm run validate` passes.

## Captures

| | Desktop 1440×900 | Phone 390×844 | Small phone 360×640 |
|---|---|---|---|
| The sky | [sky-desktop](sky-desktop.jpg) | [sky-phone](sky-phone.jpg) | [sky-small-phone](sky-small-phone.jpg) |
| Pointing | [hover-desktop](hover-desktop.jpg), [focus-desktop](focus-desktop.jpg) | | |
| Panel open | [panel-desktop](panel-desktop.jpg), [panel-keyboard-desktop](panel-keyboard-desktop.jpg) | [panel-phone](panel-phone.jpg) | [panel-small-phone](panel-small-phone.jpg), [panel-keyboard-small-phone](panel-keyboard-small-phone.jpg) |
| Fallback | [no-webgl-desktop](no-webgl-desktop.jpg) | [no-js-phone](no-js-phone.jpg) | |

## Owner's decisions (2026-12-15)

- **The panel is a non-modal dialog** (see Result).
- **The phone camera at `#constellations`** (target y 5.1, horizontal fov floor 52°) is accepted.
- **Targets of 32 px (390×844) and 28 px (360×640)** are accepted.
- **The zigzag shapes** are accepted for now. Refining the constellations' shapes is left to the M04 review (#83) or a new issue.

## Deviations and open points

- **Small targets on phones (accepted):** 32 px at 390×844 and 28 px at 360×640, under the 44 px of the desktop and of the platform guidelines, though above the WCAG 2.2 AA minimum. The sky has no room for more without a shorter menu or a camera that drops the character from the frame.
- **The phone camera looks higher (accepted)** at `#constellations` (see Layout). The hat and the lake stay in frame and above the introduction on both phone sizes; the composition is to be confirmed in the milestone 8 review.
- **The shapes are simple:** each constellation is drawn across two rows. Where the sky is tight (the desktop's 44 px targets and the small phone) they are plain zigzags; with room (390×844) some stars stay on a row and the shapes vary. Refining them is left to the M04 review (#83) or a new issue.
- **A few stars sit near branches:** on phones the right edge of the sky is close to the near tree's branch. The stars there were visible in the captures; the depth test would hide one behind a leaf rather than draw it in front.
- **The background stars** number 900 on a desktop and 300 on a phone. No phone performance figure (milestone 8).

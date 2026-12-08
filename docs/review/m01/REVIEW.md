# M01 review: The First Walk

Issue #6. Reviewed against `docs/design/PROTOTYPE_SPEC.md`, `DESIGN_DIRECTION.md`, `MOTION_SYSTEM.md` and the acceptance criteria in `docs/implementation/M01-THE-FIRST-WALK.md` section 6.

## Build result

| Step | Result |
| --- | --- |
| `npm ci` (Node >= 22) | OK, 0 vulnerabilities |
| `npm run build` (no `BASE_PATH`) | OK. Next.js 16.5.1 (Turbopack), static export, routes `/` and `/_not-found` prerendered |
| `npm run validate` (lint + typecheck + build) | OK, before and after the fixes below |

Preview URL: https://tavaressan.github.io/sakura-grove/ — verificado em 2026-12-08 após ativar o GitHub Pages (origem GitHub Actions). Workflow `pages.yml` run 48163545027: success. Index HTTP 200 (`<title>Vitor Tavares · Sakura Grove</title>`); asset `/sakura-grove/_next/static/chunks/*.js` HTTP 200, confirmando o base path `/sakura-grove`.

## Captures

Captured with headless Chromium (software WebGL via SwiftShader) against `out/` served locally. Scroll states use the native anchors (`#grove`, `#profile`); the page is a 400svh scroll track. WebGL rendered in all non-fallback captures.

| File | Viewport | State |
| --- | --- | --- |
| `desktop-initial.png` | 1440x900 | Arrival (frontal) |
| `desktop-grove.png` | 1440x900 | `#grove` (intermediate, camera following the path) |
| `desktop-profile.png` | 1440x900 | `#profile` (side view) |
| `desktop-reduced-motion-profile.png` | 1440x900 | `#profile` with `prefers-reduced-motion: reduce` |
| `desktop-reduced-motion-grove.png` | 1440x900 | `#grove` with `prefers-reduced-motion: reduce`: the anchor lands on the grove waypoint with the 300svh track |
| `desktop-no-webgl.png` | 1440x900 | WebGL disabled (static fallback, `data-scene="static"`). `#profile` resolves to the same single screen |
| `mobile-initial.png` | 390x844 | Arrival |
| `mobile-grove.png` | 390x844 | `#grove` |
| `mobile-profile.png` | 390x844 | `#profile` |
| `mobile-reduced-motion-initial.png` | 390x844 | Arrival with reduced motion |
| `mobile-no-webgl.png` | 390x844 | WebGL disabled |
| `mobile-nav.png` | 390x844 | Single-row horizontally scrollable navigation (#16) |

Still frames only: no recording was made, so camera easing and feel between waypoints are not evidenced here.

## Deviations

| # | Observation | Class | Action |
| --- | --- | --- | --- |
| 1 | One continuous 3D space: frontal arrival to grove to side/profile view through one camera, no section swaps | IMPLEMENTED | none |
| 2 | Placeholder character (outfit: hat with band, brown blazer, white shirt, dark tie, beige trousers, black shoes), placeholder sakura, primitive trees and path | IMPLEMENTED | none (placeholders are in scope) |
| 3 | Native scroll, no scroll-jacking; anchors are plain in-page destinations | IMPLEMENTED | none |
| 4 | Semantic HTML identity and navigation over the scene; skip link; focusable anchors | IMPLEMENTED | none |
| 5 | No-WebGL fallback: CSS painted background, content and navigation intact, track shortened to one screen | IMPLEMENTED | none |
| 6 | Reduced motion: camera snaps to the waypoint instead of travelling; content and navigation retained | IMPLEMENTED | none |
| 7 | Spec says the frontal composition leaves negative space on the left for the hero copy; in the render the copy overlaps trees (desktop) and the character (mobile) | REINTERPRETED | Placeholder framing; text stays readable via text-shadow. Final framing belongs with the M02 character and place |
| 8 | Mobile hero copy sat over the character's legs with weak contrast | UNINTENTIONAL | Fixed: bottom scrim under 40rem (`globals.css`); recaptured `mobile-initial.png` |
| 9 | `BufferGeometry` of the path ribbon was never disposed | UNINTENTIONAL | Fixed: `useEffect` dispose in `Ground.tsx` |
| 10 | Without `IntersectionObserver` the phase stayed `idle` and `data-scene="static"` was never applied | UNINTENTIONAL | Fixed: phase starts as `failed` when the API is missing (`SceneStage.tsx`), no setState in effect |
| 11 | Mobile uses the same composition with a cheaper quality profile (half vegetation, lower DPR, no antialiasing, lower detail). Real-device cost is unmeasured | IMPLEMENTED | Measuring on devices deferred to M02 |
| 12 | Mobile nav wraps onto two rows with a large gap | DECIDED (owner follows the coordinator's recommendation) | Single row with horizontal scrolling, no burger menu and no JavaScript, visible focus (`globals.css`, under 40rem); see `mobile-nav.png` |
| 13 | Lighting is flat placeholder lighting, no golden hour, no lake, no Tanabata, no dove | IMPLEMENTED (out of scope by design) | Deferred to M02-M05; not a loss |
| 14 | Reduced motion keeps the 400svh scroll track although the camera does not travel | DECIDED (owner follows the coordinator's recommendation) | Track shortened to 300svh (one screen per destination) under `prefers-reduced-motion: reduce`; anchors follow the CSS variable and still land on their waypoints. Motion-allowed behavior unchanged |
| 15 | Pink glow floating in the sky on the profile view: the static fallback layers of `.hero` (sakura glow at 72%/30%, silhouettes, path glow) showed through the transparent canvas | UNINTENTIONAL | Fixed: while the scene is ready, `.hero` keeps only the sky gradient (`.hero:has(.scene-stage[data-ready="true"])`); the full fallback remains before load and under `data-scene="static"`. All captures retaken |

No deviation was classified LOST. Capture-based review cannot assess camera easing quality.

## Epic acceptance criteria (M01 section 6)

### Experience
- [x] Opening view has a clear hero composition with room for HTML identity and navigation (`desktop-initial.png`; see deviation 7 on the left-side negative space).
- [x] Scrolling moves the camera through one continuous environment, frontal to side/profile (initial, grove, profile captures).
- [x] Not separate sections swapping backgrounds (single canvas, single camera).
- [x] Direct navigation to available destinations without forced progression (hash anchors land on the waypoint scroll position).
- [x] No scroll-jacking or mandatory wait (native scroll).

### Runtime and build
- [x] Documented install, dev, build and validation commands (README / package scripts: `dev`, `build`, `lint`, `typecheck`, `validate`, `preview`).
- [x] Clean install and production build succeed (above).
- [x] WebGL isolated to the client (`dynamic(..., { ssr: false })`; build prerenders without it).
- [x] WebGL failure does not blank the page (error boundary, context-loss handling, no-WebGL capture).
- [x] Rendering deferred until near viewport and paused when not visible (IntersectionObserver plus `visibilitychange`; verified by code reading, not by an automated test).
- [x] Previewable independently of the legacy portfolio: local static export verified; deployed at https://tavaressan.github.io/sakura-grove/ with the `/sakura-grove` base path (assets HTTP 200).
- [x] No Vetor runtime, daemon, ThreeEngineAdapter or capability registry.

### Accessibility and resilience
- [x] Essential identity and navigation are semantic HTML.
- [ ] Keyboard reach of all navigation and content: structure supports it (links, focusable anchors, skip link); not exercised with a real keyboard session in this review.
- [x] Reduced motion removes scroll-linked camera travel, retains content and navigation.
- [x] Fallback understandable and usable without WebGL.
- [x] Mobile keeps the narrative and navigation (see deviations 11 and 12).

### Visual validation
- [x] Screenshots exist for opening and side/profile states (no recordings).
- [x] Desktop and mobile reviewed.
- [x] Deviations classified (above).
- [x] No final assets or later-chapter features present (primitive geometry, no lake, Tanabata, dove).

## Limitations

- Headless Chromium with SwiftShader: no real GPU, no frame-rate or mobile performance measurement.
- Still captures only; camera easing between waypoints and the reduced-motion snap were not recorded.
- Real keyboard and screen-reader passes were not performed.

## Deferred to M02

- Real character and place: framing that gives the hero copy actual negative space (deviation 7).
- Mobile scene: measure on real devices, then decide how much simpler the mobile profile should be (deviation 11).
- Mobile navigation pattern (deviation 12).
- Whether reduced motion should use a shorter scroll track (deviation 14).
- Production lighting, lake, Tanabata, dove, golden hour: M02-M05, not started.
- Record a short walkthrough on a real device for camera-feel review.

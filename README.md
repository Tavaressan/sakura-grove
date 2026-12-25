# Sakura Grove

**Vitor Tavares Portfolio · Sakura Grove**

An independent development repository for the next version of Vitor Tavares's portfolio: a continuous, cinematic journey through a grove, built around discoverable engineering work and verifiable evidence.

## Project status

The project is a prototype. **M01 — The First Walk** validated the continuous environment, the camera journey and the resilient web experience; **M02 — Character and Place** added the authored character and the lakeside grove ([review](docs/review/m02/REVIEW.md)); **M03 — Tanabata and Companion** adds the project papers, their case studies and the companion ([plan](docs/implementation/M03-TANABATA-AND-COMPANION.md)).

## Design baseline

The current source of truth is:

- [Design Direction v3](docs/design/DESIGN_DIRECTION.md)
- [Design System v3](docs/design/DESIGN_SYSTEM.md)
- [Motion System v3](docs/design/MOTION_SYSTEM.md)
- [Prototype Specification v0.3](docs/design/PROTOTYPE_SPEC.md)
- [M01 Technical Plan](docs/implementation/M01-THE-FIRST-WALK.md)
- [M02 Technical Plan](docs/implementation/M02-CHARACTER-AND-PLACE.md)

These documents supersede conflicting v2 decisions.

## Technical direction

- Next.js + TypeScript for the application shell, routes, metadata, accessible HTML and fallback.
- Three.js + React Three Fiber + Drei for the browser-based 3D experience.
- Blender for authored assets and composition when needed.
- GLTF/GLB for runtime 3D assets. Blender exports to `assets/source-models/`; `npm run models:optimize` writes the meshopt-compressed GLBs that `public/models/` serves.
- The page's own scroll, which stops at each view of the journey, and a single camera controller.

Exact versions are pinned in `package.json` (`.npmrc` sets `save-exact`) and recorded under [Versions](#versions). The repository is independent from the legacy portfolio repository.

## Principles

- Atmosphere guides discovery; it never replaces engineering evidence.
- Technical claims must be supported by projects and evidence.
- Accessibility, reduced motion, mobile behavior and performance are architectural requirements.
- No fabricated metrics, production status, roles or outcomes.
- One milestone at a time: later chapters stay out of scope until the current one is validated.

## Development

Requires Node.js 22.18 or newer and npm (developed with Node 26.13.1 / npm 11.20.0).

| Task                                       | Command                                                                                                           |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Install (clean, from lockfile)             | `npm ci`                                                                                                          |
| Development server                         | `npm run dev` (http://localhost:3000)                                                                             |
| Lint                                       | `npm run lint`                                                                                                    |
| Typecheck                                  | `npm run typecheck`                                                                                               |
| Production build (static export to `out/`) | `npm run build`                                                                                                   |
| Full validation (lint + typecheck + build) | `npm run validate`                                                                                                |
| Preview the production build               | `npm run preview` (serves `out/`; build without `BASE_PATH`, a subpath build will not resolve assets at the root) |

### Versions

| Package            | Version                                           |
| ------------------ | ------------------------------------------------- |
| next               | 16.5.1                                            |
| react / react-dom  | 19.3.1                                            |
| typescript         | 6.0.3 (eslint-config-next 16.5.1 supports `<6.1`) |
| three              | 0.187.0 (`@types/three` 0.187.0)                  |
| @react-three/fiber | 9.8.2                                             |
| @gltf-transform    | 4.5.1 (core, extensions, functions; dev only)     |
| meshoptimizer      | 1.2.0 (dev only, `npm run models:optimize`)       |
| eslint             | 9.39.5 (+ eslint-config-next 16.5.1)              |

Drei is intentionally not installed; add it only when it materially reduces complexity.

### Preview and deployment

The app is a static export (`output: "export"`), so any static host can serve `out/`. The chosen independent preview target is **GitHub Pages as a project site** of this repository, served at `https://tavaressan.github.io/sakura-grove/`. It does not touch the legacy portfolio or the user-site repository.

- Base path: `next.config.ts` reads `BASE_PATH`. It is empty for local development and builds; the workflow `.github/workflows/pages.yml` sets `BASE_PATH=/sakura-grove`. To check the subpath locally: `BASE_PATH=/sakura-grove npm run build`, then serve `out/` under a `/sakura-grove` directory.
- Enabling the preview requires setting Pages source to "GitHub Actions" in the repository settings (one-time, manual).
- **Cloudflare Pages** (prepared, not published): connect the repository, build command `npm run validate`, output directory `out`, environment variable `SITE_URL` with the whole address and its last slash (for example `https://<project>.pages.dev/`), and no `BASE_PATH`. `SITE_URL` goes into the link previews, the language alternates and the résumé links of the case studies; without it they point to GitHub Pages. `public/_headers` sets the cache of the build's files, and `functions/_middleware.ts` serves the music and the videos in parts, which Pages does not do and Safari needs. After the change of host, remove `.github/workflows/pages.yml`.
- Reference static assets with Next's helpers (or the `BASE_PATH` prefix for raw `public/` URLs) so they resolve under the subpath.

### Scene architecture (bootstrap)

The site is in English at `/` and in Portuguese at `/pt/`: `src/app/(en)` and `src/app/pt` give the same pages a language. The words of the interface are in `src/i18n/texts.ts`, the content in Portuguese in `src/content/content.pt.ts` (keyed by the English phrase: the build fails if one is missing), and Columbina's notes in `src/content/companion/pt.ts`.

`src/app/Home.tsx` is a Server Component with the semantic HTML identity and navigation. `src/components/experience/runtime/SceneStage.tsx` is the client boundary: it dynamically imports the R3F canvas with `ssr: false`, creates it only when the stage is near the viewport and WebGL is available, suspends the render loop (`frameloop="demand"`, with nothing requesting frames) when off-screen or the tab is hidden, and falls back to a still of the opening view (always painted underneath by `globals.css`) on WebGL, context-creation or context-loss failure.

### Quality, reduced motion and resilience

**Quality profiles** (`runtime/quality.ts`), chosen once when the canvas is created. Mobile is selected by a viewport up to 768px wide, a coarse primary pointer, or (when exposed by the browser) 2 or fewer cores or 2 GB or less of device memory. Everything else is desktop.

| | desktop | mobile |
| --- | --- | --- |
| pixel ratio | 1 to 1.5 | 1 to 2 |
| antialiasing | 4 samples, before the post effects | 4 samples, before the post effects |
| post effects (`scene/post/`) | all | without the lens: no soft distance, no trail of the camera |
| petals that rise to the Milky Way (`scene/PetalRiver.tsx`) | 1,500 | 650 |
| shadows | character and sakura | none |
| vegetation | all | thinned per node; some nodes hidden |
| ground and grass (`scene/backdrop/turf.ts`, `grass.ts`) | 1024 px tile, dense | 512 px tile, fewer and wider blades |
| stars in the sky | 3,600 | 1,700 |
| stars in the lake | swaying | still |

The composition and camera journey are identical; only cost changes. New effects must be gated by a profile field. Vegetation is instanced in the environment model, stored in shuffled order, so the mobile profile just draws fewer instances. Measured cost: [M02 review](docs/review/m02/REVIEW.md).

**Post effects** (`scene/post/PostEffects.tsx`): the scene is drawn into a picture, exactly as the screen would get it, and the picture goes through a lens and a film: the glow of what is bright, the shafts of a low sun, the soft distance of the close views, the trail of a moving camera, the colors of the hour, darker edges and a fine grain. `look.ts` says how much of each at every moment. On a device that stays under 54 frames per second, `governor.ts` takes away first the lens and then a quarter of the resolution, and never brings them back in that visit. Paused, the picture holds still. See the [review](docs/review/post-effects/REVIEW.md).

**The stops** (`scroll/JourneyStops.tsx`): one scroll goes to the next view at most, and another goes on. The wheel, the trackpad and the keys pass through `stopGate.ts`; a finger has CSS snap points. A scroll that goes on pushing for almost a second also passes. Links, the scroll bar, Home and End go anywhere, and the page scrolls as any other without the scene, pinched larger than the screen, on screens under 480 px of height, and where the opening text does not fit. When the screen changes size (a phone that turns) the page stays at the same view.

**The night sky** is the real one over São Paulo (23.5° S), looking south, at a local sidereal time of 10 h (about 20:00 on 23 April). Each domain of tools takes a real constellation and each tool one of its stars (`constellations/skyMap.ts`). Positions, magnitudes and colors come from the [Bright Star Catalogue, 5th revised edition](http://tdc-www.harvard.edu/catalogs/bsc5.html), packed by `scripts/sky/build-catalog.mjs`; the lines are those of [d3-celestial](https://github.com/ofrohn/d3-celestial) ([license](scripts/sky/LICENSE-d3-celestial.txt), also served at `/licenses/d3-celestial.txt`). On screens too short for the figures (such as a phone on its side) the tools are a plain list.

**Reduced motion** (`prefers-reduced-motion: reduce`): there is no scroll-linked camera travel and no smoothing. The camera jumps to the waypoint nearest to the scroll position (`snapToWaypoint`), so `#arrival`, `#grove`, `#profile` and `#wishes` each show their composed view, and an in-place change of the preference applies immediately. Smooth scrolling and the stage fade-in are also disabled, and the stars in the lake hold still. Identity, content and navigation are plain HTML and unaffected.

**While the scene loads**: a screen shows the progress of the download, and offers the simple version instead of the wait. A visitor who has seen the scene in the same session and comes to the opening waits over its still, which is the same view, and gets the screen only after 1.5 s; anywhere else (back from a project, a reload) it shows at once, because under it there is only the list of the page. "Back to the grove" is a step back in the history when the visitor came from there, so the browser gives the scene back as it was. Failed or stalled downloads are tried again; when that does not help, it says so. See the [loading screen review](docs/review/m03/loading/REVIEW.md).

**The simple version** (`runtime/version.ts`): the same page without the scene, for whoever prefers it. The last item of the menu, and the button of the loading screen, choose it; the scene stops, its downloads too, and the choice is kept for the visit (`sessionStorage`), in both languages and back from the projects. In the same spot, "Full experience" loads the page again with the scene. The HTML arrives as the simple version (`html[data-scene="static"]`), so it is also what shows without JavaScript; the inline script (`runtime/loadingScript.ts`) takes that off before the first paint for everyone else. See the [review](docs/review/bug-hunt/REVIEW.md).

**Without WebGL** (probe fails, renderer creation throws, or too many context losses): the canvas is never shown, and the still of the opening view stays behind the HTML identity and navigation; how it is made: [scene still review](docs/review/m03/scene-still/REVIEW.md). `html[data-scene="static"]` also shortens the scroll track to one screen, so there is no empty scrolling, and the navigation scrolls away with the page. It is the simple version, without the item in the menu; after a scene that failed, the item tries again. If `IntersectionObserver` is missing, the scene simply never starts.

**Keyboard**: all links have a visible focus ring, there is a skip link, and the in-page destinations are plain `div`s (not landmarks) that show their name as a chip when focused by keyboard. The render loop is `demand` whenever the stage is off-screen or the tab is hidden, and nothing requests frames in that state.

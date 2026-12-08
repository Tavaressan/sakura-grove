# Sakura Grove

**Vitor Tavares Portfolio · Sakura Grove**

An independent development repository for the next version of Vitor Tavares's portfolio: a continuous, cinematic journey through a grove, built around discoverable engineering work and verifiable evidence.

## Project status

The project is in the prototype-planning stage. The first milestone is **M01 — The First Walk**, a focused vertical slice to validate the continuous environment, camera journey, and resilient web experience before producing final assets or later narrative chapters.

## Design baseline

The current source of truth is:

- [Design Direction v3](docs/design/DESIGN_DIRECTION.md)
- [Design System v3](docs/design/DESIGN_SYSTEM.md)
- [Motion System v3](docs/design/MOTION_SYSTEM.md)
- [Prototype Specification v0.3](docs/design/PROTOTYPE_SPEC.md)
- [M01 Technical Plan](docs/implementation/M01-THE-FIRST-WALK.md)

These documents supersede conflicting v2 decisions.

## Technical direction

- Next.js + TypeScript for the application shell, routes, metadata, accessible HTML and fallback.
- Three.js + React Three Fiber + Drei for the browser-based 3D experience.
- Blender for authored assets and composition when needed.
- GLTF/GLB for runtime 3D assets.
- Native scrolling and a single camera controller for the continuous journey.

Exact versions are pinned in `package.json` (`.npmrc` sets `save-exact`) and recorded under [Versions](#versions). The repository is independent from the legacy portfolio repository.

## Principles

- Atmosphere guides discovery; it never replaces engineering evidence.
- Technical claims must be supported by projects and evidence.
- Accessibility, reduced motion, mobile behavior and performance are architectural requirements.
- No fabricated metrics, production status, roles or outcomes.
- The MVP starts with M01 only. Later chapters remain out of scope until the first walk is validated.

## Development

Requires Node.js 22 or newer and npm (developed with Node 26.13.1 / npm 11.20.0).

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
| eslint             | 9.39.5 (+ eslint-config-next 16.5.1)              |

Drei is intentionally not installed; add it only when it materially reduces complexity.

### Preview and deployment

The app is a static export (`output: "export"`), so any static host can serve `out/`. The chosen independent preview target is **GitHub Pages as a project site** of this repository, served at `https://tavaressan.github.io/sakura-grove/`. It does not touch the legacy portfolio or the user-site repository.

- Base path: `next.config.ts` reads `BASE_PATH`. It is empty for local development and builds; the workflow `.github/workflows/pages.yml` sets `BASE_PATH=/sakura-grove`. To check the subpath locally: `BASE_PATH=/sakura-grove npm run build`, then serve `out/` under a `/sakura-grove` directory.
- Enabling the preview requires setting Pages source to "GitHub Actions" in the repository settings (one-time, manual).
- Reference static assets with Next's helpers (or the `BASE_PATH` prefix for raw `public/` URLs) so they resolve under the subpath.

### Scene architecture (bootstrap)

`src/app/page.tsx` is a Server Component with the semantic HTML identity and navigation. `src/components/experience/runtime/SceneStage.tsx` is the client boundary: it dynamically imports the R3F canvas with `ssr: false`, creates it only when the stage is near the viewport and WebGL is available, suspends the render loop (`frameloop="never"`) when off-screen or the tab is hidden, and falls back to the CSS visual (always painted underneath) on WebGL, context-creation or context-loss failure.

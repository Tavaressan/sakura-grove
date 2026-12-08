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

The exact dependency versions and deployment configuration will be established during project bootstrap. The repository is independent from the legacy portfolio repository.

## Principles

- Atmosphere guides discovery; it never replaces engineering evidence.
- Technical claims must be supported by projects and evidence.
- Accessibility, reduced motion, mobile behavior and performance are architectural requirements.
- No fabricated metrics, production status, roles or outcomes.
- The MVP starts with M01 only. Later chapters remain out of scope until the first walk is validated.

## Development

Development instructions will be added with the initial application scaffold.
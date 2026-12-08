# Sakura Grove M01 — The First Walk

**Status:** Ready for implementation  
**Design baseline:** Design Direction v3, Design System v3, Motion System v3, Prototype Specification v0.3  
**Repository:** `Tavaressan/sakura-grove`

## 1. Purpose

M01 validates the core spatial premise of Sakura Grove: the visitor should experience one continuous journey through a grove, not a set of disconnected page sections with decorative backgrounds.

This milestone is a blockout and integration prototype. It is not the production environment and must not expand into later narrative chapters before the camera journey is proven.

## 2. Scope

### Included

- Bootstrap the independent Next.js + TypeScript application.
- Establish the build and deployment baseline for an independently previewable repository.
- A minimal grove blockout with simple terrain, a path, varied placeholder tree silhouettes and a placeholder sakura.
- A placeholder character with a readable frontal composition.
- A client-only Three.js / React Three Fiber scene.
- A camera journey from the initial frontal view toward a side/profile view.
- Native page scrolling as the journey input, mapped to normalized progress and consumed by one camera controller.
- Defined points of interest and pauses, without scroll hijacking or forced waiting.
- Initial responsive quality profiles.
- A useful non-WebGL fallback with ordinary HTML navigation.
- A reduced-motion path that preserves content and direct navigation.

### Explicitly excluded

- Final character likeness, detailed rigging or polished walk cycle.
- Tanabata papers and project interactions.
- Dove and conversational agent.
- Lake, water shader or reflections.
- Day-to-night transition, stars and constellations.
- Audio and interaction sound.
- Final vegetation, custom environment assets or production lighting.
- Any Vetor Three.js adapter or graphics-engine abstraction.

## 3. Repository and runtime baseline

This is a new, independent repository. Do not assume or copy the legacy portfolio's application structure, dependencies, configuration or components without reviewing and explicitly deciding to reuse them.

Establish the application scaffold and record the selected versions/configuration in the repository. The intended stack is:

- Next.js + TypeScript for routing, page structure, metadata, semantic content, navigation and fallback.
- Three.js + React Three Fiber for the browser-based 3D scene; Drei may be used where it materially reduces implementation complexity.
- Blender for authored assets when needed; M01 uses placeholders.
- GLTF/GLB as the runtime asset format when authored assets are introduced.

The project must be independently runnable and previewable. Keep deployment configuration isolated from the legacy repository. If GitHub Pages is selected for previews, account for the repository subpath and configure the base path/assets accordingly. Do not make the future replacement of the user-site repository a prerequisite for local development or M01 validation.

## 4. Runtime architecture

Keep the boundary project-local:

- **Next.js shell:** routing, page structure, metadata, semantic content, navigation and fallback.
- **Client scene boundary:** dynamically loads the R3F scene only in the browser.
- **Scene composition:** owns the R3F Canvas, lights, terrain, placeholder vegetation, sakura and character placeholder.
- **Journey camera:** the single owner of camera transforms and camera progress.
- **Scroll progress source:** reads native scroll position and exposes normalized journey progress. It must not independently animate the camera.
- **Quality profile:** selects desktop/mobile scene complexity and conservative rendering settings.
- **Fallback:** static visual or HTML composition that exposes the same essential content and direct navigation when WebGL is unavailable or reduced-motion behavior calls for a static presentation.

Suggested project-local organization (adapt to the scaffold rather than creating empty abstractions):

```text
src/
  app/
  components/
    experience/
      scene/
        SakuraGroveScene.tsx
        Environment.tsx
        Terrain.tsx
        Vegetation.tsx
        SakuraPlaceholder.tsx
        CharacterPlaceholder.tsx
      camera/
        JourneyCamera.tsx
        useJourneyProgress.ts
      runtime/
        SceneCanvas.tsx
        SceneFallback.tsx
        QualityProfile.ts
```

These names are a proposed starting point, not a requirement to create every file. Keep the first implementation small and follow the chosen repository conventions.

### Rendering lifecycle

- Load the scene through a client-side boundary; do not import WebGL-dependent modules into server components.
- Lazy-load or defer Canvas initialization until the scene is near/inside the viewport.
- Stop or reduce rendering when the experience is not visible.
- Handle WebGL context creation failure and unsupported environments without hiding the page content.
- Keep the fallback and primary navigation usable without JavaScript-dependent 3D behavior.

### Camera and scroll

- Use native document scrolling. Do not hijack wheel/touch input or trap the visitor in a scripted sequence.
- Convert the relevant scroll range into a clamped normalized progress value.
- Make the journey camera the only writer of camera position, orientation and target.
- Interpolate between authored camera waypoints using a controlled easing curve.
- Navigation to a chapter/point of interest must work without requiring the visitor to scroll through every preceding state.
- Avoid adding GSAP/ScrollTrigger in M01 unless a concrete limitation of the native implementation is demonstrated.

## 5. Suggested implementation sequence

1. **Application bootstrap:** create the Next.js + TypeScript scaffold, scripts, lint/typecheck baseline and preview/deployment strategy. Record exact versions and verify a clean build.
2. **Dependency and client boundary:** add the minimal Three.js/R3F dependencies; introduce a client-only scene boundary and fallback.
3. **Blockout scene:** create simple ground/terrain, path, tree silhouettes, sakura placeholder and character placeholder. Establish composition and scale before detail.
4. **Camera journey:** implement frontal and side/profile waypoints, normalized scroll progress, interpolation and points of interest.
5. **Resilience and responsive behavior:** add WebGL failure handling, reduced-motion behavior, mobile quality profile and visibility-aware rendering.
6. **Review loop:** capture desktop and mobile screenshots/recordings, classify deviations from the v3 references, fix and verify.

## 6. Acceptance criteria

### Experience

- [ ] The opening view communicates a clear hero composition with space for HTML identity and navigation.
- [ ] Scrolling moves the camera through one continuous environment from frontal toward side/profile view.
- [ ] The transition does not feel like separate sections swapping backgrounds.
- [ ] The visitor can navigate directly to available page destinations without forced progression.
- [ ] There is no scroll-jacking or mandatory timed wait.

### Runtime and build

- [ ] The application has documented install, development, build and validation commands.
- [ ] A clean install and production build succeed.
- [ ] WebGL-dependent code is isolated to the client.
- [ ] A WebGL initialization failure does not blank the page or remove essential content.
- [ ] Scene rendering is deferred when the scene is not near the viewport and reduced/stopped when not visible.
- [ ] The project can be previewed independently of the legacy portfolio.
- [ ] No Vetor runtime, daemon, ThreeEngineAdapter or new capability registry is required.

### Accessibility and resilience

- [ ] Essential identity and navigation remain semantic HTML.
- [ ] Keyboard users can reach all available navigation and content.
- [ ] Reduced-motion mode removes scroll-linked camera travel and nonessential motion while retaining the content and navigation.
- [ ] The fallback is understandable and usable without WebGL.
- [ ] Mobile preserves the narrative and navigation with simpler scene complexity.

### Visual validation

- [ ] Screenshots/recordings exist for the opening and side/profile states.
- [ ] Desktop and mobile layouts have been reviewed.
- [ ] Deviations are classified as implemented, reinterpreted, lost, unintentional or needing a decision.
- [ ] No unapproved final assets or later-chapter features have slipped into M01.

## 7. Risks and decisions intentionally deferred

- **Scene complexity:** use primitive geometry and restrained foliage counts until the camera path is validated.
- **Camera feel:** tune waypoints and easing from recorded review rather than adding a large motion framework early.
- **Mobile performance:** begin with a deliberately sparse profile; refine only after measuring on representative devices.
- **Asset pipeline:** use placeholders in M01. Blender authoring and GLB validation become relevant when custom assets are introduced.
- **Deployment:** validate the preview URL and base-path behavior independently; do not change the legacy portfolio's publication setup during M01.
- **Final visual fidelity:** this milestone validates spatial continuity, not the finished hand-painted environment or final character likeness.

## 8. Definition of done

M01 is complete when all acceptance criteria above have evidence, the application builds cleanly, the project can be previewed independently, and the visitor can experience the frontal-to-profile journey with or without WebGL and with reduced motion enabled.

The next milestone is M02 — Character and Place. Do not pull M02 work into M01 merely to make the first prototype look finished.
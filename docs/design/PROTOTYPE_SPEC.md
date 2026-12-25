# Prototype Specification v0.3
## Vitor Tavares Portfolio · Sakura Grove

## Objective

Validate the cinematic narrative and its interaction model through small vertical slices before producing the full environment and final character.

The prototype must answer:
1. Does the continuous grove journey feel coherent?
2. Does the character feel recognizably based on the supplied photographs?
3. Does the Tanabata project interaction remain legible?
4. Does the dove introduce the professional agent naturally?
5. Does the transition through golden hour and *katawaredoki* feel meaningful?
6. Are constellation tools discoverable without turning the sky into a dashboard?
7. Does the lake reflection reinforce the interaction?
8. Does the experience remain accessible and performant on mobile and with reduced motion?

## Confirmed Creative Decisions

- Environment: grove inspired by the user's supplied photographs, including sakura, varied trees, natural ground, lake and open sky.
- Character: stylized likeness based on supplied photos.
- Opening outfit: light hat with dark band, brown blazer, white shirt, dark tie, gray trousers and black shoes.
- Katawaredoki pose: lying on his back, looking at the sky.
- Katawaredoki hat: removed and placed beside the character on the grass.
- Narrative order: Arrival → Passage → Wishes → Companion → Constellations (Katawaredoki) → Horizon.
- Asset strategy: hybrid, with custom character/key environment assets and library vegetation where suitable.
- Camera: continuous journey with points of interest and pauses.
- Mobile: simplified 3D scene preserving the same narrative.

## Journey

```text
THE ARRIVAL
Afternoon hero and character
  ↓
THE PASSAGE
Camera travels through the grove
  ↓
THE WISHES
Tanabata papers reveal selected projects
  ↓
THE COMPANION
Dove and professional conversational agent
  ↓
THE CONSTELLATIONS
Golden hour → katawaredoki → stars and lake reflection
  ↓
THE HORIZON
Contact and professional links
```

## Milestone 01 — The First Walk

Build only:
- simple grove environment;
- placeholder sakura tree;
- placeholder character;
- initial frontal camera;
- camera transition toward profile/side view;
- scroll-guided movement;
- initial responsive behavior;
- no-WebGL fallback;
- reduced-motion behavior.

Success criterion: the visitor feels they are moving through one continuous space rather than scrolling through disconnected sections.

## Milestone 02 — Character and Place

- Create or adapt the stylized character from supplied photo references.
- Preserve outfit silhouette and hat details.
- Establish the lake, tree line and grassy rise from the supplied environment references.
- Prototype the character's walking and idle states.
- Prototype the lying pose and hat placement as a separate authored animation.
- Validate proportions and composition before detailed facial rigging.

## Milestone 03 — Tanabata and Companion

- Add a branch with a small number of project papers.
- Test paper sway, focus/turn and activation.
- Open project details in accessible HTML.
- Add dove placeholder and text-based companion interaction.
- Keep voice/TTS out of the MVP.

## Milestone 04 — Katawaredoki and Constellations

- Establish afternoon → golden hour → twilight → night lighting transition.
- Move character to grassy rise overlooking the lake.
- Animate lying on back; place hat beside character.
- Reveal stars gradually after a quiet visual pause.
- Add domain constellations and keyboard/mouse/touch selection.
- Show tool details in HTML overlay with related projects/evidence.
- Add subtle delayed reflection response in the lake.
- Add optional audio layers, disabled by default.

Initial constellation domains:
- Web & UI
- Back-end & Systems
- AI & Agents
- Cloud & Infrastructure
- Embedded & IoT
- Tools & Workflow

Only populate tools and descriptions that are confirmed by portfolio content.

## Milestone 05 — Horizon

- Transition from night scene to contact endpoint.
- Provide GitHub, LinkedIn, email and résumé links.
- Preserve ordinary accessible links.

## Audio Prototype

Test separately:
- afternoon wind/leaves/birds;
- golden-hour transition with receding birds and emerging insects;
- night insects and subtle water;
- star focus and selection cues;
- constellation reveal and panel open/close cues.

Audio is off by default, has a persistent mute/volume control and must not autoplay. Sound effects and ambience/music should be independently adjustable where practical.

## Technical Direction

- Next.js + TypeScript.
- Three.js + React Three Fiber + Drei.
- GLTF/GLB assets.
- GSAP/ScrollTrigger may orchestrate scroll progress and transitions, with a single source of truth for camera transforms.
- HTML/CSS overlays for all readable content and controls.
- Use a controlled lake shader/reflection approximation before considering expensive real-time reflection.

## Performance and Accessibility

- desktop: fuller environment and lighting;
- mobile: simplified geometry, foliage, shadows and particles;
- reduced motion: static/short transitions with all content available;
- no-WebGL fallback: rendered imagery and working navigation;
- keyboard and touch support for all interactive content;
- audio off by default;
- lazy-load assets and avoid continuous expensive rendering outside view.

## Validation Checklist

### Character
- [ ] recognizable stylized likeness;
- [ ] outfit silhouette matches photo references;
- [ ] hat details preserved;
- [ ] lying pose is natural;
- [ ] hat rests beside character in Katawaredoki.

### Environment
- [ ] sakura and varied grove silhouettes;
- [ ] lake and tree line;
- [ ] grassy rise with clear sky view;
- [ ] day-to-night transition.

### Narrative
- [ ] Arrival → Passage → Wishes → Companion → Constellations → Horizon;
- [ ] no forced waiting, and a scroll that stops at the views without holding anyone (MOTION_SYSTEM.md, 2);
- [ ] direct navigation remains available.

### Constellations
- [ ] domain grouping is understandable;
- [ ] focus/hover and keyboard behavior match;
- [ ] touch selection works;
- [ ] tool details connect to real projects/evidence;
- [ ] lake reflection responds subtly;
- [ ] no dashboard or logo-wall aesthetic.

### Audio
- [ ] off by default;
- [ ] mute and volume control;
- [ ] no repetitive hover noise;
- [ ] smooth environmental crossfades;
- [ ] experience works without audio.

### Resilience
- [ ] reduced motion;
- [ ] no-WebGL fallback;
- [ ] responsive mobile version;
- [ ] performance tested on representative hardware.

## Review Loop

```text
BUILD
  ↓
SCREENSHOT / RECORD
  ↓
DETECT
  ↓
CLASSIFY
  ├── IMPLEMENTED
  ├── REINTERPRETED
  ├── LOST
  ├── UNINTENTIONAL
  └── NEEDS DECISION
  ↓
FIX
  ↓
VERIFY
```
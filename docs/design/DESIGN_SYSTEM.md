# Design System v3
## Vitor Tavares Portfolio · Sakura Grove

This version supersedes conflicting v2 visual decisions for the cinematic Sakura Grove experience. The older editorial engineering principles remain valid for the archive and supporting pages; case studies follow section 10.

## 1. Visual Character

Cinematic, hand-crafted, natural and restrained. The grove is the dominant visual surface; interface elements should feel integrated with the world while remaining legible, accessible HTML.

The visual reference is the atmosphere of *Kaze Tachinu / The Wind Rises*, not literal imitation. Avoid generic fantasy UI, game HUDs and dashboard layouts.

## 2. Color Direction

Use the environment's natural colors as the primary palette:
- Forest: deep natural greens
- Moss: muted green
- Sage: softened foliage green
- Sakura: restrained blossom pink
- Paper: warm off-white for tanzaku and content surfaces
- Bark: dark warm brown
- Sunlight: golden-hour amber
- Mist: pale atmospheric neutral
- Night: deep green-black / blue-black

Suggested starting tokens:
```css
--forest: #243D2D;
--moss: #526B48;
--sage: #A9B99B;
--sakura: #F0C4CF;
--paper: #F6EDE2;
--bark: #292723;
--sunlight: #D8A66A;
--mist: #E8E5DD;
--night: #171A17;
```
Treat these as initial tokens to validate against rendered scenes, not immutable values. Green dominates the environment; sakura pink guides attention. Golden light marks the temporal transition.

## 3. Typography

- Display: elegant editorial serif (Cormorant Garamond or equivalent).
- Body/UI: clean sans serif (Inter or equivalent).
- Technical metadata: JetBrains Mono or equivalent.

Typography must remain readable over imagery. Keep primary identity and navigation in HTML, not baked into textures or 3D assets.

## 4. Character and Props

Character: stylized human figure based on supplied photos, with natural human proportions and recognizable hair/face silhouette.

Opening outfit: light hat with dark band, brown blazer, white shirt, dark tie, gray trousers and black shoes.

Katawaredoki prop state: hat removed and resting on the grass beside the character while he lies on his back.

Props:
- tanzaku papers: warm paper surfaces, slight natural movement;
- dove: white, small and expressive, with subtle head/beak motion;
- stars: restrained luminous points and delicate connecting lines;
- lake: subtle reflection, not mirror-perfect;
- foliage: varied silhouettes and natural density.

## 5. Spatial Composition

### Hero
Character and sakura form the main composition. Preserve open negative space for readable HTML identity and navigation.

### Tanabata
Papers must be large enough to identify and interact with. Do not put dense technical text or tiny technology logos directly on the 3D paper. The back of each paper, which it turns to the visitor when revealed, carries its project's own logo, centred and at its own aspect, in its brand colors: shaded by the light, but out of the haze and the paper's glow, never lit by itself. A logo with an opaque background has corners rounded by 20%, as at the top of its project page. A project with no logo has its name there, in the display face, running down the paper (#202).

### Katawaredoki
Three visual planes:
1. foreground: grassy rise and reclining/lying character;
2. middle: lake and surrounding tree line;
3. background: horizon and expansive sky.

The character lies on his back, looking toward the sky. The hat rests beside him. Constellations appear in the sky and are subtly reflected in the lake.

## 6. Constellation Interaction

The sky is the visual canvas, not a skills dashboard.

- Organize tools into a small set of domain constellations.
- Use brighter primary stars for core tools and secondary stars for supporting tools.
- Hover and keyboard focus emphasize a star and its constellation, and show the names of the real constellation and of its tools. At rest only the domains are named, to guide the eye (the owner's choice, for a cleaner screen). The rings tell which stars are tools.
- Click/tap opens an accessible HTML detail panel.
- The panel includes tool name/logo, concise practical usage and related project/evidence links.
- Selected constellation lines brighten; the lake reflection responds subtly after the sky.
- Never make hover the only way to discover or activate information.

Suggested domains: Web & UI; Back-end & Systems; AI & Agents; Cloud & Infrastructure; Embedded & IoT; Tools & Workflow.

## 7. Audio Controls

Provide a persistent, clearly labeled sound control with:
- enable/disable;
- volume;
- optional separate ambience/music and interaction-effect controls.

Audio is off by default. Do not autoplay sound. Interaction audio must be subtle and rate-limited, especially hover/focus sounds.

## 8. Accessibility

- semantic HTML for all text and controls;
- keyboard navigation and visible focus;
- touch support;
- sufficient contrast over scene backgrounds;
- no information conveyed only by color, sound or motion;
- captions/text equivalents for meaningful audio information;
- reduced-motion mode;
- usable experience without WebGL and without audio;
- direct links to projects and tools remain available.

## 9. Performance

- lazy-load scene assets;
- compressed GLB and textures;
- LOD for foliage and character;
- limit real-time shadows, particles and transparent layers;
- avoid expensive full-scene reflections; use a controlled lake shader/reflection approximation;
- mobile uses simplified geometry, lighting and effects;
- provide static/rendered fallback and direct navigation;
- do not run expensive WebGL work when the scene is not visible.

## 10. Supporting Editorial Pages

Case studies, Archive and Workbench stay on paper: `--paper` background, `--bark` text, `--forest` links, the display serif for headings and the body sans for text. The cinematic homepage does not justify turning every secondary page into a 3D environment. Since #199 a case study reads as a visual page with little running text (`src/components/case-study/`):

- **Header:** the project's logo, when it has one, at the left of the name (`logo` in the content), with corners rounded by 20% when its file has an opaque background (`opaqueBackground`), then the one-liner. The summary is three chips with an icon each (role, technologies, status). The primary source is a filled `--forest` button with an icon (a repository, a site); a private one is a quiet outlined pill with a lock, never a link.
- **At a glance:** three or four highlights, each an icon in a pale sakura circle, a short display-serif lead and one sentence. They retell facts the page already states, with the same evidence. With a video, the video stands at the left at the screen's height and the highlights at its right; on phones the video runs edge to edge and the highlights follow. Without a video the highlights run as a band of columns under the header, the icon above the text.
- **Images:** two or more in a carousel of native CSS scroll-snap, about one and a half slides per screen, each no taller than the screen and never wider than its file, with arrows and 24 px dots once the script runs. Without JavaScript it stays a horizontal strip. A single image stands alone, centred.
- **Sections:** every section open, a small icon in its heading, each item a short bold lead and its sentence, with the evidence links after it. The stack is chips.
- **Chips:** sage at 28% over the paper with a moss outline; bark text on them stays above 11:1.
- **Icons:** Lucide (ISC), inlined as SVG with `aria-hidden`; the text beside an icon always says what it shows. No icon font and no fetch at runtime.
- **Motion:** only the carousel moves, and only when asked; with reduced motion it jumps.

Chips and soft rounded shapes are allowed here; heavy shadows, gradients, glass panels and dashboard tiles are not.

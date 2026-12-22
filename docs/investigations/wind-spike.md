# Wind for the clothes, the papers and falling petals

Issue [#157](https://github.com/Tavaressan/sakura-grove/issues/157). Investigated on 2026-12-22 against `main` at `f873a89`. Nothing in `src/` changed. The prototype is [prototype.patch](wind-spike/prototype.patch), and [build_wind.sh](wind-spike/build_wind.sh) applies and builds it.

**Recommendation:** build the shared wind and the papers first, then the falling petals, then the grass and the far crowns. Leave the clothes for last, or leave them out. In the prototype, everything together costs 2.9 KB of gzipped JavaScript, one draw call and no new files. Its GPU time per frame was within this computer's run-to-run noise in every view. The petals add the most to the scene. The clothes add the least: at the journey's camera distances, a believable flap of the blazer is 1 to 4 pixels on desktop and about 1 on a phone. That ranking is a judgment from the frames below, not a measurement.

**Decisions for the owner:** (1) when motion is paused, do the falling petals freeze in the air (the prototype) or disappear; (2) the wind's direction, which sets where motion can be seen at all (see [The shared wind](#the-shared-wind)); (3) whether the clothes are worth an issue at all.

## Question

1. One wind (direction, strength, gusts) for everything, tied to time or to the scroll, that respects Pause motion (#133) and reduced motion.
2. The clothes: baked clips, runtime spring bones, vertex-shader sway or cloth simulation. Quality, cost and fit with three.js and React Three Fiber. A prototype of the cheapest option that looks right.
3. The papers: make today's sway wind-driven, consistent with the cords and the reveal turn, with the HTML links still aligned.
4. Falling petals over most of the journey: where the petals are today, how to instance them on the GPU, density per view, how they read on a phone, cost, whether they drift with the same wind, and a petal crossing the screen as a cut.
5. Optional: a light vertex sway for the crowns and the grass.
6. Frame strips or videos at 1440×900 and 390×844, GPU time and bytes for each part, and an order of work.

## What is there today

- **Papers** (`scene/Tanabata.tsx`, `sway`): each paper swings on its cord by up to `SWING` = 0.045 rad and turns around it by up to `TURN` = 0.12 rad. The pose is a sum of sines of the clock and the paper's index. With motion paused, the papers hang at rest. The revealed paper calms and turns to face the visitor (`turn`). Each link is placed over its sheet **where the sheet hangs at rest** (`placeLink` uses the node's position and ignores its rotation), so a paper swings around its link.
- **Petals**: no petal falls today. There are two kinds of petal. `Sakura_FallenPetals` are 260 instanced diamonds lying on the ground around the hero sakura (`build_grove.py`, `petal()`), and the mobile profile hides them (`quality.ts`). The loading screen also draws a flower of SVG petals (`runtime/LoadingScreen.tsx`).
- **Character**: one skinned `Body` with 55 bones and four clips (`assets/blender/character/README.md`). The garments are part of the skin, weighted by position (`rig.py`, `torso`, `trousers`). The blazer is single-breasted and fastened at its middle button (z = 0.975 m in Blender's axes), so it can only open below that, where its skirts reach the hem at 0.795 m. The tie ends at 1.15 m, under the fastened blazer, and shows only in the V between 1.165 m and 1.465 m. It cannot fly. The hat band has a flat bow with no loose ends (`build_hat`), so there is no ribbon to move.
- **Pause motion**: `runtime/motion.ts`. The water's glitter (`dusk.ts`) already uses the pattern the prototype follows: a module clock that only advances while motion plays, so a held view draws the same frame.
- **Earlier evidence**: the sakura evaluation found that "a few lines in the blossom's vertex shader moved the clusters … at the same draw calls and triangles", and that Sapling's own wind leaves Blender as 396 bones and 27.4 MB for one tree ([sakura-tree-evaluation.md](../implementation/evidence/sakura-tree-evaluation.md)).

## What the prototype does

Without `?wind=` in the address the page is today's: 10 of 10 views were byte-identical to a build of `main` (see [Nothing else changes](#nothing-else-changes)). `?wind=all` turns on every part. A list such as `?wind=papers,petals` turns on some of them.

### The shared wind

`scene/wind.ts` (new):

- **One clock**, `windTime`. It advances with the frame time while motion plays and stops while it is paused. Everything that reads it holds its pose, as the water does. For the captures, `window.__windT` sets the clock directly, so every frame is reproducible.
- **Direction**: almost +X in the world. **Strength** follows the time of day (`atTimeOfDay`): 0.6 in the afternoon, 1.0 at the golden hour, 0.35 at night. That follows the design direction ("Golden hour/twilight: … wind becomes more present", [DESIGN_DIRECTION.md](../design/DESIGN_DIRECTION.md)).
- **Gusts**: `gustAt(time, x, z)`, between 0 and 1. It is two slow sines that travel along the wind at 2.5 m/s, so a gust reaches upwind things first and crosses the branch paper by paper. The same function exists in JS, for the papers, and in GLSL, for the shaders.
- It is tied to **time**, not to the scroll. The scroll already moves the camera, the light and the character. A wind tied to the scroll would stop whenever the visitor stops reading.

**The direction decides what can be seen** (a measured finding, not an opinion). The first direction, from the lake toward the grove, blew straight toward the camera at the profile. There the blazer moved and the frames did not change: a displacement along the line of sight is invisible. Near +X, the wind blows toward his front and right. That crosses the screen at the opening (camera behind him) and at the profile (camera at his right). At the wishes and at Katawaredoki, which look toward −Z, it blows sideways across the view.

### Papers

`windSway` in `Tanabata.tsx`. The gust pushes each paper downwind as a steady lean, and a swing rides on top of it with the phase of the gust's arrival at that paper. The lean is a rotation around (−wind.z, 0, wind.x), which moves the lower edge downwind. The turn around the cord scales with the gust. The peak never goes past today's `SWING` and `TURN`.

The cord is part of the paper's node (the sheet is "at the end of the cord", `build_tanabata.py`), so the cord and the sheet still move as one rigid piece, as they do today. `turn()` is unchanged and runs after the sway, so the revealed paper still calms and turns.

**Links** stay where they are today, at the rest pose. The prototype measured how far the lower middle of each sheet drifts from that point, in CSS pixels, at the wishes view (`?probe`). Today's figures come from 24 s of real time; the wind's from 24 s of wind time in steps of 0.1 s:

| | Today, maximum | Wind, afternoon strength, maximum |
|---|---:|---:|
| Desktop 1440×900 | 13.1 px | 7.5 px |
| Phone 390×844 | 19.8 px | 11.3 px |

At the golden hour's strength (1.0 instead of 0.6) the lean scales by about 1.7, which is about today's figure. The papers are only seen in the afternoon. The averages are not comparable, because the wind's run includes the held frames before the steps began. If a stronger wind is ever wanted at the papers, place the link at the **calm lean**: the pose for the current strength without the swing. The lean changes only with the time of day, so the link would still be rewritten only when it moves, as it is today.

### Falling petals

`scene/Petals.tsx` (new): one `InstancedBufferGeometry` with the fallen petal's diamond (2 triangles) and a random `seed` per instance, under one `MeshStandardMaterial` changed through `onBeforeCompile`. That is one draw call.

- **All on the GPU.** A petal's position is a function of its seed and the wind clock only. It falls at 0.32 to 0.55 m/s and drifts with the integral of the slow part of `gustAt`. It flutters sideways and spins about its own random axis. Nothing is written per frame on the CPU except the uniforms.
- **Everywhere on the journey with one fixed count.** The petals live in a 10×6×10 m box centred 3.5 m ahead of the camera. A petal that leaves the box comes back in on the other side (`mod`), and it fades at the box's walls, so the density is the same in every view. Petals within 0.35 to 0.9 m of the camera shrink to nothing, so none can fill the screen.
- **Density**: 700 petals on desktop and 300 on phones (`PETAL_COUNT`). The share drawn drops to 0.8 at the golden hour and to 0.2 at night (`presence`), so the stars are not competing with them.
- **Size**: 2.8 cm, about twice a real petal. At real size they were invisible specks at 4 m. That was seen in a first capture that was not kept.

How they read ([desktop strip](wind-spike/strip-character-desktop.jpg), [phone strips](wind-spike/strip-arrival-phone.jpg), [videos](#evidence)):

- **Afternoon, desktop:** sparse pale flecks crossing the sky, the blazer and the path. They read as petals against the dark (blazer, shade, trunk) and nearly vanish against the bright crown. This fits the motion system's "sparse blossom movement" ([MOTION_SYSTEM.md](../design/MOTION_SYSTEM.md)).
- **Phone:** the same flecks at about a third of the size, mostly legible against the path and the grass. 300 petals is not crowded.
- **Katawaredoki, both screens ([desktop](wind-spike/strip-katawaredoki-desktop.jpg), [phone](wind-spike/strip-katawaredoki-phone.jpg)):** against the sunset the lit petals turn into **dark specks, like gnats**. They are lit from behind and the material has no translucency. A production version needs a back-light term: a petal is thin, so it should glow toward the sun's colour when seen against it. Another way is to draw almost none here. This is the prototype's clearest visual flaw.
- **Same wind:** yes. They drift at the speed of the gusts that move the papers and the grass. Seen together in the videos, the shared direction reads as one breeze. That is a judgment.

**Pause and reduced motion:** the clock stops, so the petals stop in the air. Two captures of the opening with reduced motion, 2.5 s and 6 s after loading, were byte-identical on desktop and on phone. The motion system says "stop petals and nonessential environmental motion" ([MOTION_SYSTEM.md](../design/MOTION_SYSTEM.md) §8). Frozen petals satisfy "stop". Hiding them while paused (`presence = 0`) is just as cheap. That is decision (1) above.

**A petal crossing the screen as a cut.** The review that proposed it was not found in the repository, in #133, #143 or #156, or in issue comments, so this is the issue's own wording, interpreted here. One large petal, a few times the others' size, sweeps across the near plane in a fraction of a second, between two views. It would be driven by **scroll progress**, not by the wind clock, so it happens exactly where it is placed. The natural place is the travel from the profile to the wishes, where the camera already passes through the crown ([m05-3 review](../review/m05-3/REVIEW.md)). In the shader it is one more instance with its own path. With reduced motion the camera jumps between views, so there is no travel and no cut. **It was not prototyped.**

### Clothes

The prototype is the cheapest option: **vertex-shader sway after skinning**. In `Character.tsx`, a clone of the `character-cloth` material adds a displacement right after three's `#include <skinning_vertex>`, in the character's own axes:

- **Blazer skirts:** weight 0 at 1.0 m, rising to 1 at the hem (0.80 m, squared). The skirts move downwind by up to 5 cm × strength × gust, with a slight lift and a fast flutter of 0.5 cm.
- **Trouser legs below the knee:** up to 0.8 cm on the downwind side (`dot(normal, wind)`).
- **Mask:** the rest position plus the vertex colour. Warm brown is the blazer and cool grey is the trousers (`BLAZER` and `TROUSERS` in `build_character.py`).
- **Lying down:** amplitude × 0.3, since the cloth is on the ground.

What the frames show ([desktop strip](wind-spike/strip-character-desktop.jpg), [hem zoom, 8 frames over 2 s](wind-spike/strip-clothes-zoom.jpg)):

- **Scale.** At the profile he is 4.4 m from the camera with a 40° field of view, so 1 cm is 2.8 px. At the opening, 1 cm is 2.4 px. On a phone at the opening, 1 cm is about 1.4 CSS px. In the afternoon wind the hem moves 0.5 to 1.6 cm: **1 to 4 px on desktop, barely one on a phone.** The idle clip's own sway is larger than that. More amplitude would read, but a fastened wool blazer that flaps 10 cm in a breeze no longer looks like wool. That is a judgment.
- **The colour mask tears the hem.** In the zoom, frames 2 to 5 show a notch at the lower right of the skirt. The outer shell, the lining (`lining=` in `build_blazer`), the trim and the trouser seat do not share one colour, so neighbouring vertices get different weights and pull apart. A production version needs a **weight stored in the model**: a custom vertex attribute `_WIND`, computed in `rig.py` as the skin weights already are (functions of rest position, equal where garments overlap). glTF 2.0 allows application-specific attributes that start with an underscore ([spec](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html#meshes), "Attribute semantics that start with an underscore, e.g., `_TEMPERATURE`"). Blender 5.3's exporter keeps them when `export_attributes` is on (`io_scene_gltf2/blender/exp/primitive_extract.py`: "keep only custom attributes (starting with _ or KHR_)"). three's `GLTFLoader` exposes them in lower case (`attributeName.toLowerCase()`, r187). The cloth primitive has 11,362 vertices, so one byte each, padded to 4, is at most 45 KB raw and mostly zeros. That was not built or measured.
- **Shadows:** the shadow pass uses three's depth material without the displacement, so the shadow lags the cloth by the same 1 to 2 cm. That is invisible at these sizes (inference).

The options, compared:

| Option | Quality | Cost | Fits here? |
|---|---|---|---|
| **Baked into the clips** (`animation.py`) | Good shapes, authored by hand | New skirt bones in `rig.py`, weights, keys in all four clips, GLB re-export | Poorly. The flap would loop with the clip instead of following the shared wind and its gusts. Pause would hold it like any pose |
| **Spring bones at runtime** | The best motion: lag and overshoot from his own movement | New bones and weights as above, plus a solver each frame. [VRMC_springBone-1.0](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_springBone-1.0/README.md) defines stiffness, `gravityPower`, `gravityDir`, `dragForce` and colliders. Its only external force is gravity, so wind would be a gravity direction swung by the gust (inference). [`@pixiv/three-vrm-springbone`](https://www.npmjs.com/package/@pixiv/three-vrm-springbone) 3.7.0 is MIT, peer `three >= 0.137`, 588 KB unpacked (npm, 2026-12-22). Whether it runs on a non-VRM skeleton was not checked | Only if he ever walks or turns on screen. Today he moves only out of frame, so there is little momentum to show |
| **Vertex shader** (prototype) | Rigid flap, no lag behind his motion. Fine at these sizes | GPU within noise. About 1 KB of shader source. Needs `_WIND` in the model | Yes. Same wind and same clock as the rest |
| **Cloth simulation** | The most natural, up close | A separate cloth mesh, collisions with the legs, and a physics engine (`physics_ammo_cloth`) or WebGPU compute (`webgpu_compute_cloth`), both in three r187's examples. The project renders with WebGL. Not measured | No. Its cost buys detail that is 1 to 4 px tall here (inference) |

### Foliage (optional)

In `Environment.tsx`, clones of the materials of chosen instanced nodes replace `#include <project_vertex>`. The instance moves in world space along the wind, in proportion to its gust:

- Grass, reeds and bushes bend by height² (main bending as in [GPU Gems 3, ch. 16](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis), Tiago Sousa, Crytek), with tips moving 2 to 10 cm.
- The far tree-line crowns move 12 to 15 cm at the top.
- The near leaves move as rigid clumps of 2.5 cm.
- The sakura's light flowers move as rigid units of 4 to 6 mm.

The stalked flowers (`_Stalked`, #143) and their stalks stay still, because a flower moving off its stalk would show at the close-ups. For the same reason the blossoms are kept to millimetres: they hang on branches that do not move, including the one under his raised finger. Swaying branches would need the wood to move with them, as Sapling's skeleton did, at the cost the sakura evaluation measured.

In the videos the grass and the far crowns read as a breeze. The blossoms' movement can hardly be seen (judgment).

## Evidence

All captures are from the static build in headless Brave (Chrome/159.0.8154.59), over CDP on port 9357, with the build served on port 3157. Each was taken only after `.scene-stage[data-ready="true"]`, with the tab visible. The page's text is hidden in the strips and videos. Phones are emulated (390×844 at DPR 2, touch). No real phone was used.

- **Videos**, 2 s per view at 24 fps, opening → profile → wishes → Katawaredoki, wind clock stepped 1/24 s per frame: [desktop](wind-spike/wind-desktop.mp4) (1.7 MB), [phone](wind-spike/wind-phone.mp4) (0.8 MB). The character's idle runs in real time, not on the wind clock.
- **Strips** (today, then the wind at t = 3.0, 3.67 and 4.33 s): [opening and profile, desktop](wind-spike/strip-character-desktop.jpg), [hem zoom](wind-spike/strip-clothes-zoom.jpg), [wishes, desktop](wind-spike/strip-wishes-desktop.jpg), [Katawaredoki, desktop](wind-spike/strip-katawaredoki-desktop.jpg), phone: [opening](wind-spike/strip-arrival-phone.jpg), [profile](wind-spike/strip-profile-phone.jpg), [wishes](wind-spike/strip-wishes-phone.jpg), [Katawaredoki](wind-spike/strip-katawaredoki-phone.jpg).
- **Scripts:** [frames.mjs](wind-spike/frames.mjs) (frames with the wind clock set, and the paper probe) and [measure.mjs](wind-spike/measure.mjs) (draw calls, triangles and GPU time, adapted from the #124 spike). Raw timings: [gpu.json](wind-spike/gpu.json).

### Nothing else changes

- **Without `?wind`**, the prototype build and a build of `main` gave byte-identical captures of `arrival`, `profile`, `wishes`, `katawaredoki` and `constellations`, on desktop and phone, with reduced motion (10 of 10 pairs).
- **Paused** (reduced motion, `?wind=all`): captures 2.5 s and 6 s after loading were byte-identical, on desktop and on phone.
- With the patch applied, `npm run lint`, `npm run typecheck` and `npm test` (155 tests) pass, and `npm run build` succeeds. No test was edited.

### Cost

**Bytes.** The page's JavaScript, all 14 chunks, grows by 8,012 B (2,853 B with gzip -9). That covers all four parts plus the probe. There are no new models, textures or dependencies. A production clothes part would add `_WIND` to the character GLB (above, not measured).

**GPU time per frame**, in ms. Medians of 3 runs of 2.5 s each, measured with `EXT_disjoint_timer_query_webgl2`, motion on (the wind running), view held. Measured on this computer's GPU, phones included (emulation changes the size, not the GPU):

| View | Today | Papers | Petals | Clothes | Foliage | All | Draw calls, today / all |
|---|---:|---:|---:|---:|---:|---:|---|
| Opening, desktop | 4.25 | 4.10 | 4.27 | 4.50 | 4.13 | 4.29 | 51 / 52 |
| Profile, desktop | 4.44 | 4.42 | 4.55 | 4.64 | 4.43 | 4.47 | 46–47 / 47 |
| Wishes, desktop | 3.36 | 3.57 | 3.39 | 3.38 | 3.32 | 3.33 | 44 / 45 |
| Katawaredoki, desktop | 2.64 | 2.70 | 2.53 | 2.50 | 2.68 | 2.67 | 33 / 34 |
| Opening, phone | 2.44 | 2.64 | 2.85 | 2.82 | 2.67 | 2.52 | 34 / 35 |
| Profile, phone | 2.46 | 2.42 | 2.47 | 2.53 | 2.56 | 2.49 | 27 / 28 |
| Wishes, phone | 1.83 | 1.93 | 1.94 | 1.79 | 1.80 | 1.76 | 30 / 31 |
| Katawaredoki, phone | 1.04 | 1.08 | 1.07 | 1.07 | 1.02 | 1.03 | 21 / 22 |

The three runs of one case differ by up to 0.3 ms, and by 1.8 ms in one outlier ("clothes", opening, desktop: 6.02 / 4.50 / 4.19). "All" is within 0.08 ms of today in every view, which is inside that noise. The petals add 1 draw call and 1,400 triangles on desktop (600 on phones). The other parts add nothing that was counted. **Read this as "not measurable here", not as zero.** The petals' cost grows with overdraw when many come close. A real phone's GPU was not measured.

## Options evaluated

| Part | Options | Chosen for the prototype | Why |
|---|---|---|---|
| Wind | Tied to the scroll; tied to time; both | Time, with strength by time of day (from the scroll) | Moves while the visitor reads; the time of day already comes from the scroll |
| Papers | Today's sines; the shared wind | The shared wind, capped at today's maxima | One breeze across the scene; links drift less than today |
| Petals | CPU particles; instanced on the GPU; `Points` sprites | Instanced quads on the GPU | One draw call, real 3D spin and light; `Points` cannot turn edge-on |
| Clothes | Clips; spring bones; vertex shader; cloth simulation | Vertex shader | Cheapest; see the table above |
| Foliage | Vertex shader; skeletal (Sapling) | Vertex shader | Same draw calls; the skeleton costs 27.4 MB per tree (sakura evaluation) |

## Recommendation and order of work

1. **Shared wind and papers.** `wind.ts` and the papers' `windSway`, with the link alignment test kept (links at rest; or at the calm lean if the wind there gets stronger). It is the smallest change and it sets the wind every later part reads. Settle the wind direction (decision 2) here.
2. **Falling petals.** The biggest atmospheric gain for one draw call. Before production: a back-light term so they glow instead of darkening against the sunset; decide freeze or hide on pause (decision 1); keep 700/300 or tune by eye on a real phone; gate it by a field in `quality.ts`, as the profile file requires for new effects. Optionally, later, the authored cut petal on the profile → wishes travel.
3. **Grass, reeds and far crowns.** Cheap and readable. Keep the blossoms still or at millimetres, and leave the stalked flowers alone.
4. **Clothes, if at all.** Vertex shader with a baked `_WIND` weight from `rig.py`, not the colour mask. Spring bones only if he ever moves on screen. No cloth simulation.

## Not verified

- A real phone: frame rate, heat, and how the petals read on a real screen.
- GPU differences smaller than about 0.3 ms: the noise here is larger.
- The cut petal (not built); `_WIND` in the GLB (not built); spring bones on this rig (not tried); whether `three-vrm-springbone` works without a VRM model.
- The wind at the golden hour's strength on the papers: estimated by scaling (about ×1.7), not captured at the wishes, which are only seen in the afternoon.
- Where the "petal as a cut" idea came from: not found in the repository or the issues.

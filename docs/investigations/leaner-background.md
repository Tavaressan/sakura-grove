Recommendation: choose B as the next design prototype; it keeps a layered lakeside backdrop while cutting repeated vegetation.
Keep the character, hero sakura and blossoms, Tanabata branch and papers, and Columbina at current quality.
A is not the best tested balance: desktop draw calls nearly double, with little mobile triangle saving.
C leaves too much empty sky and shore; add a distant tree silhouette before considering it.
Do not ship a variant until a real-phone performance check and an art review.

## Option comparison
| Variant | Desktop avg T/calls | Mobile avg T/calls | GLB bytes raw/gzip | Arrival RAF ms median/p95 desktop; mobile |
|---|---:|---:|---:|---:|
| Current | 485,414 / 42.4 | 168,843 / 28.4 | 1,551,152 / 937,853 | 3.5/6.8; 0.8/0.9 |
| A: spatial split + progress gates | 383,630 / 83.4 | 165,530 / 40.0 | 1,483,424 / 921,003 | 0.6/4.1; 0.8/1.1 |
| B: reduced near vegetation | 354,578 / 31.6 | 146,326 / 22.2 | 1,323,008 / 813,239 | 0.4/0.7; 0.7/0.8 |
| C: minimum scene | 233,287 / 26.0 | 124,603 / 17.4 | 1,034,148 / 649,043 | 0.4/0.5; 0.7/1.5 |

## Role by view
| View | Essential | Composition support | Hide here / dispensable |
|---|---|---|---|
| Arrival | Character, `Sakura_Hero_*`, ground, sky | Lake, tree line, low branch | Stones, reeds and rail are tiny; test removal visually |
| Grove | Character, `Sakura_Hero_*`, ground, sky | Lake, `Sakura_Grove_*`, low branch, tree line | Stones; small grass detail can be reduced |
| Profile | Character, `Sakura_Hero_*`, ground, sky | Lake, `Trees_Overhang_Wood`, tree line | Stones, rail and far grass detail |
| Wishes | Tanabata branch/papers, lake and sky | Ground and distant tree line | Hero sakura and near foliage are off-frame |
| Companion | Columbina and branch/papers, lake and sky | Ground and distant tree line | Hero sakura, rail and most near foliage are off-frame |

## Current inventory, desktop 1440x900
Each view cell is rendered triangles / main-camera calls / visible screen percent; bytes are attributed GLB mesh-buffer bytes.
| Node | Bytes | Arrival T/C/% | Grove T/C/% | Profile T/C/% | Wishes T/C/% | Companion T/C/% |
|---|---:|---:|---:|---:|---:|---:|
| `Horizon_Hills` | 50,688 | 1,680/1/0.15 | 1,680/1/0.11 | 1,680/1/0.10 | 1,680/1/0.29 | 1,680/1/0.69 |
| `Horizon_Sky` | 185,280 | 8,208/1/21.22 | 8,208/1/17.75 | 8,208/1/14.75 | 8,208/1/19.38 | 8,208/1/25.73 |
| `Lake_Water` | 117,480 | 5,148/1/5.96 | 5,148/1/5.05 | 5,148/1/4.80 | 5,148/1/32.78 | 5,148/1/30.88 |
| `Sakura_FallenPetals` | 13,660 | 520/1/0.16 | 520/1/0.14 | 520/1/0.18 | 520/1/0.00 | 520/1/0.00 |
| `Sakura_Grove_Blossoms` | 32,992 | 21,096/1/1.05 | 21,096/1/1.89 | 21,096/1/1.12 | 21,096/1/0.00 | 21,096/1/0.00 |
| `Sakura_Grove_Wood` | 39,000 | 9,216/1/0.70 | 9,216/1/1.31 | 9,216/1/0.47 | 9,216/1/0.00 | 9,216/1/0.00 |
| `Sakura_Hero_Blossoms` | 30,428 | 31,936/1/7.49 | 31,936/1/8.36 | 31,936/1/2.03 | 31,936/1/0.00 | 31,936/1/0.00 |
| `Sakura_Hero_Wood` | 121,052 | 4,842/1/5.33 | 4,842/1/5.04 | 4,842/1/9.74 | 4,842/1/0.00 | 4,842/1/0.00 |
| `Sakura_LowBranch_Blossoms` | 7,548 | 3,776/1/0.80 | 3,776/1/0.68 | 3,776/1/1.00 | 0/0/0.00 | 0/0/0.00 |
| `Sakura_LowBranch_Wood` | 18,456 | 756/1/0.28 | 756/1/0.29 | 756/1/0.79 | 0/0/0.00 | 0/0/0.00 |
| `Shore_Rail` | 6,336 | 192/1/0.19 | 192/1/0.29 | 192/1/0.34 | 0/0/0.00 | 0/0/0.00 |
| `Terrain_Ground` | 345,268 | 15,278/1/31.60 | 15,278/1/28.59 | 15,278/1/30.42 | 15,278/1/5.76 | 15,278/1/5.91 |
| `Terrain_Stones` | 4,144 | 1,400/1/0.03 | 1,400/1/0.03 | 1,400/1/0.04 | 1,400/1/0.00 | 1,400/1/0.00 |
| `TreeLine_Araucaria` | 162,176 | 13,472/1/0.82 | 13,472/1/3.07 | 13,472/1/1.93 | 13,472/1/0.84 | 13,472/1/2.41 |
| `TreeLine_Round` | 32,980 | 65,824/1/3.02 | 65,824/1/4.28 | 65,824/1/5.47 | 65,824/1/6.77 | 65,824/1/6.86 |
| `TreeLine_Spreading` | 32,276 | 22,792/1/1.72 | 22,792/1/1.48 | 22,792/1/2.05 | 22,792/1/3.89 | 22,792/1/2.66 |
| `TreeLine_Tall` | 28,352 | 17,408/1/1.26 | 17,408/1/1.22 | 17,408/1/1.06 | 17,408/1/1.41 | 17,408/1/1.15 |
| `Trees_Near_Leaves` | 22,984 | 31,680/1/2.33 | 31,680/1/2.93 | 31,680/1/5.25 | 31,680/1/0.00 | 31,680/1/0.00 |
| `Trees_Open_Wood` | 43,258 | 5,151/1/0.20 | 5,151/1/0.00 | 5,151/1/0.00 | 5,151/1/0.00 | 5,151/1/0.00 |
| `Trees_Overhang_Wood` | 49,320 | 1,964/1/0.02 | 1,964/1/0.09 | 1,964/1/3.06 | 0/0/0.01 | 0/0/0.00 |
| `Grass_Short` | 124,148 | 33,040/1/1.04 | 33,040/1/1.01 | 33,040/1/1.42 | 33,040/1/0.23 | 33,040/1/0.13 |
| `Grass_Tall` | 38,348 | 9,940/1/1.24 | 9,940/1/1.50 | 9,940/1/0.45 | 9,940/1/1.83 | 9,940/1/1.12 |
| `Shore_Reeds` | 12,348 | 2,940/1/0.03 | 2,940/1/0.02 | 2,940/1/0.01 | 2,940/1/0.10 | 2,940/1/0.28 |
| `Undergrowth_Bushes` | 12,864 | 13,000/1/1.53 | 13,000/1/2.12 | 13,000/1/2.93 | 13,000/1/2.53 | 13,000/1/2.65 |

## Current inventory, mobile 390x844
Same `triangles / main-camera calls / visible screen percent` cell format. Mobile quality intentionally thins some instancing and hides several nodes.
| Node | Bytes | Arrival T/C/% | Grove T/C/% | Profile T/C/% | Wishes T/C/% | Companion T/C/% |
|---|---:|---:|---:|---:|---:|---:|
| `Horizon_Hills` | 50,688 | 1,680/1/0.76 | 1,680/1/0.59 | 1,680/1/1.14 | 1,680/1/0.55 | 1,680/1/0.67 |
| `Horizon_Sky` | 185,280 | 8,208/1/21.06 | 8,208/1/34.34 | 8,208/1/25.76 | 8,208/1/37.32 | 8,208/1/30.04 |
| `Lake_Water` | 117,480 | 5,148/1/2.63 | 5,148/1/4.58 | 5,148/1/4.09 | 5,148/1/15.08 | 5,148/1/40.89 |
| `Sakura_FallenPetals` | 13,660 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 |
| `Sakura_Grove_Blossoms` | 32,992 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 |
| `Sakura_Grove_Wood` | 39,000 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 |
| `Sakura_Hero_Blossoms` | 30,428 | 12,800/1/4.53 | 12,800/1/4.20 | 12,800/1/3.42 | 12,800/1/0.00 | 12,800/1/0.00 |
| `Sakura_Hero_Wood` | 121,052 | 4,842/1/5.50 | 4,842/1/5.66 | 4,842/1/5.32 | 4,842/1/0.00 | 4,842/1/0.00 |
| `Sakura_LowBranch_Blossoms` | 7,548 | 2,304/1/0.42 | 2,304/1/0.42 | 2,304/1/0.96 | 0/0/0.00 | 0/0/0.00 |
| `Sakura_LowBranch_Wood` | 18,456 | 756/1/0.22 | 756/1/0.31 | 756/1/0.77 | 0/0/0.00 | 0/0/0.00 |
| `Shore_Rail` | 6,336 | 0/0/0.00 | 0/0/0.00 | 192/1/0.22 | 0/0/0.00 | 0/0/0.00 |
| `Terrain_Ground` | 345,268 | 15,278/1/54.29 | 15,278/1/39.58 | 15,278/1/42.05 | 15,278/1/28.51 | 15,278/1/8.05 |
| `Terrain_Stones` | 4,144 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 | 0/0/0.00 |
| `TreeLine_Araucaria` | 162,176 | 0/0/0.00 | 3,368/1/0.14 | 3,368/1/2.43 | 3,368/1/0.00 | 0/0/0.00 |
| `TreeLine_Round` | 32,980 | 10,336/1/0.63 | 10,336/1/0.85 | 10,336/1/1.90 | 10,336/1/0.43 | 10,336/1/2.65 |
| `TreeLine_Spreading` | 32,276 | 4,928/1/0.67 | 4,928/1/0.27 | 4,928/1/1.38 | 4,928/1/0.26 | 4,928/1/3.19 |
| `TreeLine_Tall` | 28,352 | 2,720/1/0.08 | 2,720/1/0.29 | 2,720/1/0.14 | 2,720/1/0.40 | 2,720/1/0.00 |
| `Trees_Near_Leaves` | 22,984 | 7,968/1/0.28 | 7,968/1/0.00 | 7,968/1/0.25 | 7,968/1/0.00 | 7,968/1/0.00 |
| `Trees_Open_Wood` | 43,258 | 5,151/1/0.04 | 5,151/1/0.00 | 0/0/0.00 | 5,151/1/0.00 | 5,151/1/0.00 |
| `Trees_Overhang_Wood` | 49,320 | 0/0/0.00 | 1,964/1/0.00 | 1,964/1/0.05 | 0/0/0.00 | 0/0/0.00 |
| `Grass_Short` | 124,148 | 4,956/1/0.03 | 4,956/1/0.06 | 4,956/1/0.04 | 4,956/1/0.01 | 4,956/1/0.00 |
| `Grass_Tall` | 38,348 | 1,498/1/0.06 | 1,498/1/0.08 | 1,498/1/0.06 | 1,498/1/1.07 | 1,498/1/0.49 |
| `Shore_Reeds` | 12,348 | 588/1/0.00 | 588/1/0.00 | 588/1/0.00 | 588/1/0.01 | 588/1/0.11 |
| `Undergrowth_Bushes` | 12,864 | 2,600/1/0.04 | 2,600/1/0.36 | 2,600/1/0.77 | 2,600/1/0.31 | 2,600/1/2.35 |

## Findings
The culling hypothesis is confirmed: current `Trees_Near_Leaves` still submits 31,680 triangles in wishes/companion at 0.00% screen coverage; `Sakura_Hero_Blossoms` submits 31,936 triangles at the same off-screen views. One aggregate bound keeps each instanced node in the frustum.
Every environment node is submitted in at least one of the five desktop views and 21 evenly spaced path samples; mobile quality already removes `Sakura_FallenPetals`, `Sakura_Grove_*` and `Terrain_Stones`. Preserve the sakura blooms.
On desktop, shadow-on arrival measured 492,872 triangles/47 calls versus 410,266/39 with shadows off: +82,606 triangles/+8 calls. Mobile shadows are disabled; per-node tables count only the main-camera pass, while option totals include all scene models and shadow work.
Focus metrics are means across arrival/grove/profile. `|dY|` is subject-to-local-background luminance difference; edge density is figure/background percent. Desktop character: current/B/C `|dY|` 43.8/41.3/48.6, edges 4.4/14.6, 4.6/11.4, 4.2/8.5. Desktop sakura: `|dY|` 44.8/47.5/65.8, edges 12.8/19.0, 12.0/16.2, 10.1/10.7.
Mobile character: current/B/C `|dY|` 46.6/46.5/51.8, edges 7.6/10.5, 7.7/9.3, 7.3/7.4. Mobile sakura: `|dY|` 67.0/67.5/73.6, edges 16.4/17.0, 16.4/16.2, 15.8/13.6. B slightly quiets the backdrop; C boosts contrast but looks bare. Keep B's far tree rhythm.
A splits instances into 20 m spatial groups and gates off-screen nodes by journey progress with slack. A/B path videos (`a-path.mp4`, `b-path.mp4`) stayed in the investigator's local evidence store and are not in this repository, so the MAE figures below cannot be re-checked from here. Adjacent captured-frame RGB MAE (median/p95/max): A 7.70/35.73/56.72; B 7.43/35.16/70.50. A's progress-gate windows max at 10.34; larger peaks coincide with camera turns, not a content pop. B's higher maximum (70.50) was not analysed per window, and C has no transition analysis: pop-free switching is shown only for A.
For the next sakura release, keep blossoms and hero-tree quality; reposition papers and Columbina as planned. Recheck silhouette overlap, then test a lightweight distant tree band and LOD before removing more near detail.
Boards: [desktop](leaner-background/desktop.jpg) · [mobile](leaner-background/mobile.jpg). All five views are arranged current/A/B/C; each board was visually inspected.

## Method and limits
Identification renders use flat per-node colors with depth occlusion; screen percentage is visible ID pixels / viewport pixels, not shadow area. The 21 path samples are discrete, not proof for every camera pose.
Focus uses ID-derived character/tree masks and a 20 px local ring; `|dY|` is mean grayscale difference and edges are PIL `FIND_EDGES` pixels above 32.
Node bytes are bufferView attribution, not exclusive on-disk GLB cost; shared attributes, JSON, materials and container bytes are not assigned. GLB variants were reduced with glTF-Transform; gzip is local compressed-file size.
Totals average five waypoints. Timing is 240 `requestAnimationFrame` intervals at arrival with Chromium `--disable-frame-rate-limit --disable-gpu-vsync`; it is not GPU timer-query time or a phone result. Mobile RAF differences (0.7–0.8 ms medians) are within noise, so the performance case rests on triangles and draw calls, not on frame time. Mobile is a 390x844 desktop-Chromium viewport, not a handset.
Character, Tanabata, papers and bird are outside the environment-node inventory; their per-model bytes and triangles were not measured separately. Shadows are included only in global desktop totals; no per-node shadow attribution.
`npm run validate` passed. The `src/` prototypes are kept as [prototype.patch](leaner-background/prototype.patch) (apply with `git apply`), not merged; B/C files, screenshots and videos are investigation artifacts, not production assets.

## Reconciling the totals
The per-node tables count only environment nodes in the main-camera pass. Summed, they give an average of 318,584 triangles / 22.4 calls on desktop (321,259 / 24 at arrival, grove and profile; 314,571 / 20 at wishes and companion) and 92,352 / 17.2 on mobile. The "Current" option row (485,414 / 42.4 desktop; 168,843 / 28.4 mobile) also counts the character, Tanabata, papers and bird, plus the desktop shadow pass (+82,606 triangles / +8 calls, measured at arrival only). That leaves about 84,000 triangles / 12 calls on desktop (after shadows) and 76,000 / 11 on mobile for those models; the desktop shadow figure is from arrival only, so this split is approximate. They were not measured separately.

## Not answered
- Savings per individual item (omit, simplify or load later) were not estimated: only whole variants A/B/C were measured. A node's bytes and triangles in the inventory are an upper bound for omitting it alone.
- Loading per-scene environment files later was not prototyped.
- The distant tree band and LOD are proposed as the next step, not measured.

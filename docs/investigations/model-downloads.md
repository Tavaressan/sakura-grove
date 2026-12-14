Recommendation: meshopt-compress the GLBs and losslessly resample character animation.
Defer Tanabata and Bird until Environment and Character settle; request them early for paper routes and scroll.
Do not preload models in HTML: it spends bytes on About and non-WebGL visits.
Measured opening: 10.141 s at 1.4 Mbps versus 19.109 s today; at 4 Mbps, 3.811 s versus 7.045 s (prototype taken before the final paper-position and scroll-threshold fixes).
Treat this as a candidate, not a production guarantee; GitHub Pages was not tested.

| Option | Verdict | Measured gain | Cost / risk |
|---|---|---|---|
| Defer Tanabata/Bird | Adapt | Opening +1.361 s at 1.4 Mbps; +0.483 s at 4 Mbps | Paper models arrive late on deep links or fast scroll unless prioritized. |
| Route/scroll-aware priority | Adapt | Restores early paper loading for direct hashes and fast scroll to Companion | Fast scroll to Profile still regresses: 6.99 s versus 3.799 s today (one run), close to defer-only. The trigger needs to fire earlier before this is adopted. |
| HTML preload | Reject | No FCP gain shown: 0.388 s current vs 0.392 s preload (one run); time to models ready was not measured, so this verdict is low-confidence | Fetches both models on About and without WebGL; one transfer each, no duplicate observed. |
| KHR_mesh_quantization alone | Reject | Smaller files, but meshopt compresses substantially more | No decoder, but less benefit than meshopt; pixel comparison was not made for this variant. |
| EXT_meshopt_compression | Adopt | Opening Environment + Character: 726,523 gzip bytes including decoder, meshopt alone (716,984 with resampling) vs 2,041,377 current | Add 7,812 gzip bytes of decoder; retain feature/fidelity checks. |
| Character animation resampling | Adapt | Character gzip 1,103,524 → 915,016 without meshopt; 214,524 → 204,985 with meshopt | Regenerate asset and validate animation; removing clips adds little. |
| Remove scene code | Reject | No safe, obvious removal found | Meshopt scene chunk is 266,575 gzip bytes vs 258,747 baseline. |

## Opening and direct entry

| Case (CPU 4x; 4 Mbps unless noted) | Current | Defer | Adaptive |
|---|---:|---:|---:|
| Cold opening, 1.4 Mbps; 5 interleaved runs; median (range) | 19.109 s (19.100–19.168) | 17.748 s (17.743–17.823) | — |
| Cold opening, 4 Mbps; 5 interleaved runs; median (range) | 7.045 s (7.024–7.094) | 6.563 s (6.510–6.630) | — |
| Meshopt + resampling opening, 1.4 Mbps; 5 runs; median (range) | 19.109 s | — | 10.141 s (10.139–10.249) |
| Meshopt + resampling opening, 4 Mbps; 5 runs; median (range) | 7.045 s | — | 3.811 s (3.776–3.827) |
| Direct `#profile`, one run | 3.789 s | 7.511 s | 3.804 s |
| Direct `#wishes`, `#paper-vetor`, `#companion`; one each | 3.75–3.85 s | 7.50–7.57 s | 3.75–3.85 s |
| Fast scroll to Companion; one run | 3.75–3.85 s | 7.50–7.57 s | 3.75–3.85 s |
| Fast scroll to Profile after threshold fix; one run | 3.799 s | 7.520 s | 6.99 s |

Time is navigation-to-ready/papers. Defer-only waits for both opening models before requesting Tanabata, which delays direct/scroll paper visits. Adaptive mode requests it for the listed hashes or on reaching just before Profile; a one-run fast scroll verified visible papers by 6.99 s. The direct cases start the paper download at navigation.

## Model sizes

Raw and gzip bytes; gzip is measured on the complete GLB.

| Model | Current raw / gzip | Quantized raw / gzip | Meshopt raw / gzip |
|---|---:|---:|---:|
| Environment | 1,551,152 / 937,853 | 1,407,872 / 894,503 | 700,072 / 504,187 |
| Character | 2,226,576 / 1,103,524 | 1,621,052 / 876,285 | 377,416 / 214,524 |
| Tanabata | 355,832 / 234,196 | 265,308 / 174,454 | 117,392 / 75,308 |
| Bird | 416,036 / 274,029 | 298,704 / 217,433 | 178,080 / 155,589 |

Character source accessor bytes by category (not additive): geometry/skinned mesh 1,587,932; JOINTS/WEIGHTS 470,980; animation 580,860. Resampling reduced animation accessors to 116,348 bytes. No character texture was found. Bird's WebP texture is 94,708 bytes raw / 94,246 gzip; Environment and Tanabata have no textures.

## Fidelity and decode

Optimized GLBs loaded in the scene. EXT_mesh_gpu_instancing remained on 16 Environment nodes and 2 Tanabata nodes; Character retained 58 nodes, its 55-joint skin and four clips; Bird retained its 42-joint skin and `Glance` clip. Material names and colors survived. Five-view original-vs-combined mean absolute RGB differences were [0.185, 0.186, 0.185] on a 0–255 scale; channel maxima were [180, 180, 186]. Inspect the comparisons: [Arrival](model-downloads/arrival.jpg), [Grove](model-downloads/grove.jpg), [Wishes](model-downloads/wishes.jpg), [Profile](model-downloads/profile.jpg), [Companion](model-downloads/companion.jpg).

At CPU 4x, response-end-to-scene-ready was 0.354 s original and 0.369 s combined (median over five views). This includes parsing, GPU upload and first frame; isolated decoder-only time was not measured. Quantized and meshopt variants loaded, but only the combined optimized variant received the five-view pixel comparison. Removing `Walk` and `LyingDown` saved only 938 gzip bytes beyond resampling and was rejected.

## Method and limits

- Chromium, 390×844, CPU throttle 4x, disabled cache and fresh browser profiles. Network profiles: 1.4 Mbps / 562 ms and 4 Mbps / 150 ms; five interleaved current/defer runs and five cold current/combined runs per profile.
- Local static build served with Node `zlib.gzipSync`; browser network timings are lab results, not GitHub Pages measurements. Combined timing predates the final paper-position and scroll-threshold fixes.
- Pixel comparison used the five fixed scene views and per-pixel absolute RGB differences. Decode proxy is not an isolated decoder benchmark.
- Preload test confirmed one request/transfer each for Environment and Character, including when scene code later requested them.
- `assets/README.md` was absent in this checkout; generator scripts and available asset documentation were inspected. CDN caching, real-device behavior, and hosted GitHub Pages compression were not tested.
- The `src/` prototypes (deferred and adaptive loading, measurement hooks) are kept as [prototype.patch](model-downloads/prototype.patch) (apply with `git apply`), not merged. The optimized GLBs are not included.

# Loading screen review

Issue [#64](https://github.com/Tavaressan/sakura-grove/issues/64), 2026-12-11. The owner had opened the site on a phone and seen only the blurred still, for under 20 seconds, with nothing to say that the scene was loading.

Now a flower fills in, petal by petal, as the scene downloads. "Continue without waiting" closes the screen; the scene goes on loading behind.

![Desktop, three phone shapes, and the message when the scene fails](./screens.jpg)

## Cost

Measured in Chromium on the static export, gzipped, at 390x844 with the processor 4x slower.

| Network | First visit, before / after | First paint, before / after | Cached reload |
|---|---:|---:|---|
| 1.4 Mbps | 18.5 s / 18.5 s | 1.24 s / 1.26 s | 1.5 s, no screen |
| 4 Mbps | 6.8 s / 6.8 s | 0.38 s / 0.39 s | 1.1 s, no screen |

The screen explains the wait; it does not shorten it. That is [#65](https://github.com/Tavaressan/sakura-grove/issues/65).

## Failures

| What fails | Result |
|---|---|
| A model, once or twice | Tries again; the scene appears |
| A model stalls once | Tries again after 10 s; the scene appears |
| The environment, always | Message, after 3 attempts |
| Both models stall, always | Message, after 34 s |
| The character, the branch or the bird, always | The scene appears without it |
| The code of the scene, always | Reloads once, then message |
| A script of the page, once / always | Reloads once and recovers / then message |
| The scripts of the page never arrive | The screen goes after 12 s |

No case reloaded more than once. After every one of them the page scrolled and took clicks again.

## Also checked

- `#wishes`, `#companion`, `#profile`, `#grove` and `#paper-vetor` end at their place. `#about` and `#main` show no screen.
- Going back from a case study shows no screen.
- No WebGL, no JavaScript and reduced motion.
- Under the screen the page does not scroll, and Tab does not reach it. Enter closes it.
- Losing the GPU during a visit leaves the still, and does not reload the page.

**Not measured:** real phones, Firefox, Safari and screen readers.

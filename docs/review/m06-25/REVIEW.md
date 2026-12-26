# M06-25 review: the five project pages with a logo, highlights, a carousel and icons (#199)

The Caféy sample was approved by the owner on 2026-12-23, with three decisions: remove the symbol from the figure list in `cafey.test.ts`, show bigger photos in the desktop carousel (about one and a half per screen), and apply the style to the other four projects. `docs/design/DESIGN_SYSTEM.md` §10 and `PROJECT_CONTENT.md` describe the result.

## What changed

- **Header:** the logo, when the project has one, at the left of the name (a new optional `logo` field; Caféy's symbol and Vetor's logo left the figures). See "Logos" below. The summary line became three chips with an icon each. The primary source is a filled button with an icon when it is a link (Vetor, UP Barber: repository; Gisele: website) and an outlined pill with a lock when it is private (Caféy, Delphos).
- **At a glance:** every project has four highlights (new optional `highlights` field, at most 4), written from its own facts. The build fails if a highlight cites evidence that no fact of the page cites.
  - With a video (Caféy): the video at the left at the screen's height, the highlights at its right; on phones the video runs edge to edge and the highlights follow.
  - **Without a video (the other four): the highlights run as a band of columns under the header, the icon above the text, before the images.** On phones the band becomes a list with the icon at the left, as on Caféy. I chose the band because a single column beside nothing would leave half the screen empty, and a band keeps the four points on the first screen at 1440×900.
- **Bivolt fact (Caféy):** the private repository's `hardware/README.md` (evidence `hardware`, re-read on 2026-12-23) says Alfabra's engineers Ismael Lucena and Adalton Teixeira validated the assembled module on 127 V and 220 V, and that it does not convert voltage. It is in the highlights and in Results, joined to the first item (Results already had the three items rule 8 allows).
- **Images:** two or more go in a carousel (native scroll-snap, arrows and dots, keyboard and touch, no library); each slide takes up to 62% of the strip (85% on phones), no taller than the screen minus 7rem and never wider than its file, and stops centred so every dot moves the strip. A single image (Delphos, Vetor) stands alone, centred, with no arrows or dots.
- **Sections:** all open, an icon in each heading, every item opens with a short bold lead (at most 40 characters). No fact text changed or was removed. The stack is chips.
- **Icons:** Lucide v1.96.0 (ISC; the icons derived from Feather are MIT, as Lucide's LICENSE says), 36 icons copied as inline SVG into `src/components/case-study/Icon.tsx`. No dependency, no icon font, no fetch.

### Logos

The owner chose them on 2026-12-23. Each was checked by eye before use and in the captures; the three new files are AVIF at twice the 76 px display height (152 px), without metadata, so the Tanabata papers can reuse them.

| Project | Logo | Source | File |
| --- | --- | --- | --- |
| Caféy | The symbol (bean and star) | Brand assets (private) | `/projects/cafey/symbol.avif`, 342×468 |
| Vetor | The symbol alone, on dark navy; the wordmark with the word "Vetor" left the page (neither logo nor figure, and its file was removed) | `assets/logo-icon-dark.png` of the public Vetor repository, commit `70b095d` | `/projects/vetor/symbol.avif`, 157×152 |
| Gisele Tavares Portfolio | The "GT" monogram, white on black (the public site's favicon) | `assets/images/favicon_monography.png` of the private repository | `/projects/portfolio-gisele/monogram.avif`, 152×152 |
| UP Barber | The gold "up", transparent background, cropped to its mark | `assets/images/logo_upbarber.png` of the public dashboard repository | `/projects/up-barber/logo.avif`, 157×152 |
| Delphos | Since 2026-12-26: a Greek column whose flutes rise as vapor, for the temple of Delphi | Drawn in this repository, `assets/brand/delphos.svg`; approved by the owner as the final mark | `/projects/delphos/symbol.avif`, 320×472 |

The source files' sizes match the repositories' (GitHub API, 2026-12-23).

### Highlights and where each comes from

| Project | Highlight | Evidence (also cited by a fact) |
| --- | --- | --- |
| Caféy | Bivolt · Brews without the internet · One app, three platforms · Accepted at EnGeTec 2026 | hardware · readme, firmware · readme, repo · résumé, talk videos |
| Vetor | One worktree per issue · Hooks over prompts · Resumes after a restart · Open source, on npm | wiki Arquitetura · wiki Hooks · wiki Decisoes-de-Design · README, npm |
| Delphos | Answers that cite sources · Prompt-injection checks · Rust, Java and Python · Piloted at Alfabra | rebuild plan, specs · specs, repo · README, repo · résumé |
| UP Barber | My part of a team project · Kotlin in the browser · Charts without a library · Tested API services | contributor graph, owner's statement · build file, view model · charts source · test file, API commits |
| Gisele Tavares Portfolio | Deployed and public · A gallery managed in a CMS · Accessibility and SEO · From a Framer prototype | website · README · repository · design contracts |

## Evidence

| File | What it shows |
| --- | --- |
| `<slug>-before-after-1440x900.jpg` | Full page, before (left) and after, at half scale, for the five projects |
| `<slug>-before-after-390x844.jpg` | Full page on a phone, before and after |
| `cafey-before-after-360x640.jpg` | Caféy on a small phone |
| `cafey-carousel-1440x900.gif`, `up-barber-carousel-1440x900.gif` | The desktop carousel: next, next, dot 1, the right-arrow key on the strip |
| `cafey-carousel-390x844.gif` | The same on a phone, plus a swipe |
| `bytes.json` | First-visit bytes, before and after, per page |
| `shoot.mjs`, `gif.mjs`, `checks.mjs` | Capture and check scripts (headless Brave over CDP on the static build; `before` is a build of `main` at `69e8ab0`) |

Full-page captures are stitched from screenshots taken while scrolling, so `svh` keeps the real screen's height.

## Checks

- **Carousel** (`gif.mjs`): Caféy at 1440×900 now scrolls 377 px (155 px in the sample) and the dots go 0 → 1 → 2; UP Barber (two landscape images) shows the second half-way and scrolls 258 px; at 390×844 Caféy's dots go 0 → 1 → 2 by arrow, key and swipe. The previous arrow is disabled at the start and the next one at the end.
- **One figure:** Delphos and Vetor render a single `figure`, no carousel and no controls.
- **Reduced motion** (`checks.mjs`): with `prefers-reduced-motion: reduce` the strip is at its target 40 ms after the click; without it, it glides there.
- **Without JavaScript** (`checks.mjs`, Caféy, scripts disabled): heading, 11 sections, 4 highlights and 3 slides in the HTML; no arrows or dots; the strip scrolls sideways; the video keeps `preload="none"`, `controls` and its description.
- **Without WebGL:** the project pages render no scene and import nothing from `src/components/experience`.
- **Contrast** (WCAG relative luminance): text bark on paper 12.9:1, bark on a chip 11.0:1, forest links 10.2:1, paper on the forest button 10.2:1. Decorative icons: moss on paper 5.1:1, moss on a chip 4.4:1, forest on the pink circle 8.7:1.

## First-visit bytes (1440×900, cache off, no scrolling)

| Page | Before | After | Change | HTML gzipped, before → after |
| --- | ---: | ---: | ---: | ---: |
| Caféy | 715,034 | 756,178 | +41,144 (+5.8%) | 6,640 → 9,924 |
| Vetor | 637,237 | 672,381 | +35,144 (+5.5%) | 6,082 → 9,298 |
| Delphos | 627,205 | 669,372 | +42,167 (+6.7%) | 5,465 → 8,503 |
| UP Barber | 657,360 | 702,010 | +44,650 (+6.8%) | 5,870 → 8,834 |
| Gisele Tavares Portfolio | 664,629 | 705,754 | +41,125 (+6.2%) | 5,084 → 7,894 |

The local server sends files uncompressed. On every page about 24 KB is HTML (the highlights, leads and inline icons, and React's payload of the same), 12 KB JavaScript (the carousel, shared by the project route) and 4 KB CSS. Images change only by the logos: Vetor's drop 6 KB (the symbol replaces the wordmark), UP Barber's rise 4.4 KB and Gisele's 1.1 KB; Caféy's video still downloads only on play. At 390×844 the totals are the same, apart from a 646-byte request counted at 1440×900 only on two pages.

## Left as they were

- The desktop carousel shows Caféy's portrait photos at about two per screen, not one and a half: one and a half would need each photo about 615 px wide, which makes it about 1,090 px tall, taller than a 900 px screen. The slides are as tall as the screen allows (788 px at 900) and the carousel now moves 377 px. UP Barber's two landscape images do show about one and a half; Gisele's pair (one landscape, one portrait) shows almost both.

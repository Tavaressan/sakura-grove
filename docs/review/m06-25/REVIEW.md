# M06-25 review: the Caféy page redesigned, a sample for the owner (#199)

Only Caféy changes in this sample. Delphos, the Gisele Tavares Portfolio, UP Barber and Vetor wait for the owner's answer, and so do `docs/design/DESIGN_SYSTEM.md` §10 and `PROJECT_CONTENT.md`.

## What changed on the page

- **Header:** the Caféy symbol at the left of the name (a new optional `logo` field; it left the figures). The summary line became three chips with an icon each (role, technologies, status); the primary source is a pill with a lock, because the repository is private and not a link. A public repository gets a filled button with a link icon.
- **Video and "At a glance":** on desktop the portrait video stands at the left at the screen's height (`100svh - 5rem`, at most its own 850 px), with four highlights at the right. On phones the video runs edge to edge and the highlights follow it.
- **Highlights** (new optional `highlights` field, at most 4): bivolt, brews without the internet, one app for three platforms, accepted at EnGeTec 2026. Each cites evidence that a fact of the page already cites; the build fails otherwise.
- **Bivolt fact:** the private Caféy repository's `hardware/README.md` (evidence `hardware`, re-read on 2026-12-23) says Alfabra's engineers Ismael Lucena and Adalton Teixeira validated the assembled module on 127 V and 220 V, and that the module does not convert voltage. It is in the highlights and in Results. Results already had three items (the limit in `PROJECT_CONTENT.md` rule 8), so it joined the first item as its second sentence instead of a fourth item.
- **Carousel:** the three photos, native CSS scroll-snap, arrows and dots, keyboard and touch, no library. Each slide stops centred, so every dot moves the strip even on desktop, where almost all three fit.
- **Sections:** all open, a Lucide icon in each heading, every item opens with a short bold lead (at most 40 characters). The text of each fact is unchanged; nothing was removed or hidden. The stack is chips.
- **Icons:** Lucide v1.96.0 (ISC; the icons derived from Feather are MIT, as Lucide's LICENSE says), 21 icons copied as inline SVG into `src/components/case-study/Icon.tsx`. No dependency, no icon font, no fetch.

## Evidence

| File | What it shows |
| --- | --- |
| `cafey-before-after-1440x900.jpg` | Full page, before (left) and after, at half scale |
| `cafey-before-after-390x844.jpg`, `cafey-before-after-360x640.jpg` | Full page on phones, before and after |
| `cafey-fold-before-after-1440x900.jpg`, `cafey-fold-before-after-390x844.jpg` | The first screen, before and after |
| `cafey-carousel-1440x900.gif`, `cafey-carousel-390x844.gif` | Next, next, dot 1, the right-arrow key on the strip, and (phone) a swipe |
| `bytes.json` | First-visit bytes, before and after |
| `shoot.mjs`, `gif.mjs`, `checks.mjs` | The capture and check scripts (headless Brave over CDP on the static build) |

Full-page captures are stitched from screenshots taken while scrolling, so `svh` keeps the real screen's height.

## Checks

- **Carousel state** (`gif.mjs`): at 1440×900 the dots go 0 → 1 → 2 with the arrows, the previous arrow is disabled at the start and the next one at the end; the right-arrow key on the focused strip moves it. At 390×844 the same, plus a swipe.
- **Reduced motion** (`checks.mjs`): with `prefers-reduced-motion: reduce` the strip is at its target 40 ms after the click (297 px); without it, it is at 13 px then and glides to 297 px.
- **Without JavaScript** (`checks.mjs`, scripts disabled): the heading, the 11 sections, the 4 highlights and the 3 slides are in the HTML; no arrows or dots; the strip scrolls sideways; the video keeps `preload="none"`, `controls` and its description.
- **Without WebGL:** the project page renders no scene; it imports nothing from `src/components/experience`.
- **Contrast** (WCAG relative luminance): text bark on paper 12.9:1, bark on a chip 11.0:1, the forest links 10.2:1, the paper on the forest button 10.2:1. Icons, which are decorative: moss on paper 5.1:1, moss on a chip 4.4:1, forest on the pink circle 8.7:1.

## First-visit bytes (`/projects/cafey/`, cache off, no scrolling)

| | Before | After | Change |
| --- | ---: | ---: | ---: |
| HTML | 31,748 | 56,921 | +25,173 |
| CSS | 31,922 | 35,734 | +3,812 |
| JavaScript | 460,217 | 468,065 | +7,848 |
| Images | 104,085 | 104,085 | 0 |
| Fonts | 86,416 | 86,416 | 0 |
| **Total** | **714,388** | **751,221** | **+36,833 (+5.2%)** |

The local server sends files uncompressed. Gzipped, the HTML goes from 6,604 to 9,844 bytes. The same images load before and after (the poster, the symbol and the three photos); the video still downloads only on play.

## Questions for the owner

1. Approve the style, so it can go to the other four projects?
2. A pre-existing test must change: `src/content/projects/cafey.test.ts`, lines 47–52, lists Caféy's figures and includes `/projects/cafey/symbol.avif`. The symbol is now the logo, so that line of the list should go (the new test `pages.test.ts` checks the symbol is the logo and not a figure). Vetor's logo will need the same move.
3. On desktop the three portrait photos almost fit side by side, so the carousel moves little (155 px). Keep it, or show bigger photos (about one and a half per screen)?

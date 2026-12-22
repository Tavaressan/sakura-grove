# M06.1: the opening, fonts, paper names, captions, the Horizon's close, link preview and a pause control

Issue [#133](https://github.com/Tavaressan/sakura-grove/issues/133). 2026-12-22. From the aesthetic review of 2026-12-21 (recommendations 1, 3, 6, 7, 10, 11 and 12), adopted by the owner the next day.

**Status: done on the static build, headless; the owner has not seen it on a phone.**

## What changed

- **Opening** ([`page.tsx`](../../../src/app/page.tsx)): the eyebrow is gone; the lede reads "I build backend services, connected devices and applied AI. Software developer in São Paulo."; then a button "See the work" (to `#wishes`), a link "Résumé (PDF)" and "Pause motion". The copy still stays in place and fades (#117). Only its links take the pointer, and they go (`visibility: hidden`) once the copy is half faded, so neither a click nor the focus lands on them unseen.
- **Fonts** ([`layout.tsx`](../../../src/app/layout.tsx)): Cormorant Garamond 500 and 600 and Inter, from `next/font/google`, downloaded at build time and served by the site, with metric-matched fallbacks. Headings and names in Cormorant go from 500 to 600, and the smaller ones up a step (the mark 1.25 → 1.375 rem, the names on the cards 1.5 → 1.625 rem, the case studies' section titles 1.35 → 1.6 rem).
- **Names on the papers** ([`Wishes.tsx`](../../../src/components/experience/wishes/Wishes.tsx), [`globals.css`](../../../src/app/globals.css)): the link over each paper now shows its project's name, written along the paper (`writing-mode: vertical-rl`), as large as the paper's width and the name's length allow. "Gisele Tavares Portfolio" shows as "Gisele Tavares" (a label in `page.tsx`; the card and the case study keep the full name). The name narrows as its paper turns (`--face`, from [`Tanabata.tsx`](../../../src/components/experience/scene/Tanabata.tsx)). The card reads "Five projects" (the word comes from the number of projects) / "Pick a paper to see how it was built."
- **The card and the names wait for the camera** ([`camera/arrival.ts`](../../../src/components/experience/camera/arrival.ts)): before, the card showed as soon as the five papers were in the frame, on the way in. Now it shows when the camera has done 90% of the way from the profile (the eased camera is all but there), or has jumped there with reduced motion. The names wait too: on the way the papers pass behind blossoms, which names laid over the scene would not.
- **Quiet passages** ([`JourneyCaptions.tsx`](../../../src/components/experience/scroll/JourneyCaptions.tsx)): while the camera rests on `#grove`, "Rust services, Java APIs, ESP32 firmware."; on `#profile`, "From requirements to tests and documentation." Cormorant 600, centred low, over a soft dark band, fading in and out. Faded (not hidden), so assistive tech reads them in order; not shown without the scene.
- **Horizon**: the title is "If something here caught your eye, write to me."; Email and Résumé (PDF) are buttons, GitHub and LinkedIn plain links; the "This is a prototype…" paragraph is gone; the bird's credit and Source stay, in their own small line (0.75 rem), with "Pause motion" beside them.
- **Link preview** ([`layout.tsx`](../../../src/app/layout.tsx), [`public/og-image.png`](../../../public/og-image.png)): title "Vitor Tavares · Software developer", the opening's lede as the description, and a 1200×630 image, as Open Graph and Twitter tags, with absolute addresses under the base path (`metadataBase`). The case studies keep their own title and description, and Next carries them into their Open Graph and Twitter tags (no change in `src/app/projects/` was needed).
- **Pause motion** ([`runtime/motion.ts`](../../../src/components/experience/runtime/motion.ts), [`MotionToggle.tsx`](../../../src/components/MotionToggle.tsx)): one small store, one button used twice. Paused, his idle holds one pose per place, the papers hang still, the bird does not glance, the glitter on the lake and the stars' reflections hold, and the flower of the loading screen stops. The camera and `--journey-length` never read it. The choice is kept in `sessionStorage` for the visit; with no choice, reduced motion starts paused (and the button reads "Play motion"). Without the scene or without script the button is not shown.

## The link preview

From the built site at `#katawaredoki`, 1200×630 at 2×, reduced motion (the camera held), page text hidden; the name (Cormorant 600, 84 px) and the role (Inter 500, 30 px) set in the site's own font files over the sunset sky, in the page's dark ink, with no scrim, so the sun stays whole. [`measure/og-bg.mjs`](measure/og-bg.mjs), [`measure/compose.html`](measure/compose.html), [`measure/og-shot.mjs`](measure/og-shot.mjs).

The tags as the page has them (local build, no base path). Built with `BASE_PATH=/sakura-grove`, as the deployment does, `og:image` and `twitter:image` are `https://tavaressan.github.io/sakura-grove/og-image.png`, on the home page and on the case studies, and the résumé links `/sakura-grove/resume-portfolio-en.pdf`:

```
<title>Vitor Tavares · Software developer</title>
<meta property="og:title" content="Vitor Tavares · Software developer"/>
<meta property="og:description" content="I build backend services, connected devices and applied AI. Software developer in São Paulo."/>
<meta property="og:image" content="https://tavaressan.github.io/og-image.png"/>  (width 1200, height 630, alt)
<meta name="twitter:card" content="summary_large_image"/>  (title, description and image as above)
/projects/cafey/: og:title "Caféy · Vitor Tavares", og:description its one-liner, the same image
```

## Captures

Headless Brave (Chromium 159) over CDP, Vulkan, the static build served locally. Before each capture `.scene-stage[data-ready="true"]` and the tab visible; motion allowed. All 18 PNGs differ (md5: [`measure/views-md5.txt`](measure/views-md5.txt)).

| View | 1440×900 | 390×844 | 360×640 |
|---|---|---|---|
| Opening | [desktop](opening-desktop.jpg) | [phone](opening-phone.jpg) | [small](opening-small.jpg) |
| Grove caption | [desktop](grove-desktop.jpg) | [phone](grove-phone.jpg) | [small](grove-small.jpg) |
| Profile caption | [desktop](profile-desktop.jpg) | [phone](profile-phone.jpg) | [small](profile-small.jpg) |
| On the way to the papers (no card, no names) | [desktop](approach-desktop.jpg) | [phone](approach-phone.jpg) | [small](approach-small.jpg) |
| The wishes | [desktop](wishes-desktop.jpg) | [phone](wishes-phone.jpg) | [small](wishes-small.jpg) |
| Horizon | [desktop](horizon-desktop.jpg) | [phone](horizon-phone.jpg) | [small](horizon-small.jpg) |

Without the scene: [no script, desktop](nojs-desktop.jpg) and [no WebGL, phone](nowebgl-phone.jpg) (full pages). The opening, the list ("Five projects", the papers named), the Horizon with its buttons; no motion button and no captions, as there is nothing to pause and no quiet views.

## Contrast, on pixels

Each new or restyled text captured with its glyphs made transparent and no shadow, and its colour compared with every pixel of the box behind them ([`measure/measure.mjs`](measure/measure.mjs), [`measure/contrast.py`](measure/contrast.py)). Full table: [`measure/contrast.tsv`](measure/contrast.tsv), 66 boxes at the three sizes.

- Every text at normal size: lowest pixel **4.98:1** (the lede, desktop); the captions 7.05 to 7.62 at worst, 9.0 to 10.4 at the 5th percentile; the names on the papers 8.2 or more; the Horizon's text 6.2 or more.
- The name (large text, 3:1): 3.77 at the worst pixel on desktop, 6.0 at the 5th percentile.

Two scrims were made darker for this: the opening's (the actions push the copy up, over the brighter part of the view; on narrow screens it is now set in rem, from the bottom up over the name) and the captions' (a band with soft edges instead of a radial gradient, which faded out under the ends of the line).

## Behaviour

[`measure/verify.log`](measure/verify.log) ([`verify.mjs`](measure/verify.mjs)):

- the opening's three links take the pointer at the top and at 30% of the first screen, and are hidden at 60%;
- playing, two frames of the opening 1.2 s apart differ; paused, they are byte-identical, at the opening and at the papers; the track is 10,980 px tall before and after;
- the choice survives a reload in the tab (`sessionStorage`); a reduced-motion visit starts on "Play motion", and its track stays at 900 svh when played;
- the card's opacity is 0 at progress 0.33 and 0.36, on the way in, and 1 at the papers (0.3925);
- the captions show only on the rests of `#grove` and `#profile`.
- Cumulative layout shift while loading: 0.0007. Fonts: only the two Latin files are requested (the CSS declares the other subsets of the two families, which the browser fetches only for characters in their ranges; the page has none).

## Zoom

A 1440×900 window at 200% and 400% (720×450 and 360×225), 60 presses of Tab from the top ([`measure/fallbacks.log`](measure/fallbacks.log)): at 200% every focus is in view and on top at its centre, though the card of short screens covers the lower half of the first paper ([capture](zoom200-focus-paper.jpg)). At 400%, four paper links are in view but under a neighbour or the card at their centre ([capture](zoom400-focus-paper.jpg)): at that size the 44 px wide links of the papers overlap, and the card sits beside them. That placement predates this change (not measured on `main`: an inference from the CSS, which this change does not touch there). The focus is never entirely hidden.

## Not verified

- On a real phone, and the preview as Facebook, LinkedIn, Slack or X render it: only the page's own tags were checked.

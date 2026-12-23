# LinkedIn post videos in the case studies (spike #179)

Read on 2026-12-23. Blueprint: `docs/blueprints/m06-finish.md`, S5 and D7. Spike only: nothing here is merged as site code.

Labels: **fact** = read from a page or measured here; **inference** = my reading; **not verified** = could not be checked.

## Question

Can videos from the owner's LinkedIn posts be embedded in the case studies, as YouTube videos are, and what would it cost a static, script-light, privacy-minded site?

Note: no case study uses a YouTube video today. A search of `src/` for `youtube` and `iframe` finds only the contact and companion content, none in the case-study components. Case studies show only AVIF images (`figures` in `src/content/projects/*.ts`, rendered by `src/components/case-study/CaseStudy.tsx`).

## Evidence

### 1. What LinkedIn offers (official help page)

Source: LinkedIn Help, "Embed Content from the LinkedIn Feed", <https://www.linkedin.com/help/linkedin/answer/a529065>, read 2026-12-23. The page's content was extracted by a summarising fetch tool, not read in a browser. **Fact** (per that page):

- Flow: open the post, More menu, "Embed this post", pick a display style, Copy code.
- Desktop only. The post's audience must be "Anyone" (public).
- Supports text posts, articles, images, videos, live videos and document posts. For a video post the video can be embedded alone, without the post text. Multi-photo posts and reposts with commentary cannot be embedded.
- Format choices: less text or full post, plus a compact preview.
- If the author deletes the post, the embed disappears. The author is not notified of embeds.
- The page gives **no dimensions**, says **nothing about viewers signing in**, and **nothing about cookies or tracking**. Those are therefore not documented by LinkedIn on that page.

### 2. What the embed code is (measured)

The help page does not show the code. A third-party forum post (Brizy support) shows the shape `<iframe src="https://www.linkedin.com/embed/feed/update/urn:li:share:<id>" height="712" width="100%" frameborder="0" allowfullscreen title="Embedded post">`. **Inference**: this is what "Copy code" produces; I could not sign in to confirm. The height varies with post (712 in that example; I used 600).

I requested that URL for a public text-and-image post found in that snippet (not a video, not the owner's), with curl, no cookies, no sign-in (`curl -sIL`, `curl -s`):

- **Fact:** HTTP 200 without sign-in. The response has `frame-ancestors *`, so any site may frame it, and no `X-Frame-Options`.
- **Fact:** the response sets cookies on `.linkedin.com` before any interaction: `bcookie`, `bscookie`, `lidc`, `JSESSIONID`, `lang` (`SameSite=None; Secure`; `bcookie`/`bscookie` live 1 year). A non-existent post URL set the same cookies.
- **Fact:** the document links trackers' hooks (`lazyloader`, `tracking`, `impressionTracking`, `ingraphTracking`, `pemTracking` promises in inline script) and "trk=public_post_embed" parameters on every link.
- **Fact, transferred sizes by curl with gzip/br accepted:** document 5.6 KB, one stylesheet 52 KB, scripts 84 KB + 110 KB (the two with `<script src>` in the document) and a third script of 184 KB that the document also references; about 24 KB favicon and about 20 small SVG icons. So at least 250 KB, plausibly 430 KB, before the post's own images or video.
- **Fact:** the media CSP of the embed document allows `media-src *.licdn.com`, so video comes from LinkedIn's CDN.
- **Not verified:** that a video plays inside the frame without sign-in, its player size, captions, and keyboard behaviour. I had no public video post to test and did not invent one. The help page implies video is supported; whether the visitor is asked to sign in at play time is open.
- **Fact (screenshot, local only):** in headless Brave the frame rendered the post with its own inner scrollbar at 504x600; the page's own request log showed the single request to `www.linkedin.com`, the rest happens inside the frame. The capture shows a third party's post, so it is not committed.

### 3. Cost on this site

| Aspect              | Result                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Third-party cookies | Yes, 5 LinkedIn cookies from the first frame load (fact). Browsers that block third-party cookies still load the frame.                                                                                                                                                                                                                                                                                                       |
| Tracking            | Impression and tracking scripts in the frame (fact); effects on a visitor not assessed.                                                                                                                                                                                                                                                                                                                                       |
| Bytes and requests  | Our page, no embed: 15 requests, 462 KB (measured at the placeholder state). Embed adds 1 request from us and, inside the frame, roughly 25 more and 250-430 KB, plus media (inference from the document, not counted per request).                                                                                                                                                                                           |
| Without scripts     | The `<iframe>` itself needs no script of ours, but a visitor with scripts off in the browser gets a blank/degraded frame (not verified). With my prototype the page shows only a link (measured, `1-no-script.jpg`).                                                                                                                                                                                                          |
| Static export, CSP  | The site is `output: export` on GitHub Pages. No CSP is set by the repo (`grep` of `.github`, `public`, `next.config.ts` finds none) and GitHub Pages cannot send custom headers, so a CSP could only be a `<meta http-equiv>` tag, which cannot restrict `frame-ancestors`. An iframe from `www.linkedin.com` is thus allowed today; if a CSP meta is added later it needs `frame-src https://www.linkedin.com` (inference). |
| Accessibility       | The iframe takes a `title`; focus enters LinkedIn's document, so keyboard behaviour and caption support are LinkedIn's and are not verified. A frame with its own scrollbar is a keyboard trap risk for some users (inference).                                                                                                                                                                                               |
| Lifetime            | The embed breaks when the owner deletes or hides the post (fact, help page) and depends on an undocumented URL shape (inference).                                                                                                                                                                                                                                                                                             |

## Options

### A. Official embed iframe, always on

Matches "like YouTube" but loads LinkedIn and sets cookies for every visitor on page view. Contradicts D7's concern. Not recommended.

### B. Click-to-load placeholder

Prototype: `prototype.patch` (component `PostEmbed`, put after the figures of Caféy). Until the visitor presses "Show the post here", nothing from LinkedIn loads; a plain link to the post is always there; without scripts only the link shows. Measured on the static build in Brave headless (`measurements.json`, `capture.mjs`):

- no scripts: 11 requests, 229 KB, 0 to LinkedIn, no button, link only (`1-no-script.jpg`)
- scripts on, before click: 15 requests, 462 KB, 0 to LinkedIn, button focusable (`2-placeholder.jpg`)
- after click: 1 request to `www.linkedin.com`, frame shown.

Remaining cost after the click is that of option A, for those who ask. Note for a real version: the caption about cookies should be hidden when scripts are off, as the button is (it is not hidden in the prototype). Still depends on a post that stays public.

### C. Link out only

Zero load, zero maintenance; the visitor leaves the site. Simplest.

### D. Host the owner's own video

Local files at `/home/tavaressan/Videos/cafey_videos/posts_linkedin/` (read only, none copied into the repo, discarded folder ignored). All are H.264, 6 videos:

| File                                 | Source size | Duration | Resolution         |
| ------------------------------------ | ----------: | -------: | ------------------ |
| 01_cafeteira_ligando_pelo_app        |      9.7 MB |     33 s | 478x850 (portrait) |
| 03_itaquera_mae_e_custo              |      4.4 MB |     39 s | 1024x576           |
| 05_itaquera_banca_trajetoria         |     12.2 MB |     73 s | 1024x576           |
| 06_itaquera_banca_tres_dias_soldando |      6.9 MB |     58 s | 1024x576           |
| 07_engetec_pitch                     |      6.1 MB |     35 s | 1024x576           |
| 08_engetec_seguranca                 |      4.6 MB |     33 s | 1024x576           |

Total about 43.9 MB. Re-encode test (ffmpeg, scaled to at most 720 px wide, audio kept) on two of them:

| File                          | H.264 CRF 30 + AAC 64k | VP9 CRF 38 + Opus 48k |
| ----------------------------- | ---------------------: | --------------------: |
| 07_engetec_pitch              |                 1.1 MB |                1.5 MB |
| 01_cafeteira_ligando_pelo_app |                 2.1 MB |                3.6 MB |

So about 1 to 2 MB per clip in plain H.264 MP4 with `faststart`, roughly 6 to 12 MB for the six. No cookies, no third party, works with a native `<video controls preload="none" poster>` (keyboard and captions via a `.vtt` track the owner would have to write). Costs: repo or Pages size (GitHub Pages soft limit 1 GB site, recommended under 1 GB; 100 MB per file hard limit, from GitHub's docs, not re-checked today), git history growth (binary files stay forever), and the owner must choose to publish them. Quality was not reviewed by eye.

## Recommendation

1. **Do not use the always-on LinkedIn iframe** (D7: cost in privacy and load is real: cookies and trackers on first paint, 250+ KB).
2. If the owner wants the videos on the case studies, **host the files himself (D)**, re-encoded to H.264 MP4 near 720 px, loaded with `preload="none"` and a poster, with a link to the LinkedIn post as the source. It is the only option with no third party and with accessibility under our control. Needs the owner's decision on publishing the files and on repo size (cheaper alternative: put the videos on a CDN or release assets; not evaluated).
3. If he prefers to keep LinkedIn as the home of the videos, use **B** (click-to-load) for posts that allow it, with the link out (C) as the fallback. B needs a first-party caption saying LinkedIn will be contacted.
4. The simplest option that already answers the owner's question is **C**: a link per post under the case study.

Open items not verified: video playback inside the embed without sign-in, captions and keyboard use inside the frame, real "Copy code" output, mobile behaviour (the help page says embedding is desktop only: this refers to creating the code; viewing on phones is not documented).

## Files

- `linkedin-embed/prototype.patch`: the prototype (not applied; `git apply` on `main`)
- `linkedin-embed/capture.mjs`: capture and measurement script (Brave CDP, expects the static build on :3179)
- `linkedin-embed/measurements.json`: raw measurements
- `linkedin-embed/1-no-script.jpg`, `2-placeholder.jpg`: captures (full-page viewport 1100x1400; the loaded state is not committed because it shows a third party's post)

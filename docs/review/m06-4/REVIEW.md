# M06.4: other ways to name the papers (samples)

Issue [#140](https://github.com/Tavaressan/sakura-grove/issues/140). 2026-12-22. After the names along the papers (#133, [`../m06-1/`](../m06-1/REVIEW.md)), the owner found them strange and asked to see other ways before choosing.

**Status: samples only. Nothing in `src/` changes in this issue.** Each variant is a patch against `main` (3d80725) in [`variants/`](variants/); apply one with `git apply docs/review/m06-4/variants/<file>.patch`. Captured headless (Brave, CDP) on the static build, scene ready (`.scene-stage[data-ready="true"]`), tab visible, `#wishes` in view (`data-in-view="true"`); the md5 of every capture differs. Not seen on a real phone: 390×844 and 360×640 are emulated (touch on, 2×), and a tap is a dispatched touch event.

## The samples

Each board: 1440×900 idle and with the pointer on Delphos; 390×844 idle and after a tap on Delphos; 360×640 idle and after a tap; a close-up of the Delphos paper (also at 2×, `<variant>-close.jpg`). All side by side: [`compare-desktop.jpg`](compare-desktop.jpg), [`compare-phone.jpg`](compare-phone.jpg), [`compare-small.jpg`](compare-small.jpg).

| | Board | Close-up | Patch | Diff (src) |
|---|---|---|---|---|
| Today (#133) | [board-today.jpg](board-today.jpg) | [today-close.jpg](today-close.jpg) | none | none |
| (a) Label below | [board-a.jpg](board-a.jpg) | [a-close.jpg](a-close.jpg) | [a-label-below.patch](variants/a-label-below.patch) | CSS +42 −18, `Wishes.tsx` +3 |
| (b) Name in the card | [board-b.jpg](board-b.jpg) | [b-close.jpg](b-close.jpg) | [b-name-in-card.patch](variants/b-name-in-card.patch) | CSS +6 −40 |
| (c) No names | [board-c.jpg](board-c.jpg) | [c-close.jpg](c-close.jpg) | [c-no-names.patch](variants/c-no-names.patch) | CSS +2 −15 |
| (d) Tag at the top of the paper | [board-d.jpg](board-d.jpg) | [d-close.jpg](d-close.jpg) | [d-tag-on-paper.patch](variants/d-tag-on-paper.patch) | CSS +9 −10 |

The papers are the same in all: the link over each is untouched (same box, `max(--w, 2.75rem)` wide, full paper height), so what differs is only where the name is drawn.

### What each one is

- **(a) Label below.** The papers are clean. Under each, a small horizontal slip in the paper's colour with the name (Cormorant 600, 14.4 px; 12.8 px up to 30 rem wide, two lines if it must: "Gisele / Tavares"), like a museum label. The slip is `aria-hidden` (the link's own text is read) and takes no pointer. The card and the introduction move down 1.25 rem to leave room for the slips; the cord from a revealed paper runs behind its slip.
- **(b) Name in the card.** The papers are clean. The card that a paper reveals no longer sits under that paper: it takes the place of the introduction, so pointing at or focusing a paper swaps "Five projects / Pick a paper…" for its name, its line and "Read the case study". No cord. The revealed paper still calms and turns in the scene (that is the only sign of which one it is).
  - *What a touch visitor sees.* The brief says nothing shows before opening. As built, the first tap on a paper does what it does today (it reveals: the card swaps, the paper turns; the second tap opens), so the touch visitor sees clean papers and "Five projects", and learns a paper's name with one tap. Taking the first tap out (a tap opens at once) is a one-line change to `onPointerDown` in `Wishes.tsx`, not in this sample: then a touch visitor would see five unnamed papers and open them blind, which I do not recommend.
- **(c) No names.** As before #133: the link's text is moved out of sight (`text-indent: 100vw`), so the names are for screen readers; the card (name, line, link) is unchanged and shows on pointer, focus or first tap. Without the scene, the list shows the names as it does today (that CSS is untouched).
- **(d) Tag at the top of the paper (my own).** The name written horizontally just under the paper's pink band, as on a hand-written tag, the same size on every paper (about seven letters across the paper's width: 24 px on desktop, 12 px at 390, 11 px at 360), one word to a line ("UP / Barber", "Gisele / Tavares"), narrowing as the paper turns (`--face`). Why: it is the only one that keeps the names on the papers, as they were asked to be in #133, without turning the head; and horizontal text on a paper is how a paper is read. The cost is size: the paper is 44 px wide on a phone.

## Measures

Taken from the capture pixels (2×), not from the CSS. *Ink vs paper*: WCAG contrast between the darkest pixels of the name (1st percentile, so anti-aliasing is counted) and the median pixel of the name's box, for each of the five names (the range is shown). The card (name, line, link) is the same in every variant: **12.9:1**, ink on paper.

| | Name on screen | Ink vs paper (5 names) | Smallest text, 1440 / 390 / 360 | Every paper takes the tap? | At 360×640 |
|---|---|---|---|---|---|
| Today | along the paper, vertical | 11.2–11.4 at all sizes | 47–59 px / 21–26 px / 19–24 px (turned 90°) | yes | readable; the head turns |
| (a) | slip below | 12.9 (slip colour) | 14.4 px / 12.8 px / 12.8 px | yes, but not on the slip | readable; the slips are tight (the last two are 11 px apart at 390 and 4 px at 360) |
| (b) | none until pointed, focused or tapped | card 12.9 | no name on the papers | yes | five unnamed papers until a tap |
| (c) | none until pointed, focused or tapped | card 12.9 | no name on the papers | yes | as (b) |
| (d) | on the paper, horizontal | 11.4 at 1440; 10.7–11.4 at 390; 9.4–11.4 at 360 | 24 px / 12.0–12.3 px / 11.1–11.4 px | yes | the smallest: 11 px Cormorant, under the 12 px I would want on a phone |

**Does every paper still take the tap?** The same check on all of them, at all three sizes: the element at the centre of each paper, and at 12% of its height, is its link (`document.elementFromPoint`). Yes in every variant, and no variant touches the link or the paper's box (44 px wide on a phone, 2.75 rem, the minimum). In (a) a tap on the slip itself falls through to the scene (it is `pointer-events: none`, so the slip cannot steal a tap from a neighbour's paper); making the slip a second target would take a handler and I left it out. I tested taps by `elementFromPoint` and a dispatched tap on Delphos, not by hand on a device.

**Honest limits.** One run each, SwiftShader (software) rendering, so the papers' sway differs a little from shot to shot (the close-ups are not pixel-aligned across variants). The card's contrast was sampled by percentiles and is the same text for all.

## Cost

All four are CSS, but for (a) three lines of `Wishes.tsx`; none touches the scene, `Tanabata.tsx` or the camera. (c) and (b) remove code (net −13 and −34 lines of CSS); (d) is about the same size as today; (a) is the largest (+24 net) and adds an element per paper. I did not run the test suite on each variant (the patches are not merged, and I did not check whether any test reads the papers' CSS); `npm run validate` was run on the branch, with `src/` as in `main`.

## Recommendation

**(a) Label below**, if the names should stay visible; **(c) No names** if the owner would rather have the clean papers and the card.

- (a) fixes what was strange in #133 (names turned 90° along a swaying paper, which is read with the head) without losing what #133 gained (a visitor sees what a paper is before touching it, which matters most on a phone, where there is no hover). It reads 12.9:1 on its own plate, never smaller than 12.8 px, and the paper stays clean. Its costs: a second thing hanging under each paper, tight on a phone (the last two slips are 4 px apart at 360), and the card moves 1.25 rem lower, which at 360×640 still fits but with little to spare.
- (d) is the prettiest idea and the weakest on a phone (11 px, one word a line, on a paper 44 px wide). I would use it only if the papers were made wider, which is a scene change, not this issue.
- (b) alone loses the names for everyone on touch until a tap, and the cord that said which paper the card was about; it works better as a layer over (a) or (c) than by itself. Pointing at a paper also moves the card far from it on a 1440 screen, so the eye has to travel.
- (c) is the least code and the least risk, and it is what the site had before #133; its price is that the page says nothing about the papers until a visitor acts.

If the owner wants the lightest change that answers "strange", it is (c); if the owner wants the names kept in a way that is not strange, it is (a).

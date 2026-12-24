import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TEXTS } from "../../i18n/texts";
import { carouselState, snapPositions, stepTarget } from "./carousel";

// Scroll positions of three slides; the track scrolls 600 px.
const positions = [0, 424, 600];
const maxScroll = 600;

test("each slide stops centred in the view, within what the track scrolls", () => {
  // Three slides 400 px wide with a 24 px gap, in a track that shows 1000 px.
  const slides = [0, 424, 848].map((start) => ({ start, width: 400 }));
  const max = 848 + 400 - 1000;
  assert.deepEqual(snapPositions(slides, 1000, max), [0, 124, 248]);
  // Every slide gets its own place, so every dot moves the track.
  assert.equal(new Set(snapPositions(slides, 1000, max)).size, 3);
});

test("the current slide is the one whose start is nearest the scroll", () => {
  assert.deepEqual(carouselState({ positions, scrollLeft: 0, maxScroll }), {
    index: 0,
    atStart: true,
    atEnd: false,
  });
  assert.equal(carouselState({ positions, scrollLeft: 200, maxScroll }).index, 0);
  assert.equal(carouselState({ positions, scrollLeft: 220, maxScroll }).index, 1);
  assert.equal(carouselState({ positions, scrollLeft: 520, maxScroll }).index, 2);
});

test("at the end of the track the last slide is current", () => {
  assert.deepEqual(carouselState({ positions, scrollLeft: maxScroll, maxScroll }), {
    index: 2,
    atStart: false,
    atEnd: true,
  });
});

test("a track that fits on screen is at the start and at the end", () => {
  const s = carouselState({ positions: [0, 0], scrollLeft: 0, maxScroll: 0 });
  assert.equal(s.atStart, true);
  assert.equal(s.atEnd, true);
});

test("next goes to the first slide after the scroll, previous to the last one before it", () => {
  assert.equal(stepTarget(positions, 0, 1), 1);
  assert.equal(stepTarget(positions, 424, 1), 2);
  assert.equal(stepTarget(positions, 424, -1), 0);
  assert.equal(stepTarget(positions, maxScroll, -1), 1);
  // Between two slides, either way goes to a neighbour.
  assert.equal(stepTarget(positions, 500, 1), 2);
  assert.equal(stepTarget(positions, 500, -1), 1);
  assert.equal(stepTarget(positions, 0, -1), 0);
});

test("the carousel is a labelled region whose buttons say what they do, and it respects reduced motion", () => {
  const source = readFileSync(new URL("./Carousel.tsx", import.meta.url), "utf8");
  assert.match(source, /aria-roledescription="carousel"/);
  assert.match(source, /aria-label=\{label\}/);
  assert.match(source, /aria-label=\{texts\.previous\}/);
  assert.match(source, /aria-label=\{texts\.nextImage\}/);
  assert.match(source, /aria-label=\{texts\.showImage\(i \+ 1, figures\.length\)\}/);
  const { caseStudy } = TEXTS.en;
  assert.equal(caseStudy.previous, "Previous image");
  assert.equal(caseStudy.nextImage, "Next image");
  assert.equal(caseStudy.showImage(1, 3), "Show image 1 of 3");
  assert.match(source, /prefers-reduced-motion: reduce/);
});

test("without JavaScript the images stay a strip: the controls only appear once hydrated", () => {
  const source = readFileSync(new URL("./Carousel.tsx", import.meta.url), "utf8");
  assert.match(source, /useSyncExternalStore/);
  assert.match(source, /hydrated \?/);
  const css = readFileSync(new URL("./case-study.css", import.meta.url), "utf8");
  assert.match(css, /scroll-snap-type:\s*x mandatory/);
});

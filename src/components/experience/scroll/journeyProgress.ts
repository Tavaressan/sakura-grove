// Native scroll progress source. Reads the page scroll position and exposes a
// clamped, normalized journey progress (0..1). It never touches the camera, and scrolls only to
// keep the view when the screen changes size: what holds a scroll at the stops is
// JourneyStops.tsx.

/** Id of the tall track element whose scroll range drives the journey. */
export const JOURNEY_TRACK_ID = "arrival";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

// Measurements are cached and refreshed on resize: reading offsetHeight on every
// scroll event would force layout. The range uses the same boxes as the CSS
// (track height minus the room of the sticky stage: its height and its negative
// margin, the small viewport, however tall it is under a toolbar), so it matches the
// anchors.
let range = 0;
/** The progress of the last scroll, before any resize. */
let place = 0;

function measure() {
  const track = document.getElementById(JOURNEY_TRACK_ID);
  const sticky = track?.querySelector<HTMLElement>("[data-journey-stage]");
  range =
    track && sticky
      ? track.offsetHeight -
        sticky.offsetHeight -
        parseFloat(getComputedStyle(sticky).marginBottom)
      : 0;
}

/** The scroll (px) of the whole journey: a waypoint's `at` times it is where it is. */
export function journeyRange(): number {
  if (range <= 0) measure();
  return Math.max(0, range);
}

/** Progress through the track: 0 when its top meets the viewport top, 1 at the end of its range. */
export function readJourneyProgress(): number {
  if (typeof document === "undefined") return 0;
  // Sem a cena o trilho encolhe para uma tela, sem resize que refaça a medida.
  if (document.documentElement.dataset.scene === "static") return 0;
  const track = document.getElementById(JOURNEY_TRACK_ID);
  if (!track) return 0;
  if (range <= 0) measure();
  if (range <= 0) return 0;
  return clamp01(-track.getBoundingClientRect().top / range);
}

/**
 * The track is measured in screens: when the screen changes size (a phone that turns, a
 * window) the same scroll is another view. Puts the visitor back at the one they were at.
 */
function measureAgain() {
  const before = range;
  measure();
  if (before > 0 && range > 0 && Math.abs(range - before) > 1)
    window.scrollTo({ top: place * range, behavior: "instant" });
}

/** Calls `listener` (with the new progress) on scroll/resize. Passive listeners only. */
export function subscribeJourneyProgress(
  listener: (progress: number) => void,
): () => void {
  measure();
  place = readJourneyProgress();
  const onScroll = () => {
    place = readJourneyProgress();
    listener(place);
  };
  const onResize = () => {
    measureAgain();
    listener(readJourneyProgress());
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  // The track height depends on prefers-reduced-motion (CSS), which can change
  // without a resize: re-measure so the progress range stays in sync.
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onResize);
  return () => {
    mq.removeEventListener("change", onResize);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
  };
}

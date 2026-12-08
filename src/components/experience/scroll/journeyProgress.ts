// Native scroll progress source. Reads the page scroll position and exposes a
// clamped, normalized journey progress (0..1). It never touches the camera and
// never prevents or redirects scrolling: the browser stays in charge of input.

/** Id of the tall track element whose scroll range drives the journey. */
export const JOURNEY_TRACK_ID = "arrival";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Progress through the track: 0 when its top meets the viewport top, 1 when its end does. */
export function readJourneyProgress(): number {
  if (typeof document === "undefined") return 0;
  const track = document.getElementById(JOURNEY_TRACK_ID);
  if (!track) return 0;
  const range = track.offsetHeight - window.innerHeight;
  if (range <= 0) return 0;
  return clamp01(-track.getBoundingClientRect().top / range);
}

/** Calls `listener` (with the new progress) on scroll/resize. Passive listeners only. */
export function subscribeJourneyProgress(
  listener: (progress: number) => void,
): () => void {
  const notify = () => listener(readJourneyProgress());
  window.addEventListener("scroll", notify, { passive: true });
  window.addEventListener("resize", notify, { passive: true });
  return () => {
    window.removeEventListener("scroll", notify);
    window.removeEventListener("resize", notify);
  };
}

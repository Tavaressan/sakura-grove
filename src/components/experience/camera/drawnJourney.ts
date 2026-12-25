// The journey progress the camera was last drawn at: the scroll, smoothed as the camera
// follows it, or snapped to a waypoint with reduced motion. JourneyCamera writes it; the
// scene reads it every frame, so what it places agrees with the view on screen.
let drawn = 0;

export const drawnJourney = () => drawn;

export function setDrawnJourney(progress: number) {
  drawn = progress;
}

// How far (m) the camera was from what it looks at: where the lens focuses
// (scene/post/PostEffects.tsx).
let focus = 1;

export const drawnFocus = () => focus;

export function setDrawnFocus(meters: number) {
  focus = meters;
}

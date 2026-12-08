import { WAYPOINTS, type Waypoint } from "./waypoints";

export type CameraPose = {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
};

/** Controlled ease: gentle start and end, no overshoot, no snapping. */
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Samples the pose for a progress value. Pure: writes only into `out`. */
export function sampleJourney(
  progress: number,
  out: CameraPose,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): CameraPose {
  const p = Math.min(1, Math.max(0, progress));
  let from = waypoints[0];
  let to = waypoints[0];
  let t = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    const start = a.at + a.hold;
    if (p <= start) {
      from = to = a; // resting inside (or before) a's plateau
      break;
    }
    if (p < b.at) {
      from = a;
      to = b;
      t = easeInOutCubic((p - start) / (b.at - start));
      break;
    }
    from = to = b; // reached b; the next segment may override
  }
  for (let k = 0; k < 3; k++) {
    out.position[k] = lerp(from.position[k], to.position[k], t);
    out.target[k] = lerp(from.target[k], to.target[k], t);
  }
  out.fov = lerp(from.fov, to.fov, t);
  return out;
}

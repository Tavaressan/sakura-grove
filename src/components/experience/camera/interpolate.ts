import { WAYPOINTS, type Waypoint } from "./waypoints";

export type CameraPose = {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
  /** Interpolated floor for the horizontal fov in degrees; 0 means none. */
  minHfov: number;
};

/** Controlled ease: gentle start and end, no overshoot, no snapping. */
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/**
 * A saída da abertura: anda com a rolagem desde o primeiro pixel e só chega devagar. Com o
 * começo suave das outras, a página parecia presa por quase uma tela.
 */
const easeFromTop = (t: number) => t * (1 + t * (1 - t));

/** Dev-only guard: each plateau must end before the next waypoint arrives. */
export function assertWaypointOrder(waypoints: readonly Waypoint[]) {
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    if (!(a.at + a.hold < waypoints[i + 1].at)) {
      throw new Error(
        `Waypoint "${a.id}": at + hold (${a.at + a.hold}) must be < next.at (${waypoints[i + 1].at})`,
      );
    }
  }
}
if (process.env.NODE_ENV !== "production") assertWaypointOrder(WAYPOINTS);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** From a to b, along a quadratic curve through `via` when there is one. */
const bend = (a: number, via: number | undefined, b: number, t: number) =>
  via === undefined ? lerp(a, b, t) : lerp(lerp(a, via, t), lerp(via, b, t), t);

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
      t = (i === 0 ? easeFromTop : easeInOutCubic)((p - start) / (b.at - start));
      break;
    }
    from = to = b; // reached b; the next segment may override
  }
  // Quadratic curves through `to.via` and `to.targetVia` when it has them; resting,
  // from === to and t = 0.
  const via = from !== to ? to.via : undefined;
  const targetVia = from !== to ? to.targetVia : undefined;
  for (let k = 0; k < 3; k++) {
    out.position[k] = bend(from.position[k], via?.[k], to.position[k], t);
    out.target[k] = bend(from.target[k], targetVia?.[k], to.target[k], t);
  }
  out.fov = lerp(from.fov, to.fov, t);
  out.minHfov = lerp(from.minHfov ?? 0, to.minHfov ?? 0, t);
  return out;
}

const DEG = Math.PI / 180;
/** Vertical fov (degrees) that yields the given horizontal fov at `aspect`. */
const vfovForHfov = (hfov: number, aspect: number) =>
  (2 * Math.atan(Math.tan((hfov * DEG) / 2) / aspect)) / DEG;

/**
 * The vertical fov (degrees) of a pose at a viewport aspect. On portrait viewports it
 * widens until the horizontal span reaches the pose's floor, so the subject still fits.
 */
export const cameraFov = (pose: CameraPose, aspect: number) =>
  pose.minHfov > 0
    ? Math.max(pose.fov, vfovForHfov(pose.minHfov, aspect))
    : pose.fov;

/**
 * Reduced-motion policy: no travel. Returns the progress of the waypoint
 * nearest to `progress`, so the camera jumps (never glides) between the
 * composed views as the visitor reaches each destination.
 */
export function snapToWaypoint(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): number {
  let best = waypoints[0].at;
  for (const w of waypoints) {
    if (Math.abs(w.at - progress) < Math.abs(best - progress)) best = w.at;
  }
  return best;
}

import type { Vector3Tuple } from "three";

/**
 * A point of interest on the journey. The camera arrives at `at` and rests
 * until `at + hold` (a plateau in progress space). Scrolling is never blocked:
 * the plateau only means the view stays composed while the visitor scrolls on.
 */
export type Waypoint = {
  id: string;
  /** Normalized journey progress (0..1) where the camera arrives. */
  at: number;
  /** Progress span the camera rests in before moving on. */
  hold: number;
  position: Vector3Tuple;
  target: Vector3Tuple;
  fov: number;
};

// Placeholder coordinates against the bootstrap scene; the blockout (#3) will
// export the real key positions and fine alignment happens in later issues.
export const WAYPOINTS: readonly Waypoint[] = [
  { id: "arrival", at: 0, hold: 0.15, position: [0, 1.6, 6], target: [0, 1.2, 0], fov: 45 },
  { id: "grove", at: 0.5, hold: 0.1, position: [-3.5, 1.5, 4], target: [0, 1.3, 0], fov: 42 },
  { id: "profile", at: 1, hold: 0, position: [6, 1.4, 1], target: [0, 1.2, 0], fov: 38 },
];

/**
 * Scroll destinations for direct navigation: each id is an element in the page
 * whose position matches the waypoint progress (see `.journey-anchor`).
 */
export const DESTINATIONS = WAYPOINTS.map(({ id, at }) => ({ id, at }));

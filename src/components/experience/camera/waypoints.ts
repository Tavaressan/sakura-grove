import type { Vector3Tuple } from "three";
import {
  CHARACTER_HEIGHT,
  CHARACTER_POSITION,
  SAKURA_CANOPY_CENTER,
  SUGGESTED_FRONTAL_CAMERA,
  pathCenterX,
  type Vec3,
} from "../scene/layout";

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

const add = (a: Vec3, d: Vec3): Vector3Tuple => [
  a[0] + d[0],
  a[1] + d[1],
  a[2] + d[2],
];
const mix = (a: Vec3, b: Vec3, t: number): Vector3Tuple => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const mutable = (a: Vec3): Vector3Tuple => [a[0], a[1], a[2]];

// Waypoints are derived from the blockout layout (scene/layout.ts), which this
// module only reads. Frontal leaves negative space on the left for the hero
// copy; the grove view follows the path; profile is a side view of the character.
const PATH_AHEAD: Vec3 = [pathCenterX(-8), 1.8, -8];
const PROFILE_FOCUS: Vec3 = [
  CHARACTER_POSITION[0],
  CHARACTER_HEIGHT * 0.6,
  CHARACTER_POSITION[2],
];

export const WAYPOINTS: readonly Waypoint[] = [
  {
    id: "arrival",
    at: 0,
    hold: 0.15,
    position: mutable(SUGGESTED_FRONTAL_CAMERA.position),
    target: mutable(SUGGESTED_FRONTAL_CAMERA.lookAt),
    fov: 45,
  },
  {
    id: "grove",
    at: 0.5,
    hold: 0.1,
    // Standing on the path, looking down it toward the canopy.
    position: [pathCenterX(4.5) - 1.2, 1.5, 4.5],
    target: mix(PATH_AHEAD, SAKURA_CANOPY_CENTER, 0.35),
    fov: 42,
  },
  {
    id: "profile",
    at: 1,
    hold: 0,
    // Character faces +Z, so its profile is seen from the +X side.
    position: add(CHARACTER_POSITION, [4.6, 1.3 - CHARACTER_POSITION[1], 0.4]),
    target: mutable(PROFILE_FOCUS),
    fov: 38,
  },
];

/** Human-readable names of the destinations (anchor labels for assistive tech). */
export const DESTINATION_LABELS: Record<string, string> = {
  arrival: "Arrival",
  grove: "The grove",
  profile: "Profile view",
};

/**
 * Scroll destinations for direct navigation: each id is an element in the page
 * whose position matches the waypoint progress (see `.journey-anchor`).
 */
export const DESTINATIONS = WAYPOINTS.map(({ id, at }) => ({ id, at }));

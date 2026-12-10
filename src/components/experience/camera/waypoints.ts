import type { Vector3Tuple } from "three";
import {
  CHARACTER_FACING_Y,
  CHARACTER_POSITION,
  SAKURA_POSITION,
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
  /**
   * Optional floor for the horizontal field of view, in degrees. On narrow
   * (portrait) viewports the camera widens the vertical fov until the
   * horizontal span reaches it, so the composed subject still fits. Keyed on
   * the aspect ratio, not the quality profile. Absent means no floor.
   */
  minHfov?: number;
  /** Overrides for viewports below `NARROW_ASPECT`, where the copy needs room. */
  narrow?: Partial<Pick<Waypoint, "position" | "target" | "fov" | "minHfov">>;
};

/** A point given from where the character stands, in world axes. */
const fromCharacter = (x: number, y: number, z: number): Vector3Tuple => [
  CHARACTER_POSITION[0] + x,
  CHARACTER_POSITION[1] + y,
  CHARACTER_POSITION[2] + z,
];
/** The same in his own axes: ahead of him, to his right, and above the ground. */
const besideCharacter = (
  ahead: number,
  right: number,
  up: number,
): Vector3Tuple => {
  const sin = Math.sin(CHARACTER_FACING_Y);
  const cos = Math.cos(CHARACTER_FACING_Y);
  return fromCharacter(
    ahead * sin - right * cos,
    up,
    ahead * cos + right * sin,
  );
};
/** A point over the line from the character (0) to the sakura (1). */
const towardSakura = (t: number, y: number): Vector3Tuple => [
  CHARACTER_POSITION[0] + (SAKURA_POSITION[0] - CHARACTER_POSITION[0]) * t,
  y,
  CHARACTER_POSITION[2] + (SAKURA_POSITION[2] - CHARACTER_POSITION[2]) * t,
];

export const WAYPOINTS: readonly Waypoint[] = [
  {
    id: "arrival",
    at: 0,
    hold: 0.15,
    position: fromCharacter(-0.35, 1.55, 4.6),
    target: fromCharacter(-0.1, 1.45, 0),
    fov: 42,
    narrow: {
      // Far enough back for the crown of the sakura, and aimed low so that his feet
      // stay above the copy.
      position: fromCharacter(-1.25, 1.5, 4.8),
      target: fromCharacter(0.6, 0.7, 0),
      fov: 57,
      minHfov: 35,
    },
  },
  {
    id: "grove",
    at: 0.5,
    hold: 0.1,
    position: fromCharacter(-2.6, 1.7, 4.4),
    target: towardSakura(0.55, 1.9),
    fov: 42,
    minHfov: 34,
  },
  {
    id: "profile",
    at: 1,
    hold: 0,
    // Square to his right side (POSE-001), under the tree.
    position: besideCharacter(0.15, 4.2, 1.45),
    target: besideCharacter(0.15, 0, 1.3),
    fov: 40,
    minHfov: 24,
  },
];

/** Width / height below which the hero copy and the character cannot sit side by side. */
const NARROW_ASPECT = 1.4;
const NARROW_WAYPOINTS: readonly Waypoint[] = WAYPOINTS.map((w) => ({
  ...w,
  ...w.narrow,
}));

/** The waypoints for a viewport aspect ratio. Progress values never differ. */
export const waypointsFor = (aspect: number) =>
  aspect < NARROW_ASPECT ? NARROW_WAYPOINTS : WAYPOINTS;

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

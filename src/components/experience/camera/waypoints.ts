import type { Vector3Tuple } from "three";
import {
  CHARACTER_HEIGHT,
  CHARACTER_POSITION,
  SAKURA_CANOPY_CENTER,
  SAKURA_POSITION,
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
  /**
   * Optional floor for the horizontal field of view, in degrees. On narrow
   * (portrait) viewports the camera widens the vertical fov until the
   * horizontal span reaches it, so the composed subject still fits. Keyed on
   * the aspect ratio, not the quality profile. Absent means no floor.
   */
  minHfov?: number;
  /** Overrides for viewports below `NARROW_ASPECT`, where the copy needs room. */
  narrow?: { target?: Vector3Tuple; minHfov?: number };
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
// Profile frames the character and the sakura canopy together. The focus sits
// between the character's chest and the canopy center; the camera stands on the
// -X side looking along +X, so the character is seen in profile (it faces +Z)
// and the canopy rises behind it, to the left of the character.
const PROFILE_FOV = 40;
// Vertical reach of the blossoms above the canopy center, mirroring the
// cluster layout in scene/Sakura.tsx (layout.ts has no canopy radius).
const CANOPY_REACH = 2.4;
const PROFILE_FOCUS: Vec3 = mix(
  [CHARACTER_POSITION[0], CHARACTER_HEIGHT * 0.6, CHARACTER_POSITION[2]],
  SAKURA_CANOPY_CENTER,
  0.5,
);
// Distance at which feet and canopy top both fit vertically, with 10% margin.
const PROFILE_HALF_HEIGHT =
  1.1 *
  Math.max(
    SAKURA_CANOPY_CENTER[1] + CANOPY_REACH - PROFILE_FOCUS[1],
    PROFILE_FOCUS[1] - SAKURA_POSITION[1],
  );
const PROFILE_DISTANCE =
  PROFILE_HALF_HEIGHT / Math.tan((PROFILE_FOV * Math.PI) / 360);
const PROFILE_DIRECTION: Vec3 = [-1, 0.06, 0.2];
const PROFILE_SCALE = PROFILE_DISTANCE / Math.hypot(...PROFILE_DIRECTION);
const PROFILE_OFFSET: Vec3 = [
  PROFILE_DIRECTION[0] * PROFILE_SCALE,
  PROFILE_DIRECTION[1] * PROFILE_SCALE,
  PROFILE_DIRECTION[2] * PROFILE_SCALE,
];

export const WAYPOINTS: readonly Waypoint[] = [
  {
    id: "arrival",
    at: 0,
    hold: 0.15,
    position: mutable(SUGGESTED_FRONTAL_CAMERA.position),
    target: mutable(SUGGESTED_FRONTAL_CAMERA.lookAt),
    fov: 45,
    narrow: { target: mutable(SUGGESTED_FRONTAL_CAMERA.lookAtNarrow), minHfov: 26 },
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
    position: add(PROFILE_FOCUS, PROFILE_OFFSET),
    target: mutable(PROFILE_FOCUS),
    fov: PROFILE_FOV,
    // Horizontal span (z) from the character to the far side of the canopy.
    minHfov: 32,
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

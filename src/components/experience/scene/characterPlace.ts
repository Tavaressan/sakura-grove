import { snapToWaypoint } from "../camera/interpolate";
import { WAYPOINTS, type Waypoint } from "../camera/waypoints";
import type { CharacterState } from "./characterAnimator";
import {
  CHARACTER_FACING_Y,
  CHARACTER_POSITION,
  RISE_FACING_Y,
  RISE_POSITION,
  type Vec3,
} from "./layout";

/** Where the character can be: by the sakura, beside the path, or on the rise. */
export type CharacterPlace = "path" | "rise";

export const PLACES: Record<
  CharacterPlace,
  { position: Vec3; facingY: number }
> = {
  path: { position: CHARACTER_POSITION, facingY: CHARACTER_FACING_Y },
  rise: { position: RISE_POSITION, facingY: RISE_FACING_Y },
};

const at = (waypoints: readonly Waypoint[], id: string) => {
  const w = waypoints.find((w) => w.id === id);
  if (!w) throw new Error(`No "${id}" waypoint`);
  return w.at;
};

/**
 * Where he is at a journey progress: by the sakura until the camera reaches the wishes,
 * on the rise from then on (D11). At the wishes and the companion neither place is in
 * frame, so he is never seen to move (characterPlace.test.ts). Pass the progress the
 * camera is drawn at, not the scroll: the camera lags it.
 */
export function characterPlace(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): CharacterPlace {
  return progress < at(waypoints, "wishes") ? "path" : "rise";
}

const STATES: Record<string, CharacterState> = {
  profile: "LookAtSakura",
  katawaredoki: "LyingDown",
  constellations: "LyingDown",
  "night-sky": "LyingDown",
  // Up again at the dawn (#165): LyingDown rewinds, so he stands up in the clip.
  horizon: "Idle",
};

/**
 * The clip of the view nearest to a journey progress: he reaches for the blossom at the
 * profile, lies down with the hat beside him from #katawaredoki to the constellations,
 * and stands facing the camera, the sun behind him, at the horizon.
 */
export function characterState(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): CharacterState {
  const nearest = snapToWaypoint(progress, waypoints);
  const id = waypoints.find((w) => w.at === nearest)?.id ?? "";
  return STATES[id] ?? "Idle";
}

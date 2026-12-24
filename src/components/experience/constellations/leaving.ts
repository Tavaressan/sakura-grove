import { snapToWaypoint } from "../camera/interpolate";
import { WAYPOINTS } from "../camera/waypoints";

const NIGHT = WAYPOINTS.find((w) => w.id === "constellations")!;

/**
 * Whether the star buttons are gone at a journey progress (D12): from halfway to the
 * turning sky on, where it becomes the nearest view and the reduced-motion camera jumps to it.
 */
export const starsHaveLeft = (progress: number) =>
  snapToWaypoint(progress) > NIGHT.at;

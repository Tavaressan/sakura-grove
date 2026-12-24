/**
 * How far from a star a tap still picks it, px. The stars of a phone are too close for
 * 44 px targets each (skyLayout.ts), so the nearest one answers for the sky around it.
 */
export const TAP_REACH = 44;

/** The star nearest to a point of the screen, or null when none is within reach. */
export function nearestStar<Star extends { x: number; y: number }>(
  stars: Iterable<Star>,
  x: number,
  y: number,
): Star | null {
  let nearest: Star | null = null;
  let reach = TAP_REACH;
  for (const star of stars) {
    const distance = Math.hypot(star.x - x, star.y - y);
    if (distance > reach) continue;
    nearest = star;
    reach = distance;
  }
  return nearest;
}

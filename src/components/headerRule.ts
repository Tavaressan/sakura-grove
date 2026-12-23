/** Scroll (px) from the top inside which the header always shows: the opening. */
export const HEADER_TOP_ZONE = 48;
/** Scroll change (px) below which the state holds, so tiny moves do not flicker it. */
export const HEADER_THRESHOLD = 8;

export type HeaderInput = {
  hidden: boolean;
  y: number;
  lastY: number;
  atEnd: boolean;
};

/** Hides while scrolling down, shows while scrolling up, always at the top and the end. */
export function nextHeaderHidden({ hidden, y, lastY, atEnd }: HeaderInput) {
  if (y <= HEADER_TOP_ZONE || atEnd) return false;
  const delta = y - lastY;
  if (Math.abs(delta) < HEADER_THRESHOLD) return hidden;
  return delta > 0;
}

/** Time of day (0 afternoon, 1 night) from which the header's ink turns light. */
export const INK_LIGHT_FROM = 0.75;

/** Dark ink over the daylight sky and the dawn, light over the night: follows the time of
 * day the sky shows (skyTimeOfDay in scene/timeOfDay.ts). */
export const headerInkIsDark = (time: number) => time < INK_LIGHT_FROM;

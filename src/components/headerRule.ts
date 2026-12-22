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

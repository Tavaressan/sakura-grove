// Keeps the scene fluid: when the frames take too long, it takes away what
// weighs, one level at a time, and stops where that no longer helps.

/**
 * O que cada nível desenha. Os pixels saem primeiro: pesam em todas as cenas. A lente só pesa
 * nas três vistas próximas, e a decisão costuma cair na abertura, onde ela está fechada:
 * tirada antes, sairia sem ter culpa, e não voltaria.
 */
export const LEVELS = [
  { lens: 1, share: 1 },
  { lens: 1, share: 0.85 },
  { lens: 1, share: 0.7 },
  { lens: 0, share: 0.7 },
] as const;

/** Frames measured before each decision. */
const WINDOW = 80;
/** Frames longer than this (s) on average are too slow: under 54 per second. */
const SLOW = 1 / 54;
/** How much faster (share) a level must be to be worth what it takes away. */
const WORTH = 0.08;
/** A longer frame (s) is a pause (a hidden tab, a download), not the drawing. */
const PAUSE = 0.25;
/** The most (s) one frame counts for: a few hitches do not make a slow device. */
const HITCH = 0.05;
/** How many measures in a row must be slow. */
const TWICE = 2;

/**
 * `step` takes the seconds of a frame and gives the level to draw at: 0 is everything. If
 * a level brings nothing, it tries the next, and when none does (a screen or a battery saver
 * capped at 30 per second), it goes back and leaves it. It never climbs again: an effect that comes and goes is worse than
 * one that is not there.
 */
export function createGovernor(levels: number) {
  let level = 0;
  /** The last level that helped. */
  let kept = 0;
  let settled = false;
  /** The time of a frame at the level kept, until another shows what it brings. */
  let previous: number | null = null;
  let slow = 0;
  let frames = 0;
  let time = 0;
  return (seconds: number): number => {
    if (settled || seconds > PAUSE || seconds <= 0) return level;
    // A média, e não a mediana: a 45 por segundo numa tela de 60, a maioria dos quadros
    // ainda chega a tempo.
    frames += 1;
    time += Math.min(seconds, HITCH);
    if (frames < WINDOW) return level;
    const mean = time / frames;
    frames = time = 0;
    if (previous !== null && mean > previous * (1 - WORTH)) {
      // Um nível pode não mudar nada aqui (a lente fechada numa vista aberta): vale o próximo.
      if (level < levels - 1) level += 1;
      else {
        level = kept;
        settled = true;
      }
      return level;
    }
    kept = level;
    previous = null;
    slow = mean > SLOW ? slow + 1 : 0;
    if (slow >= TWICE && level < levels - 1) {
      previous = mean;
      slow = 0;
      level += 1;
    }
    return level;
  };
}

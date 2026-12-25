// One scroll gesture takes the visitor to the next stop at most, and another one goes on
// from there. Pure: positions in px, times in ms. JourneyStops.tsx feeds it the wheel and
// the keys; on a touch screen the browser does the same with CSS snap points (globals.css).

/** Silence (ms) that ends a gesture: the finger went back to the top of the wheel. */
const GESTURE_GAP = 200;
/** A gesture still pushing this long (ms) after it was held at a stop goes on. */
const INSISTS_AFTER = 900;
/** The share of its first strength a push keeps; the momentum of a trackpad has lost it. */
const STILL_PUSHING = 0.6;
/** A trackpad pushed again over its own momentum: how much stronger, and since when (ms). */
const PUSHED_AGAIN = { times: 3, more: 12, after: 250 };
/**
 * Time (ms) between two events of a trackpad. When the page is late the browser adds up those
 * it owes in one, as strong as a new push: over the time it took, it is not.
 */
const EVENT_EVERY = 16;

export type Push = {
  /** When (ms), how far (px, down is positive) and where the page is (px). */
  time: number;
  delta: number;
  y: number;
  /** For a key: a press starts a gesture, its repeats belong to it. */
  starts?: boolean;
};

/** How far a push goes, and how far for the time since the one before. */
type Strength = { delta: number; pace: number };
type Held = { at: number; since: number; strength: number; weakest: Strength };

const muchStronger = (now: number, before: number) =>
  now > before * PUSHED_AGAIN.times + PUSHED_AGAIN.more;

/** The first stop past `y` in a direction, or none. */
export function stopPast(stops: readonly number[], y: number, direction: number) {
  // Um pixel de folga: o navegador arredonda a posição da rolagem.
  const ahead = stops.filter((s) => (s - y) * direction > 1);
  if (!ahead.length) return null;
  return direction > 0 ? Math.min(...ahead) : Math.max(...ahead);
}

export function createStopGate() {
  let last = -Infinity;
  let direction = 0;
  let planned = 0;
  let limit: number | null = null;
  let held: Held | null = null;

  const begin = (from: number, stops: readonly number[]) => {
    planned = from;
    limit = stopPast(stops, from, direction);
    held = null;
  };

  /** Whether the visitor asks to leave the stop that holds them. */
  const pushesOn = (h: Held, { delta, pace }: Strength, time: number, repeats: boolean) => {
    const waited = time - h.since;
    const again =
      waited > PUSHED_AGAIN.after &&
      muchStronger(delta, h.weakest.delta) &&
      muchStronger(pace, h.weakest.pace);
    h.weakest = {
      delta: Math.min(h.weakest.delta, delta),
      pace: Math.min(h.weakest.pace, pace),
    };
    if (repeats) return false;
    return again || (waited > INSISTS_AFTER && delta >= h.strength * STILL_PUSHING);
  };

  return {
    /** Where the page should go for a push: never past the next stop in one gesture. */
    push({ time, delta, y, starts }: Push, stops: readonly number[]): number {
      const turned = Math.sign(delta);
      const far = Math.abs(delta);
      const strength = {
        delta: far,
        pace: far * Math.min(1, EVENT_EVERY / Math.max(1, time - last)),
      };
      const fresh = starts ?? time - last > GESTURE_GAP;
      last = time;
      if (turned !== direction) {
        direction = turned;
        begin(y, stops);
      } else if (fresh) {
        // Ainda chegando à parada que o segurou: o gesto novo parte dela, não de antes dela.
        begin(held ? held.at : y, stops);
      } else if (held) {
        if (!pushesOn(held, strength, time, starts === false)) return held.at;
        begin(held.at, stops);
      }
      planned += delta;
      if (limit !== null && (planned - limit) * direction >= 0) {
        held = { at: limit, since: time, strength: far, weakest: strength };
        return limit;
      }
      return planned;
    },
    /** The page moved by other means (a link, the scroll bar): the gesture is over. */
    reset() {
      last = -Infinity;
      direction = 0;
      held = null;
    },
  };
}

/**
 * How far (share of the screen) a scroll leaves a stop before it counts as leaving: a
 * brush of the trackpad does not, one notch of a wheel (about 100 px) does.
 */
const NUDGE = 0.04;

/**
 * Where the page rests after a gesture that ended between two stops: the one ahead, or
 * the one behind if it barely left it. None at a stop. A key always means to go: its
 * `nudge` is 0.
 */
export function restingPlace(
  stops: readonly number[],
  y: number,
  direction: number,
  screen: number,
  nudge = NUDGE,
): number | null {
  if (stops.some((s) => Math.abs(y - s) <= 1)) return null;
  const behind = stopPast(stops, y, -direction);
  if (behind !== null && Math.abs(y - behind) < screen * nudge) return behind;
  return stopPast(stops, y, direction);
}

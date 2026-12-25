// The one hand that moves the page from the script: it follows the wheel (`follow`) or
// takes the visitor to a stop at walking pace (`travel`). The visitor always wins: any
// other scroll, a finger or a key ends it.

/** Time constant (s) with which the page follows the wheel. */
const FOLLOW_TAU = 0.075;
/** How far (px) the page may be from where it was put before someone else has moved it. */
const MOVED_BY_OTHERS = 3;

/**
 * How long (ms) the walk of a distance takes, in screens: about 2 s to a near stop, and
 * up to 7 s for the long ones, in which the petals rise as the night falls, or the day breaks.
 */
export const travelTime = (screens: number) =>
  Math.min(7000, 900 + 520 * Math.abs(screens) + 210 * Math.abs(screens) ** 3);

/**
 * The way from 0 to 1 (`t` too), gentle at both ends. It starts at the speed the page
 * already has (`speed`, in the same units), so taking over from the wheel does not jolt;
 * never so fast that it would pass its end and come back.
 */
export function easeTravel(t: number, speed = 0) {
  const v = Math.min(3, Math.max(0, speed));
  return t * (v + t * (3 - 2 * v + t * (v - 2)));
}

type Move =
  | { kind: "follow"; to: number }
  | { kind: "travel"; from: number; to: number; start: number; ms: number; speed: number };

let move: Move | null = null;
let placed = 0;
let frame = 0;
let before = 0;
/** Where the move is, with the fraction of a pixel the browser drops, and its speed (px/ms). */
let position = 0;
let speed = 0;
let arrived: (() => void) | null = null;

const root = () => document.documentElement;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function place(y: number) {
  window.scrollTo({ top: y, behavior: "instant" });
  // O que o navegador de fato aplicou: ele arredonda e respeita o fim da página.
  placed = window.scrollY;
}

/** Ends whatever moves the page, where it is. */
export function stopGliding() {
  if (!move) return;
  move = null;
  cancelAnimationFrame(frame);
  root().style.removeProperty("scroll-snap-type");
  const done = arrived;
  arrived = null;
  done?.();
}

function step(now: number) {
  if (!move) return;
  if (Math.abs(window.scrollY - placed) > MOVED_BY_OTHERS) return stopGliding();
  const seconds = Math.min(0.05, Math.max(0, (now - before) / 1000));
  before = now;
  let y: number;
  if (move.kind === "follow") {
    const rest = move.to - position;
    y = Math.abs(rest) < 0.5 ? move.to : position + rest * (1 - Math.exp(-seconds / FOLLOW_TAU));
  } else {
    const t = Math.min(1, Math.max(0, (now - move.start) / move.ms));
    y = move.from + (move.to - move.from) * easeTravel(t, move.speed);
    if (t === 1) y = move.to;
  }
  if (seconds > 0) speed = (y - position) / (seconds * 1000);
  position = y;
  place(y);
  if (y === move.to) return stopGliding();
  frame = requestAnimationFrame(step);
}

function start(next: Move) {
  const going = move !== null;
  move = next;
  if (going) return;
  placed = position = window.scrollY;
  speed = 0;
  before = performance.now();
  frame = requestAnimationFrame(step);
}

export function follow(to: number) {
  if (reduced()) return place(to);
  start({ kind: "follow", to });
}

/** Walks to a place in the page; `then` runs when it gets there, or is interrupted. */
export function travel(to: number, then?: () => void) {
  const pace = move ? speed : 0;
  stopGliding();
  if (reduced() || Math.abs(to - window.scrollY) < 1) {
    place(to);
    return then?.();
  }
  arrived = then ?? null;
  // Os pontos de encaixe puxariam cada quadro para a parada mais próxima.
  root().style.scrollSnapType = "none";
  const from = window.scrollY;
  const ms = travelTime((to - from) / window.innerHeight);
  start({ kind: "travel", from, to, start: performance.now(), ms, speed: (pace * ms) / (to - from) });
}

export const isTravelling = () => move?.kind === "travel";

// The time-lapse of the night (camera/waypoints.ts, "night-sky"): how far the sky has
// turned at a journey progress. The grove is in São Paulo, so the stars go around the
// south celestial pole, as high over the south as the city's latitude, and clockwise for
// who looks at it: up from the east, where the sun will rise, and down to the west, where
// it set. Pure, as timeOfDay.ts: scrolling back turns the sky back.
import { Matrix3, Vector3 } from "three";
import { scrolled, WAYPOINTS, type Waypoint } from "../camera/waypoints";

const DEG = Math.PI / 180;
/** Latitude of São Paulo, degrees south. */
const LATITUDE = 23.5;

/** Toward the south celestial pole: the sun sets toward -Z (sunset.ts), so south is -X. */
export const POLE = new Vector3(
  -Math.cos(LATITUDE * DEG),
  Math.sin(LATITUDE * DEG),
  0,
);

// Dois eixos em volta do polo: sobre ele (para o zênite) e a oeste dele. `TO_ZENITH x
// TO_WEST` é o polo, então as estrelas giram para os ângulos crescentes.
export const TO_ZENITH = new Vector3(0, 1, 0)
  .addScaledVector(POLE, -POLE.y)
  .normalize();
export const TO_WEST = POLE.clone().cross(TO_ZENITH);

/**
 * A hora sideral (h) em que as estrelas saem, em #constellations: em São Paulo, por volta das
 * 20h de 23 de abril. O Cruzeiro do Sul está alto, a leste do sul, com Carina sobre o polo e
 * Centauro subindo.
 */
export const SIDEREAL_TIME = 10;

/** O ângulo em volta do polo (rad) de uma ascensão reta (h), antes do giro: 0 é o meridiano. */
export const aroundPole = (ra: number) =>
  (SIDEREAL_TIME - ra) * (Math.PI / 12);

/** Para onde fica no céu, antes do giro, um ponto das coordenadas equatoriais (h, graus). */
export function skyDirection(ra: number, dec: number, out = new Vector3()) {
  const fromPole = (90 + dec) * DEG;
  const around = aroundPole(ra);
  return out
    .copy(POLE)
    .multiplyScalar(Math.cos(fromPole))
    .addScaledVector(TO_ZENITH, Math.sin(fromPole) * Math.cos(around))
    .addScaledVector(TO_WEST, Math.sin(fromPole) * Math.sin(around));
}

/** How far the sky turns, all in all (degrees): the ten hours from the stars to the sunrise. */
export const TURN = 150;
/** How long the trail of a star is at full speed (degrees of the turn). */
export const TRAIL = 24;

/** Where it turns, in scroll distance (svh) from the constellations and to the horizon. */
const FROM_CONSTELLATIONS = 55;
const TO_HORIZON = 40;
/** Shares of the way over which it gathers speed, and slows down. */
const GATHER = 0.32;
const SLOW = 0.4;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);
/** The integral of `smooth` from 0 to t. */
const smoothSum = (t: number) => t * t * t - (t * t * t * t) / 2;

const share = (progress: number, waypoints: readonly Waypoint[]) => {
  const at = (id: string) => waypoints.find((w) => w.id === id)!.at;
  const from = at("constellations") + scrolled(FROM_CONSTELLATIONS);
  const to = at("horizon") - scrolled(TO_HORIZON);
  return clamp01((progress - from) / (to - from));
};

/** How fast the sky turns (0..1): it gathers speed, holds it and slows down. */
export function turnSpeed(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): number {
  const t = share(progress, waypoints);
  return smooth(clamp01(t / GATHER)) * smooth(clamp01((1 - t) / SLOW));
}

/** The share of its turn the sky has made (0..1): the sum of its speed. */
export function turned(
  progress: number,
  waypoints: readonly Waypoint[] = WAYPOINTS,
): number {
  const t = share(progress, waypoints);
  const all = 1 - (GATHER + SLOW) / 2;
  const gathered = GATHER * smoothSum(clamp01(t / GATHER));
  const held = Math.max(0, Math.min(t, 1 - SLOW) - GATHER);
  const slowing = SLOW * (0.5 - smoothSum(clamp01((1 - t) / SLOW)));
  return clamp01((gathered + held + slowing) / all);
}

/**
 * Writes the matrix that takes a direction of the sky on screen back to where it was
 * before the turn (radians), to look up what is painted there (dusk.ts).
 */
export function unturn(out: Matrix3, angle: number): Matrix3 {
  // The stars turn by `angle` around the pole, clockwise for who looks at it; this undoes it.
  const { x, y, z } = POLE;
  const c = Math.cos(-angle);
  const s = Math.sin(-angle);
  const k = 1 - c;
  return out.set(
    k * x * x + c, k * x * y - s * z, k * x * z + s * y,
    k * x * y + s * z, k * y * y + c, k * y * z - s * x,
    k * x * z - s * y, k * y * z + s * x, k * z * z + c,
  );
}

// The land beyond the grove: wooded hills, and a range with snow behind them. Plain
// functions of a place, with fixed seeds, so every visit builds the same one and it is
// tested without a scene. Backdrop.tsx draws it. World units, as in scene/layout.ts.

/** Middle of the rings of hills and mountains (x, z). */
export const CENTER = { x: 0, z: -10 } as const;

/** Repeatable pseudorandom numbers in [0, 1). */
export function seeded(seed: number) {
  let s = seed % 2147483647;
  return () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646;
}

const SIDE = 256;
const table = (() => {
  const next = seeded(20261224);
  return Float32Array.from({ length: SIDE * SIDE }, next);
})();
const at = (i: number, j: number) =>
  table[(i & (SIDE - 1)) * SIDE + (j & (SIDE - 1))];

/** Smooth value noise in [0, 1]. */
export function noise(x: number, y: number) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  let u = x - i;
  let v = y - j;
  u = u * u * u * (u * (u * 6 - 15) + 10);
  v = v * v * v * (v * (v * 6 - 15) + 10);
  const top = at(i, j) * (1 - u) + at(i + 1, j) * u;
  const bottom = at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u;
  return top * (1 - v) + bottom * v;
}

export function fbm(x: number, y: number, octaves: number) {
  let sum = 0;
  let amp = 0.5;
  let all = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(x, y);
    all += amp;
    amp *= 0.5;
    // Turned as well as shrunk, so the grid of the noise never shows.
    const nx = 1.6 * x - 1.2 * y + 17.3;
    y = 1.2 * x + 1.6 * y + 9.1;
    x = nx;
  }
  return sum / all;
}

/** Noise with sharp crests (1) and round valleys (0). */
const crest = (n: number) => 1 - Math.abs(2 * n - 1);
export function ridged(x: number, y: number, octaves: number) {
  let sum = 0;
  let amp = 0.5;
  let all = 0;
  let last = 1;
  for (let o = 0; o < octaves; o++) {
    const c = crest(noise(x, y)) ** 2;
    sum += amp * c * last;
    all += amp;
    last = Math.min(1, c * 1.6);
    amp *= 0.5;
    const nx = 1.6 * x - 1.2 * y + 5.7;
    y = 1.2 * x + 1.6 * y + 31.4;
    x = nx;
  }
  return sum / all;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Angle between two bearings, as the shorter way around (radians, 0..π). */
const apart = (a: number, b: number) =>
  Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/** Bearing of a place from the middle: 0 is +Z, toward +X. */
export const bearing = (x: number, z: number) =>
  Math.atan2(x - CENTER.x, z - CENTER.z);

const DEG = Math.PI / 180;

/** Toward the sunset, straight down the lake (sunset.ts): the land stays low there. */
const SUNSET = -171 * DEG;

/** 1 toward the sunset, 0 well to its sides. */
export const nearSunset = (b: number) =>
  Math.exp(-((apart(b, SUNSET + 3 * DEG) / (15 * DEG)) ** 2));

/** The range of the hills, from the middle (m): from under the field to the mountains' feet. */
export const HILLS = { from: 66, to: 158 } as const;

/** Where the land starts to rise at a bearing: past the field to the south, on the far bank elsewhere. */
const hillsFrom = (b: number) => 72 + 12 * smooth(75 * DEG, 40 * DEG, apart(b, 0));

/** Height of the hills at a place. */
export function hillHeight(x: number, z: number) {
  const r = Math.hypot(x - CENTER.x, z - CENTER.z);
  const b = bearing(x, z);
  const start = hillsFrom(b);
  // Low toward the sunset, and before the great mountain, which stands on them.
  const open =
    1 -
    0.75 * nearSunset(b) -
    0.35 * Math.exp(-((apart(b, 16 * DEG) / (20 * DEG)) ** 2));
  // Long folds across the view, one behind the other, and smaller swells on them.
  const folds = fbm(x * 0.024 + 40, z * 0.024 + 7, 3);
  const swells = fbm(x * 0.07 + 3, z * 0.07 + 60, 3);
  const south = smooth(75 * DEG, 40 * DEG, apart(b, 0));
  // The first bank covers the bare end of the ground.
  const bank = smooth(start - 6, start + 7, r) * (5.4 - 4.6 * south - 1.4 * nearSunset(b));
  const rise = smooth(start + 4, HILLS.to - 8, r);
  return -1.9 + bank + (rise * (2 + 26 * folds * folds) + smooth(start, start + 25, r) * swells * 2.4) * open;
}

/** A mountain: where its top is (bearing in degrees, distance), how high, how wide. */
type Peak = { bearing: number; r: number; height: number; width: number };

/**
 * The tops. The great one stands over the field of the horizon, left of the rising sun;
 * one beside the sunset; one over the lake at the opening, between the far trees and the
 * sakura. The rest join them into a range.
 */
export const PEAKS: readonly Peak[] = [
  { bearing: 19, r: 192, height: 62, width: 68 },
  { bearing: 35, r: 198, height: 38, width: 48 },
  { bearing: 4, r: 200, height: 27, width: 38 },
  { bearing: 52, r: 196, height: 30, width: 46 },
  { bearing: 74, r: 194, height: 33, width: 52 },
  { bearing: -28, r: 198, height: 25, width: 44 },
  { bearing: -50, r: 194, height: 33, width: 52 },
  { bearing: -90, r: 192, height: 32, width: 54 },
  { bearing: -122, r: 190, height: 36, width: 52 },
  { bearing: -146, r: 192, height: 32, width: 44 },
  { bearing: 181.5, r: 194, height: 37, width: 40 },
  { bearing: 168, r: 200, height: 24, width: 34 },
  { bearing: 152, r: 190, height: 50, width: 56 },
  { bearing: 134, r: 196, height: 35, width: 48 },
  { bearing: 106, r: 196, height: 32, width: 52 },
];

/**
 * A tall, narrow screen sees only from about −18° to 6° at the horizon: there the great
 * mountain stands nearer the sun, to show beside him.
 */
export const NARROW_PEAKS: readonly Peak[] = [
  { bearing: 7, r: 192, height: 54, width: 57 },
  { bearing: 24, r: 198, height: 36, width: 48 },
  ...PEAKS.slice(3),
];

const placed = (peaks: readonly Peak[]) =>
  peaks.map((p) => ({
    ...p,
    x: CENTER.x + Math.sin(p.bearing * DEG) * p.r,
    z: CENTER.z + Math.cos(p.bearing * DEG) * p.r,
  }));
const WIDE_TOPS = placed(PEAKS);
const NARROW_TOPS = placed(NARROW_PEAKS);

/** The range of the mountains, from the middle (m). */
export const RANGE = { from: 136, to: 206 } as const;

/** Height of the mountains at a place. */
export function peakHeight(x: number, z: number, narrow = false) {
  const tops = narrow ? NARROW_TOPS : WIDE_TOPS;
  // Bent coordinates, so no slope is a perfect cone.
  const wx = x + (fbm(x * 0.05 + 9, z * 0.05 + 2, 2) - 0.5) * 15;
  const wz = z + (fbm(x * 0.05 + 71, z * 0.05 + 33, 2) - 0.5) * 15;
  let top = 0;
  for (let i = 0; i < tops.length; i++) {
    const p = tops[i];
    const dx = wx - p.x;
    const dz = wz - p.z;
    const d = Math.hypot(dx, dz) / p.width;
    if (d >= 1) continue;
    // Spurs run down from the top, deeper the lower they get.
    const turn = Math.atan2(dx, dz);
    const cx = Math.cos(turn);
    const cz = Math.sin(turn);
    const spurs =
      0.65 * crest(noise(cx * 1.9 + i * 7 + 20, cz * 1.9 + d * 0.9 + 20)) +
      0.35 * crest(noise(cx * 4.2 + i * 5 + 60, cz * 4.2 + d * 2 + 60));
    const h =
      p.height * (1 - d) ** 1.42 * (1 + (spurs - 0.82) * 0.95 * smooth(0.02, 0.5, d));
    // A smooth union keeps the saddles between two tops round.
    const k = 3;
    const m = Math.max(k - Math.abs(top - h), 0) / k;
    top = Math.max(top, h) + m * m * k * 0.25;
  }
  const rough = ridged(x * 0.062 + 11, z * 0.062 + 4, 3) - 0.35;
  return -3 + top + rough * 6 * smooth(0, 20, top);
}

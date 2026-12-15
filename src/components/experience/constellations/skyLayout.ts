// Where each tool star sits on the screen, in CSS px, at #constellations. Pure: the
// scene turns it into places in the sky (scene/starPlaces.ts), and each star's button
// lies over its own.

export type SkyDomain = {
  domain: string;
  tools: readonly { slug: string; role: "main" | "supporting" }[];
};

export type Rect = { left: number; top: number; right: number; bottom: number };

export type SkyLayout = {
  /** Side of every square touch target, px. */
  size: number;
  stars: { slug: string; domain: string; x: number; y: number }[];
  /** Pairs of slugs joined by a line: the stars of a constellation, in order. */
  lines: [string, string][];
};

/**
 * Touch target sides tried, largest first. 44 px is the size of the buttons on a
 * desktop; 24 px is the WCAG 2.2 minimum (2.5.8), for a small phone whose sky is short.
 */
export const TARGET_SIZES = [44, 40, 36, 32, 28, 24] as const;

/** Room between two targets, px. */
const CLEARANCE = 4;
/** How far the stars may spread out beyond their tightest spacing. */
const MAX_SPREAD = 2.5;

/** A stable number in [-1, 1] for a slug: the stars are not on a grid. */
function jitter(slug: string, salt: number) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < slug.length; i++)
    h = Math.imul(h ^ slug.charCodeAt(i), 16777619);
  return ((h >>> 0) / 0xffffffff) * 2 - 1;
}

/**
 * The shape of a constellation across two rows: for each star, whether it stays on the
 * row of the one before (it then moves a full step along) or changes row (half a step).
 * Never staying, it is a plain zigzag, the narrowest.
 */
function shape(d: SkyDomain, vary: boolean) {
  const stays: boolean[] = [];
  d.tools.forEach((t, i) => {
    stays.push(vary && i > 0 && !stays[i - 1] && jitter(t.slug, 3) > 0.3);
  });
  return stays;
}

/**
 * Each constellation runs across two rows, so a star is a full step from its
 * neighbours above or below and from the next one on its row. The constellations
 * follow each other along bands, which stack down the sky, each starting on the other
 * row from where the last one ended. `gaps` is the room between two constellations, in
 * steps: half a step is as close as two stars of one.
 */
function layoutAt(
  domains: readonly SkyDomain[],
  rect: Rect,
  size: number,
  gaps: number,
  vary: boolean,
) {
  const step = size + CLEARANCE;
  // Room for the centers.
  const width = rect.right - rect.left - size;
  const height = rect.bottom - rect.top - size;
  if (width < 0 || height < 0) return null;
  const gap = gaps * step;

  const shapes = new Map(domains.map((d) => [d, shape(d, vary)]));
  const advance = (stays: boolean[], i: number) => (stays[i] ? step : step / 2);
  const bands: { domains: SkyDomain[]; width: number }[] = [];
  for (const d of domains) {
    const stays = shapes.get(d)!;
    const span = stays.reduce(
      (sum, _, i) => (i > 0 ? sum + advance(stays, i) : sum),
      0,
    );
    const band = bands.at(-1);
    if (band && band.width + gap + span <= width) {
      band.domains.push(d);
      band.width += gap + span;
    } else if (span <= width) bands.push({ domains: [d], width: span });
    else return null;
  }
  const k = bands.length;
  if ((2 * k - 1) * step > height) return null;

  // Spread the rows over the height, and the bands over the width. The jitter takes
  // only the room the spreading leaves, so no two targets come closer than a step; it
  // is worked out twice so it never pushes a star out of the sky.
  const rows = (room: number) => {
    const row = step * Math.min(room / ((2 * k - 1) * step), 1.5);
    const pitch = k > 1 ? (room - row) / (k - 1) : 0;
    const shake =
      0.45 * Math.min(row - step, k > 1 ? pitch - row - step : Infinity);
    return { row, pitch, shake };
  };
  const first = rows(height);
  const { row, pitch, shake } = rows(height - 2 * first.shake);
  const jitterY = Math.min(shake, first.shake);
  const top =
    rect.top +
    size / 2 +
    first.shake +
    (k > 1 ? 0 : (height - 2 * first.shake - row) / 2);

  const stars: SkyLayout["stars"] = [];
  const lines: SkyLayout["lines"] = [];
  let row0 = 0;
  bands.forEach((band, b) => {
    const across = (room: number) =>
      band.width > 0 ? Math.min(room / band.width, MAX_SPREAD) : 1;
    const loose = 0.45 * (across(width) - 1) * step;
    const spread = across(width - 2 * loose);
    const jitterX = Math.min(loose, 0.45 * (spread - 1) * step);
    let x = rect.left + size / 2 + (width - band.width * spread) / 2;
    for (const d of band.domains) {
      const stays = shapes.get(d)!;
      let on = row0;
      d.tools.forEach((t, i) => {
        if (i > 0) {
          x += advance(stays, i) * spread;
          if (!stays[i]) on = 1 - on;
          lines.push([d.tools[i - 1].slug, t.slug]);
        }
        stars.push({
          slug: t.slug,
          domain: d.domain,
          x: x + jitterX * jitter(t.slug, 1),
          y: top + b * pitch + on * row + jitterY * jitter(t.slug, 2),
        });
      });
      x += gap * spread;
      row0 = 1 - on;
    }
  });
  return { size, stars, lines };
}

/** The largest targets every star fits with, or null when the sky is too small. */
export function layoutSky(
  domains: readonly SkyDomain[],
  rect: Rect,
): SkyLayout | null {
  for (const size of TARGET_SIZES) {
    // Varied and apart where there is room; where there is not, plain zigzags, which
    // only the lines tell apart.
    const layout =
      layoutAt(domains, rect, size, 1, true) ??
      layoutAt(domains, rect, size, 1, false) ??
      layoutAt(domains, rect, size, 0.5, false);
    if (layout) return layout;
  }
  return null;
}

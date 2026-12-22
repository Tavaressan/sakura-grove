// Where each tool star sits on the screen, in CSS px, at #constellations. Pure: the
// scene turns it into places in the sky (scene/starPlaces.ts), and each star's button
// lies over its own.

export type SkyDomain = {
  domain: string;
  tools: readonly { slug: string; role: "main" | "supporting" }[];
};

export type Rect = { left: number; top: number; right: number; bottom: number };

export type SkyLayout = {
  /** Side of every square target, px. */
  size: number;
  stars: {
    slug: string;
    domain: string;
    /** Center of the star's target. */
    x: number;
    y: number;
    /** Where the star is drawn: inside its target, off its center, so the figure is not a grid. */
    sx: number;
    sy: number;
  }[];
  /** Pairs of slugs joined by a line: the links of each constellation's shape. */
  lines: [string, string][];
};

/**
 * Touch target sides tried, largest first. 44 px is the size of the buttons on a
 * desktop; 24 px is the WCAG 2.2 minimum (2.5.8), for a small phone whose sky is short.
 */
export const TARGET_SIZES = [44, 40, 36, 32, 28, 24] as const;

/**
 * The target of a precise pointer (a mouse): the star's own area, the WCAG 2.2 minimum
 * (2.5.8), so the pointer lights a star only once it is on it.
 */
export const POINTER_TARGET = 24;

/** The target sides to try: one that hugs the star for a mouse, the largest that fit for touch. */
export const targetSizes = (precisePointer: boolean): readonly number[] =>
  precisePointer ? [POINTER_TARGET] : TARGET_SIZES;

/** Room between two targets, px. */
const CLEARANCE = 4;
/** A shape is stretched at most this much more in one direction than the other. */
const ASPECT = 1.5;
/** How far a star may wander off its cell when its place is searched, as a share of a cell. */
const WANDER = 0.45;
/** How far a drawn star keeps from the edge of its target, px; and from the other stars. */
const DRAWN_EDGE = 7;
const DRAWN_APART = 14;
/** The lines between drawn stars keep this far off the axes, degrees. */
const DRAWN_OFF_AXIS = 14;
/** Places tried for each star before the arrangement is given up. */
const TRIES = 160;
/** Sweeps over the stars: each later one lets a star move again, now that its neighbours have. */
const PASSES = 3;
/** Lines keep this far, degrees, from the screen's axes, and two lines at a star from a right angle. */
const OFF_AXIS = 10;

export type Shape = {
  /** Each star's cell, [column, row], in the order of the domain's tools. */
  cells: readonly (readonly [number, number])[];
  /** Pairs of stars joined by a line, by index. */
  links: readonly (readonly [number, number])[];
};

/**
 * A shape from a picture: the letters are the stars, `a` the domain's first tool, `b`
 * its second, and so on, one character per cell; `links` names the joined pairs.
 */
function draw(picture: readonly string[], links: string): Shape {
  const cells: [number, number][] = [];
  picture.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch !== ".") cells[ch.charCodeAt(0) - 97] = [c, r];
    }),
  );
  const index = (ch: string) => ch.charCodeAt(0) - 97;
  return {
    cells,
    links: links
      .split(" ")
      .filter(Boolean)
      .map(([a, b]) => [index(a), index(b)] as const),
  };
}

/**
 * The shape of each constellation, fixed whatever the screen (docs/review/m04-9). Stars
 * sit on cells a step apart, so the shapes still pack where the sky is short; a line
 * joins neighbouring cells only.
 */
export const SHAPES: Readonly<Record<string, Shape>> = {
  // A dipper: TypeScript, Kotlin and Java the handle, the other three the bowl.
  Languages: draw(["a...", ".bcd", "..fe"], "ab bc cd de ef fc"),
  "Front end": draw(["ab.", "..c"], "ab bc"),
  "Back end": draw(["a"], ""),
  // PostgreSQL in the middle, the three around it.
  "Data and messaging": draw(["b.c", ".ad"], "ab ac ad"),
  AI: draw(["a.", ".b"], "ab"),
  "Cross-platform apps": draw([".b", "a."], "ab"),
  // A hook.
  "Embedded and hardware": draw([".bc.", "a.ed"], "ab bc cd de"),
  // A cup.
  "Cloud and delivery": draw(["a..d", ".bc."], "ab bc cd"),
  Content: draw(["a"], ""),
  Testing: draw(["a", "b"], "ab"),
  // A triangle.
  "Agent tooling": draw(["a.", "cb"], "ab bc ca"),
};

type Arrangement = Readonly<Record<string, readonly [number, number]>>;

/**
 * Where each shape sits, in cells: its top left corner. Tried from the loosest to the
 * tightest. Worked out once, by search, so no two stars come closer than a cell, no line
 * crosses another constellation's, and the domains run roughly in their order.
 */
const ARRANGEMENTS: readonly Arrangement[] = [
  // A wide sky (a desktop): the constellations apart, off a common grid.
  {
    Languages: [0.5, 1.8],
    "Front end": [0, 0.3],
    "Back end": [0, 4],
    "Data and messaging": [2.8, 0],
    AI: [7, 3],
    "Cross-platform apps": [5, 2],
    "Embedded and hardware": [7, 0],
    "Cloud and delivery": [8, 2],
    Content: [11, 4],
    Testing: [13, 3],
    "Agent tooling": [12, 0],
  },
  // An upright sky (a phone), 7 by 6 cells, top to bottom.
  {
    Languages: [0, 0],
    "Front end": [4, 0],
    "Back end": [1, 0],
    "Data and messaging": [4, 2],
    AI: [4, 1],
    "Cross-platform apps": [0, 2],
    "Embedded and hardware": [1, 3],
    "Cloud and delivery": [2, 4],
    Content: [1, 3],
    Testing: [6, 4],
    "Agent tooling": [0, 4],
  },
  // A short sky (a small phone), 9 by 4 cells: packed, the lines tell them apart.
  {
    Languages: [0, 1],
    "Front end": [0, 0],
    "Back end": [3, 0],
    "Data and messaging": [2, 0],
    AI: [7, 2],
    "Cross-platform apps": [4, 1],
    "Embedded and hardware": [4, 2],
    "Cloud and delivery": [5, 0],
    Content: [7, 0],
    Testing: [8, 1],
    "Agent tooling": [0, 2],
  },
];

/** A stable number in [-1, 1] for a slug: the stars stray from their cells. */
export function jitter(slug: string, salt: number) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < slug.length; i++)
    h = Math.imul(h ^ slug.charCodeAt(i), 16777619);
  return ((h >>> 0) / 0xffffffff) * 2 - 1;
}

type Placed = {
  slug: string;
  domain: string;
  c: number;
  r: number;
  x: number;
  y: number;
};

const DEGREES = 180 / Math.PI;

/** Angle of a line to the horizontal, degrees in [0, 90]. */
const toHorizontal = (a: Placed, b: Placed) =>
  Math.atan2(Math.abs(b.y - a.y), Math.abs(b.x - a.x)) * DEGREES;

const cross = (a: Placed, b: Placed, c: Placed, d: Placed) => {
  const side = (p: Placed, q: Placed, r: Placed) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return side(c, d, a) * side(c, d, b) < 0 && side(a, b, c) * side(a, b, d) < 0;
};

/**
 * The stars off their grid: each wanders from its cell, by a stable pseudo-random
 * amount (jitter), to the first place that keeps its target clear of the others, keeps
 * its constellation's cells in order (a star right of another's cell stays right of it),
 * crosses no other constellation's line, and leaves its lines and the angles between
 * them off the axes and right angles. Failing the last, the place with the fewest of
 * them; null when no place meets the rest. Deterministic: a slug always tries the same
 * places.
 */
function scatter(
  base: Placed[],
  lines: readonly [string, string][],
  room: {
    x: [number, number];
    y: [number, number];
    reachX: number;
    reachY: number;
    step: number;
    /** Keep a constellation's cells in order (false: the stars are only drawn). */
    ordered?: boolean;
    /** Degrees the lines keep off the axes and right angles. */
    off?: number;
    passes?: number;
  },
): Placed[] | null {
  // Every star stands on its cell until it is moved, so a star moved never takes the
  // place another has to keep: each can always stay where it is.
  const off = room.off ?? OFF_AXIS;
  const current = new Map(base.map((s) => [s.slug, s]));
  const done = new Set<string>();
  const clamp = (v: number, [lo, hi]: [number, number]) =>
    Math.min(hi, Math.max(lo, v));
  const linked = (p: Placed) =>
    lines.flatMap(([a, b]) => {
      const other = a === p.slug ? b : b === p.slug ? a : null;
      return other && done.has(other) ? [current.get(other)!] : [];
    });

  /** How far the lines of `at` are off the rules (0: none), or null where it cannot stand. */
  const badness = (star: Placed, at: Placed): number | null => {
    for (const o of current.values()) {
      if (o.slug === star.slug) continue;
      if (
        (Math.abs(o.x - at.x) < room.step &&
          Math.abs(o.y - at.y) < room.step) ||
        (room.ordered !== false &&
          o.domain === star.domain &&
          ((o.c < at.c && o.x >= at.x) ||
            (o.c > at.c && o.x <= at.x) ||
            (o.r < at.r && o.y >= at.y) ||
            (o.r > at.r && o.y <= at.y)))
      )
        return null;
    }
    const was = current.get(star.slug)!;
    const wasDone = done.has(star.slug);
    current.set(star.slug, at);
    done.add(star.slug);
    const mine = linked(at);
    const others = lines.flatMap(([a, b]) => {
      const p = current.get(a)!;
      const q = current.get(b)!;
      return done.has(a) && done.has(b) && p.domain !== star.domain
        ? [[p, q] as const]
        : [];
    });
    // A line of this star crossing another constellation's.
    let bad: number | null = mine.some((q) =>
      others.some(([c, d]) => cross(at, q, c, d)),
    )
      ? null
      : 0;
    if (bad !== null) {
      for (const q of mine) {
        const angle = toHorizontal(at, q);
        bad += Math.max(0, off - Math.min(angle, 90 - angle)) / off;
      }
      // Two lines of one star at a right angle, seen from either end of a line.
      for (const o of [at, ...mine]) {
        const around = linked(o);
        for (const [i, p] of around.entries())
          for (const q of around.slice(i + 1)) {
            const turn =
              Math.abs(
                (Math.atan2(p.y - o.y, p.x - o.x) -
                  Math.atan2(q.y - o.y, q.x - o.x)) *
                  DEGREES,
              ) % 180;
            bad += Math.max(0, off - Math.abs(turn - 90)) / off;
          }
      }
    }
    current.set(star.slug, was);
    if (!wasDone) done.delete(star.slug);
    return bad;
  };

  for (let pass = 0; pass < (room.passes ?? PASSES); pass++)
    for (const star of base) {
      const here = current.get(star.slug)!;
      const wasDone = done.has(star.slug);
      // The cell itself, then places off it: both ways, or along one axis only, which
      // is what a packed sky leaves free. From the second pass, the star stays unless
      // a place is better.
      const best: { at: Placed | null; bad: number } = {
        at: null,
        bad: Infinity,
      };
      const consider = (at: Placed) => {
        const bad = badness(star, at);
        if (bad !== null && bad < best.bad) {
          best.at = at;
          best.bad = bad;
        }
      };
      consider(here);
      for (let k = 0; k < 3 * TRIES && best.bad !== 0; k++) {
        const n = Math.floor(k / 3);
        const way = k % 3;
        consider({
          ...star,
          x: clamp(
            star.x +
              (way === 1 ? 0 : room.reachX * jitter(star.slug, 2 * n + 1)),
            room.x,
          ),
          y: clamp(
            star.y +
              (way === 2 ? 0 : room.reachY * jitter(star.slug, 2 * n + 2)),
            room.y,
          ),
        });
      }
      if (!best.at) {
        if (!wasDone) return null;
        continue;
      }
      current.set(star.slug, best.at);
      done.add(star.slug);
    }
  return base.map((s) => current.get(s.slug)!);
}

/** The arrangement scaled into the sky, or null when two targets would come too close. */
function layoutAt(
  domains: readonly SkyDomain[],
  rect: Rect,
  size: number,
  arrangement: Arrangement,
): SkyLayout | null {
  const step = size + CLEARANCE;
  const cells = domains.flatMap(({ domain, tools }) => {
    const [x, y] = arrangement[domain];
    return tools.map((t, i) => {
      const [c, r] = SHAPES[domain].cells[i];
      return { slug: t.slug, domain, c: x + c, r: y + r };
    });
  });
  const left = Math.min(...cells.map((s) => s.c));
  const top = Math.min(...cells.map((s) => s.r));
  const across = Math.max(...cells.map((s) => s.c)) - left;
  const down = Math.max(...cells.map((s) => s.r)) - top;
  // Room for the centers.
  const width = rect.right - rect.left - size;
  const height = rect.bottom - rect.top - size;
  if (width < 0 || height < 0) return null;
  // The cell fills the sky, but is never much wider than tall, or the reverse.
  const fitX = width / Math.max(across, 1);
  const fitY = height / Math.max(down, 1);
  const cellX = Math.min(fitX, ASPECT * fitY);
  const cellY = Math.min(fitY, ASPECT * fitX);
  const x0 = rect.left + size / 2 + (width - across * cellX) / 2;
  const y0 = rect.top + size / 2 + (height - down * cellY) / 2;

  const lines = domains.flatMap(({ domain, tools }) =>
    SHAPES[domain].links.map(([a, b]): [string, string] => [
      tools[a].slug,
      tools[b].slug,
    ]),
  );
  const stars = scatter(
    cells.map(({ slug, domain, c, r }) => ({
      slug,
      domain,
      c,
      r,
      x: x0 + (c - left) * cellX,
      y: y0 + (r - top) * cellY,
    })),
    lines,
    {
      x: [rect.left + size / 2, rect.right - size / 2],
      y: [rect.top + size / 2, rect.bottom - size / 2],
      reachX: WANDER * cellX,
      reachY: WANDER * cellY,
      step,
    },
  );
  if (!stars) return null;
  // The stars are drawn off the middle of their targets, as far as the target keeps
  // them inside (a touch lands on the star all the same): the targets can not be moved
  // apart in a packed sky, but the figure can still be drawn freely.
  const lim = Math.max(3, size / 2 - DRAWN_EDGE);
  const drawn = scatter(stars, lines, {
    x: [rect.left, rect.right],
    y: [rect.top, rect.bottom],
    reachX: lim,
    reachY: lim,
    step: DRAWN_APART,
    ordered: false,
    off: DRAWN_OFF_AXIS,
    passes: 8,
  });
  if (!drawn) return null;
  return {
    size,
    stars: stars.map(({ slug, domain, x, y }, i) => ({
      slug,
      domain,
      x,
      y,
      sx: drawn[i].x,
      sy: drawn[i].y,
    })),
    lines,
  };
}

/**
 * The stars laid out with the largest of `sizes` that fits, in the loosest arrangement
 * that does; null when none fits or a domain has no shape for its tools.
 */
export function layoutSky(
  domains: readonly SkyDomain[],
  rect: Rect,
  sizes: readonly number[] = TARGET_SIZES,
): SkyLayout | null {
  const shaped = domains.every(
    ({ domain, tools }) =>
      SHAPES[domain]?.cells.length === tools.length &&
      ARRANGEMENTS.every((a) => a[domain]),
  );
  if (!shaped || domains.length === 0) return null;
  for (const size of sizes)
    for (const arrangement of ARRANGEMENTS) {
      const layout = layoutAt(domains, rect, size, arrangement);
      if (layout) return layout;
    }
  return null;
}

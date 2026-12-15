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
  stars: { slug: string; domain: string; x: number; y: number }[];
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
/** How far a star may stray from its cell, as a share of a cell, where there is room. */
const STRAY = 0.25;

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
function jitter(slug: string, salt: number) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < slug.length; i++)
    h = Math.imul(h ^ slug.charCodeAt(i), 16777619);
  return ((h >>> 0) / 0xffffffff) * 2 - 1;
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
  // The cell fills the sky, but is never much wider than tall, or the reverse. A star
  // strays only as far as keeps it a step from its neighbours' cells; that is worked out
  // twice, keeping room for it at the edges, so it never leaves the sky.
  const grid = (roomX: number, roomY: number) => {
    const fitX = roomX / Math.max(across, 1);
    const fitY = roomY / Math.max(down, 1);
    const x = Math.min(fitX, ASPECT * fitY);
    const y = Math.min(fitY, ASPECT * fitX);
    const stray = (cell: number) =>
      Math.max(0, Math.min(STRAY * cell, (cell - step) / 2));
    return { x, y, strayX: stray(x), strayY: stray(y) };
  };
  const loose = grid(width, height);
  const {
    x: cellX,
    y: cellY,
    strayX,
    strayY,
  } = grid(width - 2 * loose.strayX, height - 2 * loose.strayY);
  const x0 = rect.left + size / 2 + (width - across * cellX) / 2;
  const y0 = rect.top + size / 2 + (height - down * cellY) / 2;

  const stars = cells.map(({ slug, domain, c, r }) => ({
    slug,
    domain,
    x: x0 + (c - left) * cellX + strayX * jitter(slug, 1),
    y: y0 + (r - top) * cellY + strayY * jitter(slug, 2),
  }));
  for (let i = 0; i < stars.length; i++)
    for (let j = i + 1; j < stars.length; j++) {
      const a = stars[i];
      const b = stars[j];
      if (Math.abs(a.x - b.x) < step && Math.abs(a.y - b.y) < step) return null;
    }
  const lines = domains.flatMap(({ domain, tools }) =>
    SHAPES[domain].links.map(
      ([a, b]): [string, string] => [tools[a].slug, tools[b].slug],
    ),
  );
  return { size, stars, lines };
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

import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS, visibleDomains } from "../../../content/tools";
import {
  layoutSky,
  POINTER_TARGET,
  SHAPES,
  TARGET_SIZES,
  targetSizes,
  type Rect,
  type SkyLayout,
} from "./skyLayout";

const DOMAINS = visibleDomains(TOOLS).map((domain) => ({
  domain,
  tools: TOOLS.filter((t) => t.domain === domain).map(({ slug, role }) => ({
    slug,
    role,
  })),
}));

/** Square targets of `size` px, centered on each star, overlap. */
function overlaps(layout: SkyLayout) {
  const found: string[] = [];
  const { stars, size } = layout;
  for (let i = 0; i < stars.length; i++)
    for (let j = i + 1; j < stars.length; j++) {
      const a = stars[i];
      const b = stars[j];
      if (Math.abs(a.x - b.x) < size && Math.abs(a.y - b.y) < size)
        found.push(`${a.slug} ${b.slug}`);
    }
  return found;
}

type Point = { x: number; y: number };
const side = (a: Point, b: Point, c: Point) =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
/** Two segments cross each other (touching ends do not count). */
const crosses = (a: Point, b: Point, c: Point, d: Point) =>
  side(c, d, a) * side(c, d, b) < 0 && side(a, b, c) * side(a, b, d) < 0;

// The open sky at #constellations (scene/starPlaces.ts `skyRect`, rounded inward), with
// the target sizes the viewport gets: a mouse on the desktop, touch on the phones.
const SKIES = {
  "desktop 1440×900": {
    rect: { left: 537, top: 72, right: 1103, bottom: 266 },
    sizes: targetSizes(true),
    target: 24,
  },
  "phone 390×844": {
    rect: { left: 43, top: 183, right: 347, bottom: 413 },
    sizes: targetSizes(false),
    target: 32,
  },
  "small phone 360×640": {
    rect: { left: 37, top: 183, right: 323, bottom: 311 },
    sizes: targetSizes(false),
    target: 28,
  },
} satisfies Record<
  string,
  { rect: Rect; sizes: readonly number[]; target: number }
>;

const layouts = Object.entries(SKIES).map(
  ([name, { rect, sizes, target }]) => {
    const layout = layoutSky(DOMAINS, rect, sizes);
    assert.ok(layout, `no layout (${name})`);
    return { name, rect, target, layout };
  },
);

for (const { name, rect, target, layout } of layouts) {
  test(`every tool star fits the sky, with targets of ${target}px that never overlap (${name})`, () => {
    assert.deepEqual(
      layout.stars.map((s) => s.slug).sort(),
      TOOLS.map((t) => t.slug).sort(),
    );
    assert.equal(layout.size, target);
    assert.deepEqual(overlaps(layout), []);
    const half = layout.size / 2;
    for (const s of layout.stars) {
      assert.ok(s.x - half >= rect.left && s.x + half <= rect.right, s.slug);
      assert.ok(s.y - half >= rect.top && s.y + half <= rect.bottom, s.slug);
    }
  });

  test(`the constellations spread over the whole sky (${name})`, () => {
    const xs = layout.stars.map((s) => s.x);
    const ys = layout.stars.map((s) => s.y);
    const width = rect.right - rect.left - layout.size;
    const height = rect.bottom - rect.top - layout.size;
    assert.ok(Math.max(...xs) - Math.min(...xs) >= 0.8 * width);
    assert.ok(Math.max(...ys) - Math.min(...ys) >= 0.8 * height);
  });

  test(`each constellation keeps its shape (${name})`, () => {
    const at = new Map(layout.stars.map((s) => [s.slug, s]));
    for (const { domain, tools } of DOMAINS) {
      const cells = SHAPES[domain].cells;
      tools.forEach((a, i) =>
        tools.forEach((b, j) => {
          const [ca, ra] = cells[i];
          const [cb, rb] = cells[j];
          const p = at.get(a.slug)!;
          const q = at.get(b.slug)!;
          if (ca < cb) assert.ok(p.x < q.x, `${a.slug} left of ${b.slug}`);
          if (ra < rb) assert.ok(p.y < q.y, `${a.slug} above ${b.slug}`);
        }),
      );
    }
  });

  test(`lines join the stars of one constellation and never cross another's (${name})`, () => {
    const at = new Map(layout.stars.map((s) => [s.slug, s]));
    const domainOf = new Map(TOOLS.map((t) => [t.slug, t.domain]));
    for (const [a, b] of layout.lines)
      assert.equal(domainOf.get(a), domainOf.get(b), `${a} ${b}`);
    for (const [a, b] of layout.lines)
      for (const [c, d] of layout.lines) {
        if (domainOf.get(a) === domainOf.get(c)) continue;
        assert.ok(
          !crosses(at.get(a)!, at.get(b)!, at.get(c)!, at.get(d)!),
          `${a}–${b} crosses ${c}–${d}`,
        );
      }
  });
}

test("each domain has a fixed shape of its own, its lines joining all its stars", () => {
  const seen = new Set<string>();
  for (const { domain, tools } of DOMAINS) {
    const shape = SHAPES[domain];
    assert.ok(shape, `no shape for ${domain}`);
    assert.equal(shape.cells.length, tools.length, domain);
    // Linked, so the lines draw one figure.
    const reached = new Set([0]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const [a, b] of shape.links)
        if (reached.has(a) !== reached.has(b)) {
          reached.add(a).add(b);
          grew = true;
        }
    }
    assert.equal(reached.size, tools.length, domain);
    if (tools.length < 2) continue;
    const key = JSON.stringify(shape.cells);
    assert.ok(!seen.has(key), `${domain} repeats a shape`);
    seen.add(key);
    // Not a straight row or column: a figure, not a rule.
    if (tools.length >= 3) {
      assert.ok(new Set(shape.cells.map(([c]) => c)).size > 1, domain);
      assert.ok(new Set(shape.cells.map(([, r]) => r)).size > 1, domain);
    }
  }
});

test("the lines are the links of each shape", () => {
  const layout = layouts[0].layout;
  const want = DOMAINS.flatMap(({ domain, tools }) =>
    SHAPES[domain].links.map(([a, b]) => [tools[a].slug, tools[b].slug]),
  );
  assert.deepEqual(layout.lines, want);
});

test("a precise pointer gets targets that hug the star; touch gets the largest that fit", () => {
  assert.deepEqual(targetSizes(true), [POINTER_TARGET]);
  assert.equal(POINTER_TARGET, 24);
  assert.deepEqual(targetSizes(false), TARGET_SIZES);
  const touch = layoutSky(DOMAINS, SKIES["desktop 1440×900"].rect);
  assert.ok(touch && touch.size > POINTER_TARGET);
});

test("no layout where the sky is too small for every star", () => {
  assert.equal(
    layoutSky(DOMAINS, { left: 0, top: 0, right: 200, bottom: 60 }),
    null,
  );
});

test("no layout for a domain without a shape", () => {
  const rect = SKIES["desktop 1440×900"].rect;
  assert.equal(
    layoutSky(
      [...DOMAINS, { domain: "Design", tools: [{ slug: "x", role: "main" }] }],
      rect,
    ),
    null,
  );
});

test("the same sky gives the same layout", () => {
  const { rect } = SKIES["phone 390×844"];
  assert.deepEqual(layoutSky(DOMAINS, rect), layoutSky(DOMAINS, rect));
});

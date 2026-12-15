import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS, visibleDomains } from "../../../content/tools";
import {
  layoutSky,
  TARGET_SIZES,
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

/** Square touch targets of `size` px, centered on each star, overlap. */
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

const RECTS: Record<string, Rect> = {
  wide: { left: 440, top: 80, right: 1000, bottom: 230 },
  tall: { left: 8, top: 150, right: 382, bottom: 330 },
  short: { left: 8, top: 160, right: 352, bottom: 270 },
};

for (const [name, rect] of Object.entries(RECTS)) {
  test(`every tool star fits the sky, and no two targets overlap (${name})`, () => {
    const layout = layoutSky(DOMAINS, rect);
    assert.ok(layout, "no layout");
    assert.deepEqual(
      layout.stars.map((s) => s.slug).sort(),
      TOOLS.map((t) => t.slug).sort(),
    );
    assert.ok(layout.size >= 24, `targets of ${layout.size}px`);
    assert.deepEqual(overlaps(layout), []);
    const half = layout.size / 2;
    for (const s of layout.stars) {
      assert.ok(s.x - half >= rect.left && s.x + half <= rect.right, s.slug);
      assert.ok(s.y - half >= rect.top && s.y + half <= rect.bottom, s.slug);
    }
  });
}

test("the targets are as large as the sky allows", () => {
  const roomy = layoutSky(DOMAINS, {
    left: 0,
    top: 0,
    right: 1400,
    bottom: 400,
  });
  assert.equal(roomy?.size, TARGET_SIZES[0]);
  const tight = layoutSky(DOMAINS, RECTS.short);
  assert.ok(tight && tight.size < TARGET_SIZES[0]);
});

test("no layout where the sky is too small for every star", () => {
  assert.equal(
    layoutSky(DOMAINS, { left: 0, top: 0, right: 200, bottom: 60 }),
    null,
  );
});

test("lines join the stars of one constellation, in order", () => {
  const layout = layoutSky(DOMAINS, RECTS.wide);
  assert.ok(layout);
  const domainOf = new Map(TOOLS.map((t) => [t.slug, t.domain]));
  const want = DOMAINS.flatMap(({ tools }) =>
    tools.slice(1).map((t, i) => [tools[i].slug, t.slug]),
  );
  assert.deepEqual(layout.lines, want);
  for (const [a, b] of layout.lines)
    assert.equal(domainOf.get(a), domainOf.get(b));
});

test("the same sky gives the same layout", () => {
  assert.deepEqual(
    layoutSky(DOMAINS, RECTS.tall),
    layoutSky(DOMAINS, RECTS.tall),
  );
});

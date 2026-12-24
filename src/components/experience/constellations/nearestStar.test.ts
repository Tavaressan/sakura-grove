import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS, visibleDomains } from "../../../content/tools";
import { starPlaces } from "../scene/starPlaces";
import { nearestStar, TAP_REACH } from "./nearestStar";
import { largestTarget } from "./skyLayout";

const DOMAINS = visibleDomains(TOOLS).map((domain) => ({
  domain,
  tools: TOOLS.filter((t) => t.domain === domain),
}));

test("a tap picks the nearest star, and none out of reach", () => {
  const stars = [
    { slug: "a", x: 100, y: 100 },
    { slug: "b", x: 130, y: 100 },
  ];
  assert.equal(nearestStar(stars, 112, 104)?.slug, "a");
  assert.equal(nearestStar(stars, 118, 104)?.slug, "b");
  assert.equal(nearestStar(stars, 130 + TAP_REACH, 100)?.slug, "b");
  assert.equal(nearestStar(stars, 131 + TAP_REACH, 100), null);
  assert.equal(nearestStar([], 0, 0), null);
});

for (const [width, height] of [
  [390, 844],
  [360, 640],
]) {
  test(`every star answers beyond its small target at ${width}x${height}`, () => {
    const sky = starPlaces(DOMAINS, width, height, 76, largestTarget(false))!;
    assert.ok(sky.stars.some((s) => s.size < 44));
    for (const star of sky.stars)
      assert.equal(nearestStar(sky.stars, star.x, star.y)?.slug, star.slug);
  });
}

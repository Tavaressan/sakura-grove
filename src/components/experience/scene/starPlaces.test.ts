import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS, visibleDomains } from "../../../content/tools";
import { largestTarget, TARGET_MIN } from "../constellations/skyLayout";
import { QUALITY_PROFILES } from "../runtime/quality";
import { nightCamera, placeOnScreen, skyRect, starPlaces } from "./starPlaces";

const DOMAINS = visibleDomains(TOOLS).map((domain) => ({
  domain,
  tools: TOOLS.filter((t) => t.domain === domain).map(({ slug, role }) => ({
    slug,
    role,
  })),
}));

// The bottom of the fixed header, measured in Chromium (on the phones the folded menu's,
// 76 px, #196), and whether the viewport has a mouse.
const VIEWPORTS = [
  ["desktop", 1440, 900, 64, true],
  ["wide desktop", 1920, 1080, 64, true],
  ["laptop", 1280, 720, 64, true],
  ["tablet", 820, 1180, 76, false],
  ["tablet on its side", 1180, 820, 76, false],
  ["phone", 390, 844, 76, false],
  ["small phone", 360, 640, 76, false],
] as const;

/** Sobre as copas da outra margem e os morros, em #constellations (graus). */
const TREE_LINE = 10;

for (const [name, width, height, header, mouse] of VIEWPORTS) {
  test(`every tool's star is on screen, its target clear of the menu and the others (${name})`, () => {
    const rect = skyRect(width, height, header);
    assert.ok(rect.top >= header, "under the menu");
    const sky = starPlaces(DOMAINS, width, height, header, largestTarget(mouse));
    assert.ok(sky, "no layout");
    assert.deepEqual(
      sky.stars.map((s) => s.slug).sort(),
      TOOLS.map((t) => t.slug).sort(),
    );
    const camera = nightCamera(width, height);
    const seen = { x: 0, y: 0, front: false };
    for (const star of sky.stars) {
      placeOnScreen(star.direction, camera, width, height, seen);
      assert.ok(seen.front, star.slug);
      assert.ok(
        Math.abs(seen.x - star.sx) < 1e-6 && Math.abs(seen.y - star.sy) < 1e-6,
        star.slug,
      );
      const half = star.size / 2;
      assert.ok(star.size >= TARGET_MIN, star.slug);
      assert.ok(
        star.y - half >= header && star.x - half >= 0 && star.x + half <= width,
        star.slug,
      );
      // The star is inside its target, which a touch reaches.
      assert.ok(Math.abs(star.sx - star.x) <= half - 3, star.slug);
      assert.ok(Math.abs(star.sy - star.y) <= half - 3, star.slug);
      assert.ok(
        (Math.asin(star.direction.y) * 180) / Math.PI > TREE_LINE,
        star.slug,
      );
    }
    for (const [i, a] of sky.stars.entries())
      for (const b of sky.stars.slice(i + 1))
        assert.ok(
          Math.abs(a.x - b.x) >= (a.size + b.size) / 2 - 1e-9 ||
            Math.abs(a.y - b.y) >= (a.size + b.size) / 2 - 1e-9,
          `${a.slug} ${b.slug}`,
        );
  });
}

test("a phone keeps every tool star; the sky and the lake have fewer of the others", () => {
  const { desktop, mobile } = QUALITY_PROFILES;
  assert.ok(mobile.stars > 0 && mobile.mirroredStars > 0);
  assert.ok(mobile.stars < desktop.stars);
  assert.ok(mobile.mirroredStars < desktop.mirroredStars);
});

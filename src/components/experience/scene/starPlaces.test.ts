import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { TOOLS, visibleDomains } from "../../../content/tools";
import { largestTarget, TARGET_MIN } from "../constellations/skyLayout";
import { NARROW_ASPECT } from "../camera/waypoints";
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

// The top of what stands in front of the sky at #constellations, as each camera sees it, in
// degrees: how far to the side of the view, and how high (measured on the scene).
const TREE_TOPS = {
  // prettier-ignore
  wide: [
    [-52, 18.5], [-48, 25.5], [-44, 25.5], [-40, 24.5], [-36, 24.5], [-32, 22], [-28, 18.5],
    [-24, 13.5], [-20, 13.5], [-16, 13.5], [-12, 10], [-8, 10], [-4, 8], [0, 8],
    [4, 8], [8, 8], [12, 11], [16, 13], [20, 13], [24, 19.5], [28, 23.5],
    [32, 23.5], [36, 23.5], [40, 22.5], [44, 17.5], [48, 12.5], [52, 11],
  ],
  // prettier-ignore
  narrow: [
    [-52, 6.5], [-48, 10.5], [-44, 10.5], [-40, 10.5], [-36, 10], [-32, 10], [-28, 7],
    [-24, 17.5], [-20, 17.5], [-16, 17.5], [-12, 15.5], [-8, 15.5], [-4, 11], [0, 8],
    [4, 7.5], [8, 6.5], [12, 6.5], [16, 5], [20, 5], [24, 4], [28, 4.5],
    [32, 8.5], [36, 8.5], [40, 14], [44, 17.5], [48, 18], [52, 18],
  ],
} satisfies Record<string, [side: number, up: number][]>;

function treeTop(tops: readonly [number, number][], side: number) {
  const i = tops.findIndex(([at]) => at >= side);
  assert.ok(i > 0, `${side} degrees is off the measured sky`);
  const [from, low] = tops[i - 1];
  const [to, high] = tops[i];
  return low + ((high - low) * (side - from)) / (to - from);
}

for (const [width, height] of [
  [1440, 900],
  [1287, 927],
  [1024, 768],
  [1000, 900],
  [820, 1180],
  [768, 1024],
  [700, 600],
  [430, 932],
  [390, 844],
  [360, 640],
  [320, 568],
]) {
  test(`no star is behind a tree at ${width}x${height}`, () => {
    const sky = starPlaces(DOMAINS, width, height, 76, largestTarget(false));
    assert.ok(sky, "no layout");
    const tops = TREE_TOPS[width / height < NARROW_ASPECT ? "narrow" : "wide"];
    const ahead = nightCamera(width, height).getWorldDirection(new Vector3());
    const yaw = Math.atan2(ahead.x, -ahead.z);
    for (const { slug, direction } of sky.stars) {
      const { x, y, z } = direction;
      const side = ((Math.atan2(x, -z) - yaw) * 180) / Math.PI;
      const up = (Math.asin(y) * 180) / Math.PI;
      assert.ok(up > treeTop(tops, side), `${slug}: ${up} at ${side}`);
    }
  });
}

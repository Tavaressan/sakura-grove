import assert from "node:assert/strict";
import { test } from "node:test";
import { TOOLS, visibleDomains } from "../../../content/tools";
import { starPlaces } from "../scene/starPlaces";
import { targetSizes } from "./skyLayout";

const DOMAINS = visibleDomains(TOOLS).map((domain) => ({
  domain,
  tools: TOOLS.filter((t) => t.domain === domain).map(({ slug, role }) => ({
    slug,
    role,
  })),
}));

// The bottom of the folded menu (76 px, measured in Chromium), a mouse or not.
const VIEWPORTS = [
  ["desktop", 1440, 900, 76, true],
  ["phone", 390, 844, 76, false],
  ["small phone", 360, 640, 76, false],
] as const;

const DEGREES = 180 / Math.PI;

for (const [name, width, height, header, mouse] of VIEWPORTS) {
  test(`the constellations are drawn, not gridded: no line near an axis, no right angle (${name})`, () => {
    const sky = starPlaces(DOMAINS, width, height, header, targetSizes(mouse))!;
    const at = new Map(sky.stars.map((s) => [s.slug, s]));
    for (const [a, b] of sky.lines) {
      const p = at.get(a)!;
      const q = at.get(b)!;
      const angle =
        Math.atan2(Math.abs(q.sy - p.sy), Math.abs(q.sx - p.sx)) * DEGREES;
      assert.ok(angle >= 13 && angle <= 77, `${a}-${b} at ${angle}`);
    }
    // Two lines meeting at a star, a right angle apart.
    for (const star of sky.stars) {
      const around = sky.lines
        .flatMap(([a, b]) =>
          a === star.slug ? [b] : b === star.slug ? [a] : [],
        )
        .map((s) => at.get(s)!);
      for (let i = 0; i < around.length; i++)
        for (let j = i + 1; j < around.length; j++) {
          const turn =
            Math.abs(
              (Math.atan2(around[i].sy - star.sy, around[i].sx - star.sx) -
                Math.atan2(around[j].sy - star.sy, around[j].sx - star.sx)) *
                DEGREES,
            ) % 180;
          assert.ok(Math.abs(turn - 90) >= 13, `${star.slug} at ${turn}`);
        }
    }
  });

  test(`each star is drawn inside its own target, which a touch reaches (${name})`, () => {
    const sky = starPlaces(DOMAINS, width, height, header, targetSizes(mouse))!;
    for (const s of sky.stars) {
      assert.ok(Math.abs(s.sx - s.x) <= sky.size / 2 - 3, s.slug);
      assert.ok(Math.abs(s.sy - s.y) <= sky.size / 2 - 3, s.slug);
    }
  });
}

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

// As in scene/starPlaces.test.ts, with how many lines and angles may stay on the
// axes: none where the sky has room; a short phone sky is packed with targets (every
// cell nearly the size of a target), and a few lines can only follow its rows.
const VIEWPORTS = [
  ["desktop", 1440, 900, 76, true, 0],
  ["phone", 390, 844, 76, false, 3],
  ["small phone", 360, 640, 76, false, 5],
] as const;

const DEGREES = 180 / Math.PI;

for (const [name, width, height, header, mouse, most] of VIEWPORTS) {
  test(`the constellations are drawn, not gridded: lines off the axes, few right angles (${name})`, () => {
    const sky = starPlaces(DOMAINS, width, height, header, targetSizes(mouse))!;
    const at = new Map(sky.stars.map((s) => [s.slug, s]));
    const onAxis = sky.lines.filter(([a, b]) => {
      const p = at.get(a)!;
      const q = at.get(b)!;
      const angle =
        Math.atan2(Math.abs(q.y - p.y), Math.abs(q.x - p.x)) * DEGREES;
      return angle < 10 || angle > 80;
    });
    assert.ok(onAxis.length <= most, `${onAxis.length} lines on the axes`);
    // Two lines meeting at a star, a right angle apart.
    let right = 0;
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
              (Math.atan2(around[i].y - star.y, around[i].x - star.x) -
                Math.atan2(around[j].y - star.y, around[j].x - star.x)) *
                DEGREES,
            ) % 180;
          if (Math.abs(turn - 90) < 10) right++;
        }
    }
    assert.ok(right <= most, `${right} right angles`);
  });
}

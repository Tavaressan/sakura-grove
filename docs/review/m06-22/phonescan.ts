// Issue #196: the phones' night cameras near him, as #192's nightsearch.ts (docs/review/m06-21) but faster, with
// today's environment (the right-hand tree at x 19.2, #191). At the night the camera rests
// at the waypoint, so its pose is the waypoint's own (fov 56, `minHfov`), and the travel need not be sampled. For
// each pose, on 390x844 and 360x640: he is whole on the screen and above the introduction's card (its top 692.8 and
// 488.8 px, 15 px kept, as nightpick.py); the stars fit the open sky (skyRect, starBoxes); the ume's points
// on a star button or name (as search.ts's check); his length on screen; the names shown and lost. Only the poses
// where he is above the card are written; where the ume fills over 5% of the open sky, only that share.
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-22/phonescan.ts <spec.json>
// spec: { ume: { glb, place: [x, z, scale, yaw] }, pos: [[x...], [y...], [z...]], yaw: [deg...], pitch: [deg...],
//         floor: [deg...], left?: [deg...] (the sky's left edge, skyRect below; -22 is today's), minHfov?: number }
// all: true lays the stars out for every pose (no 5% cut).
import fs from "node:fs";
import type { CameraPose } from "../../../src/components/experience/camera/interpolate";
import {
  glbPoints,
  ground,
  project,
  starBoxes,
  viewsOf,
} from "../m06-16/search";
import { nearTrees } from "../m06-21/grove";

type V3 = [number, number, number];
const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const [ux, uz, us, uyaw] = spec.ume.place;
const y0 = ground(ux, uz) - 0.05;
const c = Math.cos((uyaw * Math.PI) / 180),
  s = Math.sin((uyaw * Math.PI) / 180);
const ume = (await glbPoints(spec.ume.glb))
  .filter((_, i) => i % 9 === 0)
  .map(
    ([px, py, pz]) =>
      [
        ux + us * (c * px + s * pz),
        y0 + us * py,
        uz + us * (-s * px + c * pz),
      ] as V3,
  );
const canopies = nearTrees([4, 0]);
const BODY: V3[] = [
  [10.6, 2.45, -7.5],
  [10.6, 2.45, -5.8],
];
const SCREENS = [
  ["p", 390, 844, 692.8],
  ["s", 360, 640, 488.8],
] as const;
const minHfov = spec.minHfov ?? 52;
const today = Object.fromEntries(
  SCREENS.map(([v, w, h]) => [
    v,
    viewsOf(null, w, h, 76, [])
      .views.constellations.boxes.filter((b) => b.kind === "name")
      .map((b) => b.text),
  ]),
);
console.log(JSON.stringify({ today, points: ume.length }));
/**
 * search.ts's skyRect (starPlaces.ts's) for the narrow screens, with the sky's left edge at `left` degrees from
 * the view's middle (starPlaces.ts: -22, as the right edge is +22). A left edge right of the middle (left > 0)
 * keeps the stars to the open sky right of the crown: a change of starPlaces.ts that #196 samples.
 */
function skyRect(
  pose: CameraPose,
  w: number,
  h: number,
  floor: number,
  left: number,
) {
  const DEG = Math.PI / 180;
  const yaw = Math.atan2(
    pose.target[0] - pose.position[0],
    pose.position[2] - pose.target[2],
  );
  const at = (side: number, up: number) => {
    const a = yaw + side * DEG;
    const p = project(pose, w, h, [
      pose.position[0] + Math.sin(a) * Math.cos(up * DEG) * 100,
      pose.position[1] + Math.sin(up * DEG) * 100,
      pose.position[2] - Math.cos(a) * Math.cos(up * DEG) * 100,
    ]);
    return p ? { x: p[0], y: p[1] } : { x: NaN, y: NaN };
  };
  const top = 76 + 8;
  let bottom = h - 8;
  for (let side = left; side <= 22 + 1e-9; side += (22 - left) / 8)
    bottom = Math.min(bottom, at(side, floor).y);
  let l = 8,
    r = w - 8;
  for (let up = floor; up < 85; up += 1) {
    const a = at(left, up),
      b = at(22, up);
    if (a.y >= top && a.y <= bottom) l = Math.max(l, a.x);
    if (b.y >= top && b.y <= bottom) r = Math.min(r, b.x);
  }
  return { left: l, top, right: r, bottom };
}
const aim = (p: V3, yaw: number, pitch: number): V3 => {
  const a = (yaw * Math.PI) / 180,
    b = (pitch * Math.PI) / 180;
  return [
    p[0] + Math.sin(a) * Math.cos(b) * 12.8,
    p[1] + Math.sin(b) * 12.8,
    p[2] - Math.cos(a) * Math.cos(b) * 12.8,
  ];
};
for (const x of spec.pos[0])
  for (const y of spec.pos[1])
    for (const z of spec.pos[2]) {
      const canopy = Math.min(
        ...canopies.map(
          ([tx, tz, reach]) => Math.hypot(x - tx, z - tz) - reach,
        ),
      );
      if (canopy < 0 || y <= 3.4) continue;
      for (const yaw of spec.yaw)
        for (const pitch of spec.pitch) {
          const pose: CameraPose = {
            position: [x, y, z],
            target: aim([x, y, z], yaw, pitch),
            fov: 56,
            minHfov,
          };
          const him: Record<string, number[][]> = {};
          let ok = true;
          for (const [v, w, h, card] of SCREENS) {
            const e = BODY.map((q) => project(pose, w, h, q));
            if (
              e.some(
                (p) =>
                  !p || p[0] < 0 || p[0] > w || p[1] < 0 || p[1] > card - 15,
              )
            )
              ok = false;
            else him[v] = e.map((p) => p!.map(Math.round));
          }
          if (!ok) continue;
          for (const floor of spec.floor)
            for (const left of spec.left ?? [-22]) {
              const out: Record<string, unknown> = {
                pos: [x, y, z],
                yaw,
                pitch,
                floor,
                left,
                canopy: +canopy.toFixed(2),
              };
              for (const [v, w, h] of SCREENS) {
                const [a, b] = him[v];
                out[`${v}him`] = him[v];
                out[`${v}len`] = Math.round(
                  Math.hypot(a[0] - b[0], a[1] - b[1]),
                );
                const sky = skyRect(pose, w, h, floor, left);
                // The ume's share inside the open sky: over 5%, the stars are not laid out (the slow part), and
                // the row keeps only that share.
                let inSky = 0;
                for (const q of ume) {
                  const p = project(pose, w, h, q);
                  if (
                    p &&
                    p[0] >= sky.left &&
                    p[0] <= sky.right &&
                    p[1] >= sky.top &&
                    p[1] <= sky.bottom
                  )
                    inSky++;
                }
                out[`${v}inSky`] = +(inSky / ume.length).toFixed(3);
                if (!spec.all && inSky / ume.length > 0.05) continue;
                const boxes = starBoxes(sky, w, h);
                if (!boxes) {
                  ok = false;
                  break;
                }
                const touched = new Set<string>();
                let on = 0;
                for (const q of ume) {
                  const p = project(pose, w, h, q);
                  if (!p || p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > h)
                    continue;
                  on++;
                  for (const b of boxes)
                    if (
                      p[0] >= b.x &&
                      p[0] <= b.x + b.w &&
                      p[1] >= b.y &&
                      p[1] <= b.y + b.h
                    )
                      touched.add(`${b.kind}:${b.text}`);
                }
                const names = boxes
                  .filter((b) => b.kind === "name")
                  .map((b) => b.text);
                Object.assign(out, {
                  [`${v}on`]: +(on / ume.length).toFixed(3),
                  [`${v}stars`]: [...touched].filter((t) =>
                    t.startsWith("star:"),
                  ).length,
                  [`${v}nameHits`]: [...touched].filter((t) =>
                    t.startsWith("name:"),
                  ).length,
                  [`${v}names`]: names.length,
                  [`${v}lost`]: today[v].filter((n) => !names.includes(n)),
                });
              }
              if (ok) console.log(JSON.stringify(out));
              ok = true;
            }
        }
    }

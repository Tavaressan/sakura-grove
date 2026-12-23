// Issue #192: a grid over the #constellations camera, as #175's camsearch.ts, that also scores the sky's names and
// the header. The wide pose is judged at 1440x900 and the narrow one at 390x844 and 360x640, each on its own grid.
// For each camera (a position, then the aim as a yaw and a pitch, 12.8 m out, as today's) and sky floor:
//   - `fits`: whether the stars fit the open sky (search.ts's skyRect and starBoxes);
//   - `names`: how many names the sky shows, and `lost`: which of today's names (today's camera, same screen) it
//     no longer shows;
//   - `ume`, `tree`: the star buttons and names the ume and the right-hand tree (moved by `tree`) touch;
//     `others`: those the grove's other trees touch (grove.ts: the open trees, the small sakuras, the hero, the tree
//     line), by kind;
//   - `canopy`: the camera's least distance, on the ground, to the edge of a canopy of horizonTravel.test.ts's
//     NEAR_TREES (the right-hand one moved); under 0 it stands inside one;
//   - `hdr`: the ume's points in "Vitor Tavares"'s box (grown by 4 px);
//   - `him`: his body's two ends on screen; `y`: the camera's height (horizonTravel.test.ts asks y > 3.4).
// Run from the repository root:
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-21/nightsearch.ts <spec.json>
// spec: { ume: { glb, place: [x, z, scale, yaw] }, tree: [dx, dz], which: "wide" | "narrow",
//         pos: [[x...], [y...], [z...]], yaw: [deg...], pitch: [deg...], floor: [deg...], minHfov?: number }
import fs from "node:fs";
import type { Vector3Tuple } from "three";
import type { HillCam } from "../m06-16/hill175";
import { check, glbPoints, ground, project, VIEWPORTS, viewsOf } from "../m06-16/search";
import { grovePoints, nearTrees } from "./grove";

type V3 = [number, number, number];
const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const [ux, uz, us, uyaw] = spec.ume.place;
const y0 = ground(ux, uz) - 0.05;
const c = Math.cos((uyaw * Math.PI) / 180), s = Math.sin((uyaw * Math.PI) / 180);
const ume = (await glbPoints(spec.ume.glb))
  .filter((_, i) => i % 5 === 0)
  .map(([px, py, pz]) => [ux + us * (c * px + s * pz), y0 + us * py, uz + us * (-s * px + c * pz)] as V3);
const { right: tree, ...others } = grovePoints(spec.tree);
const canopies = nearTrees(spec.tree);
const BODY: V3[] = [[10.6, 2.45, -7.5], [10.6, 2.45, -5.8]];
const NAME = { y: 20.4 - 4, h: 35.2 + 8, w: 115.8 + 8, left: { desktop: 44, phone: 12, small: 12 } as Record<string, number> };
const aim = (p: V3, yaw: number, pitch: number): Vector3Tuple => {
  const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180;
  return [p[0] + Math.sin(a) * Math.cos(b) * 12.8, p[1] + Math.sin(b) * 12.8, p[2] - Math.cos(a) * Math.cos(b) * 12.8];
};
const screens = Object.entries(VIEWPORTS).filter(([vp]) => (spec.which === "wide" ? vp === "desktop" : vp !== "desktop"));
const namesOf = (views: ReturnType<typeof viewsOf>) =>
  views.views.constellations.boxes.filter((b) => b.kind === "name").map((b) => b.text);
const today = Object.fromEntries(screens.map(([vp, [w, h]]) => [vp, namesOf(viewsOf(null, w, h, 76, []))]));
/** What the other trees touch under today's camera: the far tree line already touches a few stars today. */
const touches = (views: ReturnType<typeof viewsOf>, w: number, h: number) =>
  Object.fromEntries(
    Object.entries(others).flatMap(([kind, pts]) => {
      const o = check(pts, views, w, h, false);
      return o.cStars || o.cNames ? [[kind, [o.cStars, o.cNames]]] : [];
    }),
  );
const todayOthers = Object.fromEntries(screens.map(([vp, [w, h]]) => [vp, touches(viewsOf(null, w, h, 76, []), w, h)]));
console.log(JSON.stringify({ today, todayOthers }));

for (const x of spec.pos[0])
  for (const y of spec.pos[1])
    for (const z of spec.pos[2])
      for (const yaw of spec.yaw)
        for (const pitch of spec.pitch)
          for (const floor of spec.floor) {
            const position: V3 = [x, y, z];
            const target = aim(position, yaw, pitch);
            const pose = spec.which === "wide" ? { position, target } : { narrow: { position, target, ...(spec.minHfov ? { minHfov: spec.minHfov } : {}) } };
            const cam: HillCam = {
              constellations: pose,
              sky: spec.which === "wide" ? { floor } : { floorNarrow: floor },
            };
            const canopy = Math.min(...canopies.map(([tx, tz, reach]) => Math.hypot(x - tx, z - tz) - reach));
            const out: Record<string, unknown> = { pos: position, yaw, pitch, floor, target: target.map((t) => +t.toFixed(2)), canopy: +canopy.toFixed(2) };
            for (const [vp, [w, h]] of screens) {
              const v = vp[0];
              const views = viewsOf(cam, w, h, 76, []);
              const night = views.views.constellations;
              out[`${v}fits`] = night.fits ? 1 : 0;
              const names = namesOf(views);
              out[`${v}names`] = names.length;
              out[`${v}lost`] = today[vp].filter((n) => !names.includes(n));
              const u = check(ume, views, w, h, false);
              const t = check(tree, views, w, h, false);
              out[`${v}ume`] = [u.cStars, u.cNames];
              out[`${v}tree`] = [t.cStars, t.cNames];
              out[`${v}others`] = touches(views, w, h);
              let hdr = 0;
              for (const q of ume) {
                const p = project(night.pose, w, h, q);
                if (p && p[0] >= NAME.left[vp] && p[0] <= NAME.left[vp] + NAME.w && p[1] >= NAME.y && p[1] <= NAME.y + NAME.h) hdr++;
              }
              out[`${v}hdr`] = hdr;
              out[`${v}him`] = BODY.map((q) => project(night.pose, w, h, q)?.map(Math.round) ?? null);
            }
            console.log(JSON.stringify(out));
          }

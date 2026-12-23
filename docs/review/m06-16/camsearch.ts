// Issue #175: a grid over the #constellations camera for one ume placement and the right-hand tree's moves. For
// each camera (position, then the aim as a yaw and a pitch, 12.8 m out, as today's), at 1440x900, 390x844 and
// 360x640: whether the stars fit the open sky (search.ts's skyRect and starBoxes), how many star buttons and
// names the ume and the moved tree touch, and where he lies on screen (his body's two ends, LYING of
// build_grove.py, head toward +Z). The narrow screens keep today's rule of a higher aim (`narrowPitch`).
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-16/camsearch.ts <spec.json>
// spec: { ume: { glb, place: [x, z, scale, yaw] }, tree: [[dx, dz], ...], pos: [[x...], [y...], [z...]],
//         yaw: [deg...], pitch: [deg...], narrowPitch: [deg...], sky?: { floor, side, sideNarrow }, screens?: [names] }
import fs from "node:fs";
import type { Vector3Tuple } from "three";
import type { HillCam } from "./hill175";
import { check, glbPoints, ground, project, RIGHT_TREE, rightTreePoints, VIEWPORTS, viewsOf } from "./search";

type V3 = [number, number, number];
const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const [ux, uz, us, uyaw] = spec.ume.place;
const y0 = ground(ux, uz) - 0.05;
const c = Math.cos((uyaw * Math.PI) / 180), s = Math.sin((uyaw * Math.PI) / 180);
const ume = (await glbPoints(spec.ume.glb)).filter((_, i) => i % 15 === 0).map(([px, py, pz]) => [ux + us * (c * px + s * pz), y0 + us * py, uz + us * (-s * px + c * pz)] as V3);
const [rx, rz] = RIGHT_TREE;
const trees = (spec.tree as [number, number][]).map(([dx, dz]) => {
  const dy = ground(rx + dx, rz + dz) - ground(rx, rz);
  return { move: [dx, dz], pts: rightTreePoints().filter((_, i) => i % 3 === 0).map(([x, y, z]) => [x + dx, y + dy, z + dz] as V3) };
});
const BODY: V3[] = [[10.6, 2.45, -7.5], [10.6, 2.45, -5.8]];
const aim = (p: V3, yaw: number, pitch: number): Vector3Tuple => {
  const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180;
  return [p[0] + Math.sin(a) * Math.cos(b) * 12.8, p[1] + Math.sin(b) * 12.8, p[2] - Math.cos(a) * Math.cos(b) * 12.8];
};
for (const x of spec.pos[0])
  for (const y of spec.pos[1])
    for (const z of spec.pos[2])
      for (const yaw of spec.yaw)
        for (const pitch of spec.pitch)
          for (const np of spec.narrowPitch) {
            const position: V3 = [x, y, z];
            const cam: HillCam = {
              constellations: { position, target: aim(position, yaw, pitch), narrow: { target: aim(position, yaw, np) } },
              sky: spec.sky,
            };
            const out: Record<string, unknown> = { pos: position, yaw, pitch, narrowPitch: np };
            for (const [vp, [w, h]] of Object.entries(VIEWPORTS).filter(([vp]) => !spec.screens || spec.screens.includes(vp))) {
              const v = vp[0];
              const views = viewsOf(cam, w, h, 76, []);
              const night = views.views.constellations;
              const body = BODY.map((q) => project(night.pose, w, h, q));
              out[`${v}him`] = body.map((b) => (b ? [Math.round(b[0]), Math.round(b[1])] : null));
              out[`${v}fits`] = night.fits ? 1 : 0;
              const u = check(ume, views, w, h, false);
              out[`${v}ume`] = [u.cStars, u.cNames];
              out[`${v}tree`] = trees.map((t) => {
                const r = check(t.pts, views, w, h, false);
                return [r.cStars, r.cNames];
              });
            }
            console.log(JSON.stringify(out));
          }

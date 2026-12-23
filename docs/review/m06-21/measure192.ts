// Issue #192: #175's measure.ts (docs/review/m06-16) for this issue's variants, with the camera sets from a file and
// these additions, at 1440x900, 390x844 and 360x640:
//   - at #constellations, the names the sky shows and which of today's it loses (search.ts's starBoxes);
//   - the ume's points in "Vitor Tavares"'s box (grown by 4 px) at Katawaredoki, #constellations and #horizon;
//   - the star buttons and names the grove's other trees touch (grove.ts), next to today's camera's;
//   - on every travel, the nearest the camera comes to the small sakuras (grove.ts), as to the ume and the tree;
//   - the dawn travel against horizonTravel.test.ts's rules (y > 3.4, 1.8 m from him, out of NEAR_TREES with the
//     right-hand one moved, under 2.5 degrees a step), as #175's viasearch.ts.
// Run from the repository root:
//   CAMS=<cams.json> node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-21/measure192.ts <variants.json>
// cams.json: { name: HillCam }; variants.json: { name: { glb?, place?: [x, z, scale, yaw], tree?: [dx, dz], cam?: name } }
import fs from "node:fs";
import { sampleJourney, type CameraPose } from "../../../src/components/experience/camera/interpolate";
import { RISE_POSITION } from "../../../src/components/experience/scene/layout";
import type { HillCam } from "../m06-16/hill175";
import { check, glbPoints, ground, project, VIEWPORTS, viewsOf, waypointsOf } from "../m06-16/search";
import { grovePoints, nearTrees } from "./grove";

type V3 = [number, number, number];
const CAMS: Record<string, HillCam> = process.env.CAMS ? JSON.parse(fs.readFileSync(process.env.CAMS, "utf8")) : {};
const variants: Record<string, { glb?: string; place?: [number, number, number, number]; tree?: [number, number]; cam?: string }> =
  JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const BODY = { x: [10.25, 10.95], z: [-7.6, -5.8] };
const NAME = { y: 20.4 - 4, h: 35.2 + 8, w: 115.8 + 8, left: { desktop: 44, phone: 12, small: 12 } as Record<string, number> };
const namesOf = (v: ReturnType<typeof viewsOf>) => v.views.constellations.boxes.filter((b) => b.kind === "name").map((b) => b.text);
const pose = (): CameraPose => ({ position: [0, 0, 0], target: [0, 0, 0], fov: 0, minHfov: 0 });

const report: Record<string, unknown> = {};
for (const [name, v] of Object.entries(variants)) {
  const cam = v.cam ? CAMS[v.cam] : null;
  if (v.cam && !cam) throw new Error(`no cam ${v.cam}`);
  const tree = v.tree ?? [0, 0];
  const { right, sakuras, ...rest } = grovePoints(tree);
  const objects: Record<string, V3[]> = { tree: right, sakuras };
  const r: Record<string, unknown> = {};
  report[name] = r;
  if (v.glb && v.place) {
    const [x, z, scale, yaw] = v.place;
    const y0 = ground(x, z) - 0.05;
    const c = Math.cos((yaw * Math.PI) / 180), s = Math.sin((yaw * Math.PI) / 180);
    const pts = (await glbPoints(v.glb)).map(([px, py, pz]) => [x + scale * (c * px + s * pz), y0 + scale * py, z + scale * (-s * px + c * pz)] as V3);
    objects.ume = pts;
    const high = pts.filter((q) => q[1] > y0 + 1);
    r.over = +(high.filter((q) => q[0] >= BODY.x[0] && q[0] <= BODY.x[1] && q[2] >= BODY.z[0] && q[2] <= BODY.z[1]).length / pts.length).toFixed(3);
    const cells = new Set(high.map((q) => `${Math.floor(q[0] * 10)},${Math.floor(q[2] * 10)}`));
    let n = 0, covered = 0;
    for (let cx = Math.floor(BODY.x[0] * 10); cx < Math.ceil(BODY.x[1] * 10); cx++)
      for (let cz = Math.floor(BODY.z[0] * 10); cz < Math.ceil(BODY.z[1] * 10); cz++, n++) if (cells.has(`${cx},${cz}`)) covered++;
    r.cover = +(covered / n).toFixed(3);
    r.crownTop = +(pts.reduce((m, q) => Math.max(m, q[1]), -Infinity) - y0).toFixed(2);
  }
  const others = { ...rest };
  for (const [vp, [w, h]] of Object.entries(VIEWPORTS)) {
    const views = viewsOf(cam, w, h, 76, []);
    const today = viewsOf(null, w, h, 76, []);
    const names = namesOf(views);
    r[`${vp} names`] = { shown: names.length, lost: namesOf(today).filter((t) => !names.includes(t)) };
    r[`${vp} suns`] = { katawaredoki: views.views.katawaredoki.sun?.map(Math.round), horizon: views.views.horizon.sun?.map(Math.round) };
    r[`${vp} stars fit`] = views.views.constellations.fits;
    const touches = (vw: typeof views) =>
      Object.fromEntries(
        Object.entries(others).flatMap(([kind, pts]) => {
          const o = check(pts, { ...vw, path: [] }, w, h, false);
          return o.cStars || o.cNames ? [[kind, [o.cStars, o.cNames]]] : [];
        }),
      );
    r[`${vp} others`] = { now: touches(views), today: touches(today) };
    const wps = waypointsOf(cam, w / h);
    const at = (id: string) => wps.find((q) => q.id === id)!.at;
    for (const [obj, pts] of Object.entries(objects)) {
      const res: Record<string, unknown> = { ...check(pts.filter((_, i) => i % 3 === 0), { ...views, path: [] }, w, h, false) };
      if (obj === "ume")
        for (const id of ["katawaredoki", "constellations", "horizon"]) {
          let hits = 0;
          for (const q of pts) {
            const p = project(views.views[id].pose, w, h, q);
            if (p && p[0] >= NAME.left[vp] && p[0] <= NAME.left[vp] + NAME.w && p[1] >= NAME.y && p[1] <= NAME.y + NAME.h) hits++;
          }
          res[`${id[0]}Hdr`] = hits;
        }
      // The travels, every fifth point, then every point at the nearest step.
      const p0 = pose();
      const near: Record<string, { m: number; p: number }> = {};
      for (let i = 0; i <= 4000; i++) {
        const p = at("companion") + ((1 - at("companion")) * i) / 4000;
        sampleJourney(p, p0, wps);
        const leg = p <= at("katawaredoki") ? "to katawaredoki" : p <= at("constellations") ? "to constellations" : "to horizon";
        let best = Infinity;
        for (let k = 0; k < pts.length; k += 5) best = Math.min(best, Math.hypot(pts[k][0] - p0.position[0], pts[k][1] - p0.position[1], pts[k][2] - p0.position[2]));
        if (!near[leg] || best < near[leg].m) near[leg] = { m: best, p };
      }
      for (const [leg, nr] of Object.entries(near)) {
        sampleJourney(nr.p, p0, wps);
        let best = Infinity;
        for (const q of pts) best = Math.min(best, Math.hypot(q[0] - p0.position[0], q[1] - p0.position[1], q[2] - p0.position[2]));
        res[leg] = { metres: +best.toFixed(2), svh: +(nr.p * 1120).toFixed(1) };
      }
      r[`${vp} ${obj}`] = res;
    }
    // horizonTravel.test.ts's rules on the dawn travel, the right-hand tree moved.
    const night = wps.find((q) => q.id === "constellations")!;
    const p1 = pose();
    let low = Infinity, him = Infinity, margin = Infinity, turn = 0;
    let yaw: number | null = null;
    for (let i = 0; i <= 200; i++) {
      const { position: [x, y, z], target } = sampleJourney(night.at + ((1 - night.at) * i) / 200, p1, wps);
      low = Math.min(low, y);
      him = Math.min(him, Math.hypot(x - RISE_POSITION[0], z - RISE_POSITION[2]));
      for (const [tx, tz, reach] of nearTrees(tree)) margin = Math.min(margin, Math.hypot(x - tx, z - tz) - reach);
      const now = Math.atan2(target[0] - x, target[2] - z);
      if (yaw !== null) turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(now - yaw), Math.cos(now - yaw))));
      yaw = now;
    }
    r[`${vp} dawn rules`] = { low: +low.toFixed(2), him: +him.toFixed(2), treesMargin: +margin.toFixed(2), turnDeg: +((turn * 180) / Math.PI).toFixed(2) };
  }
}
console.log(JSON.stringify(report, null, 1));

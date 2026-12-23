// Issue #175 (from #169's measure.ts, docs/review/m06-13): for each variant (a ume GLB and placement, a move of
// the right-hand tree and a camera set of hill175.ts), at 1440x900, 390x844 and 360x640, every point:
//   - the nearest the camera comes to the ume and to the moved tree on each travel (from the companion on, 4,000
//     steps), and where;
//   - at Katawaredoki and #horizon, the nearest screen distance from each to the sun (sunAt and dawnSunAt of src/,
//     projected), and how many points fall within 45 px of it;
//   - at #constellations, the star buttons and names each touches (the stars laid out for the variant's camera);
//     at #horizon, the Horizon's text boxes it touches (today's, from capture.mjs's results);
//   - for the ume: `over` (#169's share of its points above his body) and `cover`, the share of his body's
//     ground (10 cm cells, x 10.25..10.95, z -7.6..-5.8) that has some point of the crown over it, 1 m up or more.
// Run from the repository root:
//   RESULTS=<results.json> node --no-warnings --import ./scripts/companion/register.mjs \
//     docs/review/m06-16/measure.ts <variants.json>
// variants.json: { name: { glb?: path, place?: [x, z, scale, yaw], tree?: [dx, dz], cam?: name in hill175.ts's CAMS } }
import fs from "node:fs";
import { sampleJourney, type CameraPose } from "../../../src/components/experience/camera/interpolate";
import { CAMS } from "./hill175";
import { check, glbPoints, ground, RIGHT_TREE, rightTreePoints, VIEWPORTS, viewsOf, waypointsOf } from "./search";

type V3 = [number, number, number];
type Box = { kind: string; text: string; x: number; y: number; w: number; h: number };
const results = process.env.RESULTS ? JSON.parse(fs.readFileSync(process.env.RESULTS, "utf8")) : {};
const variants: Record<string, { glb?: string; place?: [number, number, number, number]; tree?: [number, number]; cam?: string }> = JSON.parse(
  fs.readFileSync(process.argv[2], "utf8"),
);
const BODY = { x: [10.25, 10.95], z: [-7.6, -5.8] };

const report: Record<string, unknown> = {};
for (const [name, v] of Object.entries(variants)) {
  const cam = v.cam ? CAMS[v.cam] : null;
  if (v.cam && !cam) throw new Error(`no cam ${v.cam}`);
  const objects: Record<string, V3[]> = {};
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
    r.points = pts.length;
  }
  {
    const [dx, dz] = v.tree ?? [0, 0];
    const [rx, rz] = RIGHT_TREE;
    const dy = ground(rx + dx, rz + dz) - ground(rx, rz);
    objects.tree = rightTreePoints().map(([x, y, z]) => [x + dx, y + dy, z + dz] as V3);
  }
  for (const [vp, [w, h]] of Object.entries(VIEWPORTS)) {
    const boxes: Box[] = (results[`today-h-${vp[0]}`]?.rects ?? []).filter((b: Box) => b.kind === "horizon");
    const views = viewsOf(cam, w, h, 76, boxes);
    const wps = waypointsOf(cam, w / h);
    const at = (id: string) => wps.find((q) => q.id === id)!.at;
    for (const [obj, pts] of Object.entries(objects)) {
      const res: Record<string, unknown> = { ...check(pts.filter((_, i) => i % 3 === 0), { ...views, path: [] }, w, h, false) };
      // The travels, every fifth point, then every point at the nearest step.
      const pose: CameraPose = { position: [0, 0, 0], target: [0, 0, 0], fov: 0, minHfov: 0 };
      const near: Record<string, { m: number; p: number }> = {};
      for (let i = 0; i <= 4000; i++) {
        const p = at("companion") + ((1 - at("companion")) * i) / 4000;
        sampleJourney(p, pose, wps);
        const leg = p <= at("katawaredoki") ? "to katawaredoki" : p <= at("constellations") ? "to constellations" : "to horizon";
        let best = Infinity;
        for (let k = 0; k < pts.length; k += 5) best = Math.min(best, Math.hypot(pts[k][0] - pose.position[0], pts[k][1] - pose.position[1], pts[k][2] - pose.position[2]));
        if (!near[leg] || best < near[leg].m) near[leg] = { m: best, p };
      }
      for (const [leg, n] of Object.entries(near)) {
        sampleJourney(n.p, pose, wps);
        let best = Infinity;
        for (const q of pts) best = Math.min(best, Math.hypot(q[0] - pose.position[0], q[1] - pose.position[1], q[2] - pose.position[2]));
        res[leg] = { metres: +best.toFixed(2), svh: +(n.p * 1120).toFixed(1) };
      }
      r[`${vp} ${obj}`] = res;
    }
    r[`${vp} suns`] = { katawaredoki: views.views.katawaredoki.sun?.map(Math.round), horizon: views.views.horizon.sun?.map(Math.round) };
    r[`${vp} stars fit`] = views.views.constellations.fits;
  }
}
console.log(JSON.stringify(report, null, 1));

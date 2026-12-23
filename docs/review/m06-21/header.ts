// Issue #192: V1's ume (#175) against the header's name at Katawaredoki. For each placement of the tree (x, z,
// scale, yaw) and each Katawaredoki camera (a `katawaredoki` pose of hill175.ts's HillCam, or today's), at
// 1440x900, 390x844 and 360x640:
//   - `hdr`: the tree's points inside "Vitor Tavares"'s box (capture.mjs, the same on the three screens but for
//     its left: 48 px on the desktop, 16 px on the phones), grown by `margin` px, at Katawaredoki and at #horizon;
//   - `kSun`, `hSun`: the nearest screen distance to the sun (search.ts's check);
//   - `him`: where his body's two ends fall at Katawaredoki (LYING of build_grove.py), to see the framing;
//   - `over` and `cover` as #175's measure.ts.
// Run from the repository root:
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-21/header.ts <spec.json>
// spec: { glb, step?: every n-th point (default 3), margin?: px (default 4),
//         places: [[x, z, scale, yaw], ...] or { x: [from, to, step], z: [...], scale: [...], yaw: [...] },
//         kcams: [null | Pose, ...] }
import fs from "node:fs";
import type { HillCam } from "../m06-16/hill175";
import { check, glbPoints, ground, project, VIEWPORTS, viewsOf } from "../m06-16/search";

type V3 = [number, number, number];
const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const step = spec.step ?? 3;
const margin = spec.margin ?? 4;
const local = (await glbPoints(spec.glb)).filter((_, i) => i % step === 0);
const NAME = { y: 20.4, w: 115.8, h: 35.2, left: { desktop: 48, phone: 16, small: 16 } as Record<string, number> };
const BODY: V3[] = [[10.6, 2.45, -7.5], [10.6, 2.45, -5.8]];
const CELLS = { x: [10.25, 10.95], z: [-7.6, -5.8] };

const range = ([a, b, s]: number[]) => {
  const out = [];
  for (let v = a; v <= b + 1e-9; v += s) out.push(+v.toFixed(3));
  return out;
};
const places: number[][] = Array.isArray(spec.places)
  ? spec.places
  : range(spec.places.x).flatMap((x) =>
      range(spec.places.z).flatMap((z) =>
        spec.places.scale.flatMap((scale: number) => spec.places.yaw.map((yaw: number) => [x, z, scale, yaw])),
      ),
    );

for (const kcam of spec.kcams as (HillCam["katawaredoki"] | null)[]) {
  const cam: HillCam | null = kcam ? { katawaredoki: kcam } : null;
  const screens = Object.entries(VIEWPORTS).map(([vp, [w, h]]) => ({ vp, w, h, views: viewsOf(cam, w, h, 76, []) }));
  for (const [x, z, scale, yaw] of places) {
    const y0 = ground(x, z) - 0.05;
    const c = Math.cos((yaw * Math.PI) / 180), s = Math.sin((yaw * Math.PI) / 180);
    const pts = local.map(([px, py, pz]) => [x + scale * (c * px + s * pz), y0 + scale * py, z + scale * (-s * px + c * pz)] as V3);
    const high = pts.filter((q) => q[1] > y0 + 1);
    const cells = new Set(high.map((q) => `${Math.floor(q[0] * 10)},${Math.floor(q[2] * 10)}`));
    let n = 0, covered = 0;
    for (let cx = Math.floor(CELLS.x[0] * 10); cx < Math.ceil(CELLS.x[1] * 10); cx++)
      for (let cz = Math.floor(CELLS.z[0] * 10); cz < Math.ceil(CELLS.z[1] * 10); cz++, n++) if (cells.has(`${cx},${cz}`)) covered++;
    const out: Record<string, unknown> = { kcam, place: [x, z, scale, yaw], cover: +(covered / n).toFixed(3) };
    out.over = +(high.filter((q) => q[0] >= CELLS.x[0] && q[0] <= CELLS.x[1] && q[2] >= CELLS.z[0] && q[2] <= CELLS.z[1]).length / pts.length).toFixed(3);
    for (const { vp, w, h, views } of screens) {
      const v = vp[0];
      const x0 = NAME.left[vp] - margin, x1 = NAME.left[vp] + NAME.w + margin;
      const y1 = NAME.y - margin, y2 = NAME.y + NAME.h + margin;
      for (const id of ["katawaredoki", "horizon"]) {
        let hits = 0;
        for (const q of pts) {
          const p = project(views.views[id].pose, w, h, q);
          if (p && p[0] >= x0 && p[0] <= x1 && p[1] >= y1 && p[1] <= y2) hits++;
        }
        out[`${v}${id[0]}Hdr`] = hits;
      }
      const r = check(pts, { ...views, path: [] }, w, h, false);
      out[`${v}kSun`] = r.kSun;
      out[`${v}hSun`] = r.hSun;
      out[`${v}him`] = BODY.map((q) => project(views.views.katawaredoki.pose, w, h, q)?.map(Math.round) ?? null);
    }
    console.log(JSON.stringify(out));
  }
}

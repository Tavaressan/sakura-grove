// Issue #169: a grid search over placements (as #166's search.ts, docs/review/m06-10), with main's journey and
// #165's dawn. For each candidate (x, z, scale, yaw): the nearest the camera comes to the tree from the
// companion on (800 steps, every 15th tree point), the smallest screen gap to the sun at Katawaredoki and at
// #horizon, and the tree points inside a star button or name at #constellations or the Horizon's text, at
// 1440x900 and 390x844; and `over`, the share of the tree's points above his body (BODY, x and z, lying on
// LYING of build_grove.py, head toward +Z; more than 1 m over the ground). Run like measure.ts:
//   RESULTS=<results.json> node --no-warnings --import ./scripts/companion/register.mjs \
//     docs/review/m06-13/search.ts '<ume glb>' '[[x0, x1, step], [z0, z1, step], [yaws], [scales]]'
import fs from "node:fs";
import { NodeIO, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { cameraFov, sampleJourney, type CameraPose } from "../../../src/components/experience/camera/interpolate";
import { waypointsFor } from "../../../src/components/experience/camera/waypoints";
import { dawnSunAt, sunAt, type Sun } from "../../../src/components/experience/scene/sunset";

type V3 = [number, number, number];
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });

const mul = (m: number[], [x, y, z]: V3): V3 => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];
const quatRot = ([qx, qy, qz, qw]: number[], [x, y, z]: V3): V3 => {
  // v + 2w(q×v) + 2q×(q×v)
  const cx = qy * z - qz * y, cy = qz * x - qx * z, cz = qx * y - qy * x;
  const dx = qy * cz - qz * cy, dy = qz * cx - qx * cz, dz = qx * cy - qy * cx;
  return [x + 2 * (qw * cx + dx), y + 2 * (qw * cy + dy), z + 2 * (qw * cz + dz)];
};

/** Every vertex of the tree in its own space (the wood, and each flower instance). */
async function treePoints(file: string): Promise<V3[]> {
  const doc = await io.read(file);
  const out: V3[] = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const world = node.getWorldMatrix() as unknown as number[];
    const verts: V3[] = [];
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute("POSITION")!;
      for (let i = 0; i < pos.getCount(); i++) verts.push(pos.getElement(i, [0, 0, 0]) as V3);
    }
    type Attribute = { getCount(): number; getElement(i: number, t: number[]): number[] };
    const inst = node.getExtension("EXT_mesh_gpu_instancing") as unknown as { getAttribute(n: string): Attribute | null } | null;
    if (!inst) {
      for (const v of verts) out.push(mul(world, v));
      continue;
    }
    const t = inst.getAttribute("TRANSLATION")!, r = inst.getAttribute("ROTATION"), s = inst.getAttribute("SCALE");
    for (let i = 0; i < t.getCount(); i++) {
      const ti = t.getElement(i, []), ri = r?.getElement(i, []) ?? [0, 0, 0, 1], si = s?.getElement(i, []) ?? [1, 1, 1];
      for (const v of verts) {
        const p = quatRot(ri, [v[0] * si[0], v[1] * si[1], v[2] * si[2]]);
        out.push(mul(world, [p[0] + ti[0], p[1] + ti[1], p[2] + ti[2]]));
      }
    }
  }
  return out;
}

/** The ground's height under (x, z): a ray down to Terrain_Ground, as Ume.tsx does. */
async function groundAt(): Promise<(x: number, z: number) => number> {
  const doc = await io.read("public/models/environment/grove-environment.glb");
  const node = doc.getRoot().listNodes().find((n: Node) => n.getName() === "Terrain_Ground")!;
  const m = node.getWorldMatrix() as unknown as number[];
  const tris: V3[][] = [];
  for (const prim of node.getMesh()!.listPrimitives()) {
    const pos = prim.getAttribute("POSITION")!, idx = prim.getIndices()!;
    const v = (i: number) => mul(m, pos.getElement(idx.getScalar(i), [0, 0, 0]) as V3);
    for (let i = 0; i < idx.getCount(); i += 3) tris.push([v(i), v(i + 1), v(i + 2)]);
  }
  return (x, z) => {
    let best = -Infinity;
    for (const [a, b, c] of tris) {
      // Barycentric in the XZ plane.
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
      const l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      const l3 = 1 - l1 - l2;
      if (l1 >= 0 && l2 >= 0 && l3 >= 0) best = Math.max(best, l1 * a[1] + l2 * b[1] + l3 * c[1]);
    }
    return best;
  };
}

const VIEWPORTS = { desktop: [1440, 900], phone: [390, 844] } as const;

/** Screen pixel of a world point for a pose, or null behind the camera. */
function project(pose: CameraPose, w: number, h: number, p: V3): [number, number] | null {
  const f = pose.target.map((t, k) => t - pose.position[k]) as V3;
  const n = Math.hypot(...f);
  const fw: V3 = [f[0] / n, f[1] / n, f[2] / n];
  let r: V3 = [-fw[2], 0, fw[0]]; // forward × up
  const rn = Math.hypot(...r);
  r = [r[0] / rn, r[1] / rn, r[2] / rn];
  const u: V3 = [r[1] * fw[2] - r[2] * fw[1], r[2] * fw[0] - r[0] * fw[2], r[0] * fw[1] - r[1] * fw[0]];
  const d: V3 = [p[0] - pose.position[0], p[1] - pose.position[1], p[2] - pose.position[2]];
  const z = d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2];
  if (z <= 0.1) return null;
  const t = Math.tan((cameraFov(pose, w / h) * Math.PI) / 360);
  const x = (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / (z * t * (w / h));
  const y = (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / (z * t);
  return [((x + 1) / 2) * w, ((1 - y) / 2) * h];
}


type Box = { kind: string; text: string; x: number; y: number; w: number; h: number };
const results = process.env.RESULTS ? JSON.parse(fs.readFileSync(process.env.RESULTS, "utf8")) : null;
const rects = (job: string, kinds: string[]): Box[] => (results?.[job]?.rects ?? []).filter((r: Box) => kinds.includes(r.kind));

const BODY = { x: [10.25, 10.95], z: [-7.6, -5.8] };
const [glb, grid] = process.argv.slice(2);
const [cx, cz, yaws, scales] = JSON.parse(grid);
const ground = await groundAt();
const tree = (await treePoints(glb)).filter((_, i) => i % 15 === 0);
const views: Record<string, { pose: CameraPose; sun: [number, number] | null; boxes: Box[] }> = {};
const paths: Record<string, V3[]> = {};
for (const [vp, [w, h]] of Object.entries(VIEWPORTS)) {
  const wps = waypointsFor(w / h);
  const start = wps.find((q) => q.id === "companion")!.at;
  paths[vp] = [];
  for (let i = 0; i <= 800; i++) {
    const pose: CameraPose = { position: [0, 0, 0], target: [0, 0, 0], fov: 0, minHfov: 0 };
    sampleJourney(start + ((1 - start) * i) / 800, pose, wps);
    paths[vp].push(pose.position as V3);
  }
  for (const id of ["katawaredoki", "constellations", "horizon"]) {
    const pose: CameraPose = { position: [0, 0, 0], target: [0, 0, 0], fov: 0, minHfov: 0 };
    const at = wps.find((q) => q.id === id)!.at;
    sampleJourney(at, pose, wps);
    const sunDir: Sun = { x: 0, y: 0, z: 0, elevation: 0, toSun: 0, light: 0, disc: 0, glow: 0 };
    dawnSunAt(at, sunAt(at, sunDir, wps), wps);
    const sun = id === "constellations" ? null : project(pose, w, h, [pose.position[0] + sunDir.x * 1000, pose.position[1] + sunDir.y * 1000, pose.position[2] + sunDir.z * 1000]);
    const v = vp[0];
    views[`${vp} ${id}`] = { pose, sun, boxes: id === "constellations" ? rects(`today-c-${v}`, ["star", "name"]) : id === "horizon" ? rects(`today-h-${v}`, ["horizon"]) : [] };
  }
}
for (let x = cx[0]; x <= cx[1] + 1e-9; x += cx[2])
  for (let z = cz[0]; z <= cz[1] + 1e-9; z += cz[2])
    for (const yaw of yaws)
      for (const scale of scales) {
        const y0 = ground(x, z) - 0.05;
        const c = Math.cos((yaw * Math.PI) / 180), s = Math.sin((yaw * Math.PI) / 180);
        const pts: V3[] = tree.map(([px, py, pz]) => [x + scale * (c * px + s * pz), y0 + scale * py, z + scale * (-s * px + c * pz)]);
        const res: Record<string, number> = {};
        res.over = +(pts.filter((q) => q[0] >= BODY.x[0] && q[0] <= BODY.x[1] && q[2] >= BODY.z[0] && q[2] <= BODY.z[1] && q[1] > y0 + 1).length / pts.length).toFixed(3);
        for (const [vp, [w, h]] of Object.entries(VIEWPORTS)) {
          const v = vp[0];
          let near = Infinity;
          for (const cam of paths[vp]) for (const q of pts) near = Math.min(near, Math.hypot(q[0] - cam[0], q[1] - cam[1], q[2] - cam[2]));
          res[`${v}cam`] = +near.toFixed(2);
          for (const id of ["katawaredoki", "constellations", "horizon"]) {
            const { pose, sun, boxes } = views[`${vp} ${id}`];
            let gap = Infinity, hit = 0;
            for (const q of pts) {
              const p = project(pose, w, h, q);
              if (!p || p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > h) continue;
              if (sun) gap = Math.min(gap, Math.hypot(p[0] - sun[0], p[1] - sun[1]));
              if (boxes.some((b) => p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h)) hit++;
            }
            if (sun) res[`${v}${id[0]}Sun`] = Math.round(Math.min(gap, 9999));
            if (id !== "katawaredoki") res[`${v}${id[0]}Text`] = hit;
          }
        }
        console.log(JSON.stringify({ x: +x.toFixed(2), z: +z.toFixed(2), yaw, scale, ...res }));
      }

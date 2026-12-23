// Issue #169 (from #166's measure.ts, docs/review/m06-10): for each placed ume, the ground under it, how close the
// journey's camera comes to it (main's path, #165's dawn travel included), its screen box at each view, how close
// it comes on screen to the sun at Katawaredoki and at the dawn (sunAt and dawnSunAt from src/, projected) and how
// many of its points fall within SUN_PX of it, and how many in a star button or name at #constellations, or in the
// Horizon's text at #horizon (the boxes from capture.mjs's results of today's frames). Run from the repository
// root, with npm ci done:
//   RESULTS=<results.json> node --no-warnings --import ./scripts/companion/register.mjs \
//     docs/review/m06-13/measure.ts '{"<name>": [x, z, scale, yaw, "<ume glb>"], ...}'
// Without RESULTS, or with a glb that does not exist yet ("-"), only the ground and what needs no tree.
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
const SUN_PX = 45; // as #166's search.ts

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


const lo = (a: number[]) => a.reduce((m, v) => Math.min(m, v), Infinity);
const hi = (a: number[]) => a.reduce((m, v) => Math.max(m, v), -Infinity);
type Box = { kind: string; text: string; x: number; y: number; w: number; h: number };
const results = process.env.RESULTS ? JSON.parse(fs.readFileSync(process.env.RESULTS, "utf8")) : null;
const rects = (job: string, kinds: string[]): Box[] => (results?.[job]?.rects ?? []).filter((r: Box) => kinds.includes(r.kind));

const placements: Record<string, [number, number, number, number, string]> = JSON.parse(process.argv[2]);
const ground = await groundAt();
const report: Record<string, unknown> = {};
for (const [name, [x, z, scale, yaw, glb]] of Object.entries(placements)) {
  const g = ground(x, z);
  const r: Record<string, unknown> = { ground: +g.toFixed(4) };
  report[name] = r;
  if (!glb || glb === "-" || !fs.existsSync(glb)) continue;
  const y0 = g - 0.05;
  const c = Math.cos((yaw * Math.PI) / 180), s = Math.sin((yaw * Math.PI) / 180);
  const pts: V3[] = (await treePoints(glb)).map(([px, py, pz]) => [x + scale * (c * px + s * pz), y0 + scale * py, z + scale * (-s * px + c * pz)]);
  r.crownTop = +hi(pts.map((p) => p[1])).toFixed(2);
  for (const [vp, [w, h]] of Object.entries(VIEWPORTS)) {
    const wps = waypointsFor(w / h);
    const pose: CameraPose = { position: [0, 0, 0], target: [0, 0, 0], fov: 0, minHfov: 0 };
    // The camera from the companion to the end, 4,000 steps; per travel, the nearest tree point.
    const start = wps.find((q) => q.id === "companion")!.at;
    const near: Record<string, { metres: number; progress: number }> = {};
    for (let i = 0; i <= 4000; i++) {
      const p = start + ((1 - start) * i) / 4000;
      sampleJourney(p, pose, wps);
      const leg = p <= wps.find((q) => q.id === "katawaredoki")!.at ? "to katawaredoki" : p <= wps.find((q) => q.id === "constellations")!.at ? "to constellations" : "to horizon (dawn)";
      let best = Infinity;
      for (let k = 0; k < pts.length; k += 5) {
        const q = pts[k];
        best = Math.min(best, Math.hypot(q[0] - pose.position[0], q[1] - pose.position[1], q[2] - pose.position[2]));
      }
      if (!near[leg] || best < near[leg].metres) near[leg] = { metres: best, progress: p };
    }
    for (const [leg, n] of Object.entries(near)) {
      sampleJourney(n.progress, pose, wps);
      let best = Infinity;
      for (const q of pts) best = Math.min(best, Math.hypot(q[0] - pose.position[0], q[1] - pose.position[1], q[2] - pose.position[2]));
      r[`${vp} nearest, ${leg}`] = { metres: +best.toFixed(2), progress: +n.progress.toFixed(4), svh: +(n.progress * 1120).toFixed(1) };
    }
    for (const id of ["katawaredoki", "constellations", "horizon"]) {
      sampleJourney(wps.find((q) => q.id === id)!.at, pose, wps);
      const v = vp[0];
      const boxes = id === "constellations" ? rects(`today-c-${v}`, ["star", "name"]) : id === "horizon" ? rects(`today-h-${v}`, ["horizon"]) : [];
      const xs: number[] = [], ys: number[] = [];
      let sun = 0, sunGap = Infinity;
      const sunDir: Sun = { x: 0, y: 0, z: 0, elevation: 0, toSun: 0, light: 0, disc: 0, glow: 0 };
      const at = wps.find((q) => q.id === id)!.at;
      dawnSunAt(at, sunAt(at, sunDir, wps), wps);
      const sunPx = id === "constellations" ? null : project(pose, w, h, [pose.position[0] + sunDir.x * 1000, pose.position[1] + sunDir.y * 1000, pose.position[2] + sunDir.z * 1000]);
      const hits: Record<string, number> = {};
      for (const q of pts) {
        const p = project(pose, w, h, q);
        if (!p || p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > h) continue;
        xs.push(p[0]); ys.push(p[1]);
        if (sunPx) {
          const d = Math.hypot(p[0] - sunPx[0], p[1] - sunPx[1]);
          sunGap = Math.min(sunGap, d);
          if (d < SUN_PX) sun++;
        }
        for (const b of boxes) if (p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h) hits[`${b.kind}:${b.text}`] = (hits[`${b.kind}:${b.text}`] ?? 0) + 1;
      }
      r[`${vp} ${id}`] = {
        box: xs.length ? [Math.round(lo(xs)), Math.round(lo(ys)), Math.round(hi(xs)), Math.round(hi(ys))] : null,
        points: xs.length,
        ...(sunPx ? { sun: sunPx.map(Math.round), sunGapPx: Math.round(sunGap), nearSun: sun } : {}),
        ...(id === "katawaredoki" ? {} : { inBoxes: hits }),
      };
    }
  }
}
console.log(JSON.stringify(report, null, 1));

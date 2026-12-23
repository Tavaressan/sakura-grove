// Issue #166: how close the journey's camera comes to each ume, and where each ume falls on
// screen, from the geometry alone (no browser). Run from the repository root, with npm ci done
// and the ume GLBs in public/models/environment/ (build_ume.py + optimize_ume.mjs):
//   node --no-warnings --import ./scripts/companion/register.mjs \
//     docs/review/m06-10/measure.ts '<placements JSON>'
// placements: { "<name>": [[x, z, scale, yawDegrees], ...], ... }, as ?ume=x,z,scale,yaw;...
import { NodeIO, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { cameraFov, sampleJourney, type CameraPose } from "../../../src/components/experience/camera/interpolate";
import { waypointsFor, type Waypoint } from "../../../src/components/experience/camera/waypoints";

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

// The dawn B view of the #156 prototype, in place of #horizon (prototype.patch, DAWN_VIEWS.b).
const DAWN_B: Partial<Waypoint> = {
  position: [10.05, 3.6, -10.0],
  target: [11.25, 3.7, -7.5],
  fov: 32,
  minHfov: 30,
};
const DAWN_B_NARROW: Partial<Waypoint> = { position: [10.3, 3.45, -10.2], target: [10.62, 2.9, -7.5], fov: 50, minHfov: 24 };

const VIEWPORTS = { desktop: [1440, 900], phone: [390, 844] } as const;
const journeys = (aspect: number, dawn: boolean) =>
  waypointsFor(aspect).map((w) => (dawn && w.id === "horizon" ? { ...w, via: undefined, ...(aspect < 1.4 ? DAWN_B_NARROW : DAWN_B) } : w));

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

const placements: Record<string, [number, number, number, number][]> = JSON.parse(process.argv[2]);
const ground = await groundAt();
const tree = await treePoints("public/models/environment/ume-lite.glb");
const full = await treePoints("public/models/environment/ume.glb");
const report: Record<string, unknown> = {};
for (const [name, trees] of Object.entries(placements)) {
  const pts: V3[] = [];
  for (const [x, z, scale, yaw] of trees) {
    const y0 = ground(x, z) - 0.05;
    const c = Math.cos((yaw * Math.PI) / 180), s = Math.sin((yaw * Math.PI) / 180);
    // Both flower kinds: the clearance is the nearer of the two.
    for (const [px, py, pz] of [...tree, ...full])
      pts.push([x + scale * (c * px + s * pz), y0 + scale * py, z + scale * (-s * px + c * pz)]);
  }
  const r: Record<string, unknown> = {
    crownTop: +pts.reduce((m, p) => Math.max(m, p[1]), -Infinity).toFixed(2),
    ground: trees.map(([x, z]) => +ground(x, z).toFixed(2)),
  };
  for (const [vp, [w, h]] of Object.entries(VIEWPORTS)) {
    for (const dawn of [false, true]) {
      const wps = journeys(w / h, dawn);
      // The camera's path from the companion to the end, 2,000 steps: the nearest tree point.
      const start = wps.find((x) => x.id === "companion")!.at;
      let near = Infinity, at = 0;
      const pose: CameraPose = { position: [0, 0, 0], target: [0, 0, 0], fov: 0, minHfov: 0 };
      for (let i = 0; i <= 2000; i++) {
        const p = start + ((1 - start) * i) / 2000;
        sampleJourney(p, pose, wps);
        // Every 7th point is enough for the path (130k points per tree), then all near the minimum.
        for (let k = 0; k < pts.length; k += 7) {
          const q = pts[k];
          const dd = Math.hypot(q[0] - pose.position[0], q[1] - pose.position[1], q[2] - pose.position[2]);
          if (dd < near) { near = dd; at = p; }
        }
      }
      sampleJourney(at, pose, wps);
      for (const q of pts) near = Math.min(near, Math.hypot(q[0] - pose.position[0], q[1] - pose.position[1], q[2] - pose.position[2]));
      r[`${vp}${dawn ? "-dawnB" : ""} nearest camera`] = { metres: +near.toFixed(2), progress: +at.toFixed(4) };
      // Screen box of the trees at each view.
      for (const id of dawn ? ["horizon"] : ["katawaredoki", "constellations"]) {
        sampleJourney(wps.find((x) => x.id === id)!.at, pose, wps);
        const xs: number[] = [], ys: number[] = [];
        for (const q of pts) {
          const s2 = project(pose, w, h, q);
          if (s2) { xs.push(s2[0]); ys.push(s2[1]); }
        }
        r[`${vp} ${dawn ? "dawnB" : id} box`] = xs.length
          ? [Math.round(lo(xs)), Math.round(lo(ys)), Math.round(hi(xs)), Math.round(hi(ys))]
          : null;
      }
    }
  }
  report[name] = r;
}
console.log(JSON.stringify(report, null, 1));

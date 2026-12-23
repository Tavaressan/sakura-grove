// Issue #166: the grid search that chose the placements. For each candidate (x, z, yaw, scale),
// counts how many of the tree's points (a third of the cluster tree's vertices) project into a
// star button or a star's name at #constellations, the Horizon's text at dawn B, or 45 px around
// the sun at Katawaredoki, at 1440x900 and 390x844. The boxes come from capture.mjs's results
// (today's frames); the sun's pixel was read off today's Katawaredoki frames. Run like measure.ts:
//   RESULTS=<results.json> node --no-warnings --import ./scripts/companion/register.mjs \
//     docs/review/m06-10/search.ts '[[x0, x1, step], [z0, z1, step], [yaws], [scales]]'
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


const rects = JSON.parse((await import("node:fs")).readFileSync(process.env.RESULTS!, "utf8"));
const R = (job: string, kinds: string[]) => rects[job].rects.filter((r: { kind: string }) => kinds.includes(r.kind));
const SUN = { d: [617, 430], p: [228, 505] };
const ground = await groundAt();
const tree = (await treePoints("public/models/environment/ume-lite.glb")).filter((_, i) => i % 3 === 0);
const [cx, cz, yaws, scales] = JSON.parse(process.argv[2]);
const out: unknown[] = [];
for (let x = cx[0]; x <= cx[1] + 1e-9; x += cx[2])
  for (let z = cz[0]; z <= cz[1] + 1e-9; z += cz[2])
    for (const yaw of yaws)
      for (const scale of scales) {
        const y0 = ground(x, z) - 0.05;
        const c = Math.cos((yaw * Math.PI) / 180), s = Math.sin((yaw * Math.PI) / 180);
        const pts: V3[] = tree.map(([px, py, pz]) => [x + scale * (c * px + s * pz), y0 + scale * py, z + scale * (-s * px + c * pz)]);
        const res: Record<string, number> = {};
        for (const [vp, [w, h]] of Object.entries(VIEWPORTS)) {
          const v = vp[0] as "d" | "p";
          for (const [id, dawn, job, kinds] of [["katawaredoki", false, "", []], ["constellations", false, `today-c-${v}`, ["star", "name"]], ["horizon", true, `today-d-${v}`, ["horizon"]]] as const) {
            const wps = journeys(w / h, dawn);
            const pose: CameraPose = { position: [0, 0, 0], target: [0, 0, 0], fov: 0, minHfov: 0 };
            sampleJourney(wps.find((q) => q.id === id)!.at, pose, wps);
            const rs = job ? R(job, [...kinds]) : [];
            let hit = 0, seen = 0;
            for (const q of pts) {
              const p = project(pose, w, h, q);
              if (!p || p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > h) continue;
              seen++;
              if (id === "katawaredoki" ? Math.hypot(p[0] - SUN[v][0], p[1] - SUN[v][1]) < 45 : rs.some((r: { x: number; y: number; w: number; h: number }) => p[0] >= r.x && p[0] <= r.x + r.w && p[1] >= r.y && p[1] <= r.y + r.h)) hit++;
            }
            res[`${v}${id.slice(0, 1)}`] = hit;
            res[`${v}${id.slice(0, 1)}seen`] = seen;
          }
        }
        out.push({ x: +x.toFixed(2), z: +z.toFixed(2), yaw, scale, ...res });
      }
for (const o of out) console.log(JSON.stringify(o));

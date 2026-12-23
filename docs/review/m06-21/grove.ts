// Issue #192: every tree of the grove's GLB that could stand in the night sky, as points, by kind, with the
// right-hand tree (OPEN_TREES[0] of build_grove.py, and the leaves whose nearest trunk it is, as moveTree.ts) moved
// by (dx, dz). #175's search.ts only had the right-hand tree; a night camera that moves can bring the others in
// (the small sakura at (15.5, -2.2) above all). Also NEAR_TREES of camera/horizonTravel.test.ts, the right-hand one
// moved, for the camera's distance to their canopies.
import { NodeIO, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { ground, RIGHT_TREE } from "../m06-16/search";

type V3 = [number, number, number];
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const env = await io.read("public/models/environment/grove-environment.glb");

const mul = (m: number[], [x, y, z]: V3): V3 => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];
const quatRot = ([qx, qy, qz, qw]: number[], [x, y, z]: V3): V3 => {
  const cx = qy * z - qz * y, cy = qz * x - qx * z, cz = qx * y - qy * x;
  const dx = qy * cz - qz * cy, dy = qz * cx - qx * cz, dz = qx * cy - qy * cx;
  return [x + 2 * (qw * cx + dx), y + 2 * (qw * cy + dy), z + 2 * (qw * cz + dz)];
};
type Attribute = { getCount(): number; getElement(i: number, t: number[]): number[] };

/** As search.ts's nodeInstances: a node's vertices per instance, every `step`-th vertex. */
function instances(name: string, step: number): { at: V3; points: V3[] }[] {
  const node = env.getRoot().listNodes().find((n: Node) => n.getName() === name)!;
  const world = node.getWorldMatrix() as unknown as number[];
  const verts: V3[] = [];
  for (const prim of node.getMesh()!.listPrimitives()) {
    const pos = prim.getAttribute("POSITION")!;
    for (let i = 0; i < pos.getCount(); i += step) verts.push(pos.getElement(i, [0, 0, 0]) as V3);
  }
  const inst = node.getExtension("EXT_mesh_gpu_instancing") as unknown as { getAttribute(n: string): Attribute | null } | null;
  if (!inst) return [{ at: mul(world, [0, 0, 0]), points: verts.map((v) => mul(world, v)) }];
  const t = inst.getAttribute("TRANSLATION")!, r = inst.getAttribute("ROTATION"), s = inst.getAttribute("SCALE");
  const out = [];
  for (let i = 0; i < t.getCount(); i++) {
    const ti = t.getElement(i, []), ri = r?.getElement(i, []) ?? [0, 0, 0, 1], si = s?.getElement(i, []) ?? [1, 1, 1];
    out.push({
      at: mul(world, ti as V3),
      points: verts.map((v) => {
        const p = quatRot(ri, [v[0] * si[0], v[1] * si[1], v[2] * si[2]]);
        return mul(world, [p[0] + ti[0], p[1] + ti[1], p[2] + ti[2]]);
      }),
    });
  }
  return out;
}

/** The grove's trees by kind; the right-hand tree moved by (dx, dz) and set on the ground again. */
export function grovePoints([dx, dz]: [number, number], step = 3): Record<string, V3[]> {
  const [rx, rz] = RIGHT_TREE;
  const dy = ground(rx + dx, rz + dz) - ground(rx, rz);
  const move = (p: V3): V3 => [p[0] + dx, p[1] + dy, p[2] + dz];
  const wood = instances("Trees_Open_Wood", step);
  const trunks = [...wood.map((w) => [w.at[0], w.at[2]]), [-7.4, -7.0]];
  const mine = wood.findIndex((w) => Math.hypot(w.at[0] - rx, w.at[2] - rz) < 0.5);
  const near = (p: V3) =>
    trunks.reduce((k, t, i) => (Math.hypot(p[0] - t[0], p[2] - t[1]) < Math.hypot(p[0] - trunks[k][0], p[2] - trunks[k][1]) ? i : k), 0);
  const leaves = instances("Trees_Near_Leaves", step);
  const out: Record<string, V3[]> = { right: [], open: [], sakuras: [], hero: [], treeline: [] };
  wood.forEach((w, i) => out[i === mine ? "right" : "open"].push(...(i === mine ? w.points.map(move) : w.points)));
  for (const l of leaves) out[near(l.at) === mine ? "right" : "open"].push(...(near(l.at) === mine ? l.points.map(move) : l.points));
  out.open.push(...instances("Trees_Overhang_Wood", step).flatMap((i) => i.points));
  out.sakuras = ["Sakura_Grove_Wood", "Sakura_Grove_Blossoms"].flatMap((n) => instances(n, step).flatMap((i) => i.points));
  out.hero = ["Sakura_Hero_Wood", "Sakura_Hero_Blossoms", "Sakura_LowBranch_Wood"].flatMap((n) => instances(n, step * 4).flatMap((i) => i.points));
  out.treeline = ["TreeLine_Araucaria", "TreeLine_Round", "TreeLine_Spreading", "TreeLine_Tall"].flatMap((n) => instances(n, step * 3).flatMap((i) => i.points));
  return out;
}

/** horizonTravel.test.ts's NEAR_TREES (x, z, reach), the right-hand one moved by (dx, dz). */
export const nearTrees = ([dx, dz]: [number, number]): [number, number, number][] => [
  [7.6, -4.4, 1.7],
  [9.6, 5.2, 2.1],
  [15.5, -2.2, 2],
  [RIGHT_TREE[0] + dx, RIGHT_TREE[1] + dz, 4.5],
];

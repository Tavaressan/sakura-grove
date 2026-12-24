// Issue #198: para cada câmera do profile (closeup198.ts, ?prof/?nprof), nas três telas: onde caem na tela a cabeça,
// a ponta do indicador e a flor do galho baixo; se o texto do profile (a legenda) ou o cabeçalho cobrem algum;
// a distância da câmera a cada copa; e a menor distância a uma flor/folha no caminho grove -> profile -> wishes.
//   node --no-warnings --import ./scripts/companion/register.mjs <este arquivo> <cams.json> <results.json da captura>
// cams.json: { nome: { wide: [a,r,u,ta,tr,tu,fov,minHfov?], narrow?: [...] } }
import fs from "node:fs";
import { NodeIO, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { cameraFov, sampleJourney, type CameraPose } from "../../../src/components/experience/camera/interpolate";
import { NARROW_ASPECT, WAYPOINTS, type Waypoint } from "../../../src/components/experience/camera/waypoints";
import { CHARACTER_FACING_Y, CHARACTER_POSITION } from "../../../src/components/experience/scene/layout";

type V3 = [number, number, number];
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const mul = (m: number[], [x, y, z]: V3): V3 => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const quatRot = ([qx, qy, qz, qw]: number[], [x, y, z]: V3): V3 => {
  const cx = qy * z - qz * y, cy = qz * x - qx * z, cz = qx * y - qy * x;
  const dx = qy * cz - qz * cy, dy = qz * cx - qx * cz, dz = qx * cy - qy * cx;
  return [x + 2 * (qw * cx + dx), y + 2 * (qw * cy + dy), z + 2 * (qw * cz + dz)];
};
function nodeInstances(node: Node): { at: V3; points: V3[] }[] {
  const world = node.getWorldMatrix() as unknown as number[];
  const verts: V3[] = [];
  for (const prim of node.getMesh()!.listPrimitives()) {
    const pos = prim.getAttribute("POSITION")!;
    for (let i = 0; i < pos.getCount(); i++) verts.push(pos.getElement(i, [0, 0, 0]) as V3);
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const inst = node.getExtension("EXT_mesh_gpu_instancing") as any;
  if (!inst) return [{ at: mul(world, [0, 0, 0]), points: verts.map((v) => mul(world, v)) }];
  const t = inst.getAttribute("TRANSLATION"), r = inst.getAttribute("ROTATION"), s = inst.getAttribute("SCALE");
  const out = [];
  for (let i = 0; i < t.getCount(); i++) {
    const ti = t.getElement(i, []), ri = r?.getElement(i, []) ?? [0, 0, 0, 1], si = s?.getElement(i, []) ?? [1, 1, 1];
    out.push({ at: mul(world, ti), points: verts.map((v) => { const p = quatRot(ri, [v[0] * si[0], v[1] * si[1], v[2] * si[2]]); return mul(world, [p[0] + ti[0], p[1] + ti[1], p[2] + ti[2]]); }) });
  }
  return out;
}
const env = await io.read("public/models/environment/grove-environment.glb");
const byName = (n: string) => env.getRoot().listNodes().find((x: Node) => x.getName() === n)!;

// As copas: a sakura do herói (com o galho baixo), cada sakura do bosque e cada árvore de folhas perto.
const crowns: Record<string, V3[]> = {};
crowns["sakura do herói (flores)"] = ["Sakura_Hero_Blossoms", "Sakura_Hero_Blossoms_Stalked"].flatMap((n) => nodeInstances(byName(n)).flatMap((i) => i.points));
crowns["sakura do herói (madeira e galho baixo)"] = ["Sakura_Hero_Wood", "Sakura_LowBranch_Wood", "Sakura_Hero_Stalks"].flatMap((n) => nodeInstances(byName(n)).flatMap((i) => i.points));
const group = (woodName: string, leafName: string, label: string, extra: [number, number][] = []) => {
  const wood = nodeInstances(byName(woodName));
  const trunks = [...wood.map((w) => [w.at[0], w.at[2]] as [number, number]), ...extra];
  for (const l of nodeInstances(byName(leafName))) {
    let k = 0;
    trunks.forEach((t, i) => { if (Math.hypot(l.at[0] - t[0], l.at[2] - t[1]) < Math.hypot(l.at[0] - trunks[k][0], l.at[2] - trunks[k][1])) k = i; });
    const key = `${label} em (${trunks[k][0].toFixed(1)}, ${trunks[k][1].toFixed(1)})`;
    (crowns[key] ??= []).push(...l.points);
  }
};
group("Sakura_Grove_Wood", "Sakura_Grove_Blossoms", "sakura do bosque");
group("Trees_Open_Wood", "Trees_Near_Leaves", "árvore de folhas", [[-7.4, -7.0]]);
const allLeaves = Object.values(crowns).flat();

const beside = (a: number, r: number, u: number): V3 => {
  const s = Math.sin(CHARACTER_FACING_Y), c = Math.cos(CHARACTER_FACING_Y);
  return [CHARACTER_POSITION[0] + a * s - r * c, CHARACTER_POSITION[1] + u, CHARACTER_POSITION[2] + a * c + r * s];
};
// Pontos dele no LookAtSakura parado (medidos no Blender, docs/review/m06-24/REVIEW.md): copa do chapéu,
// cabeça (olho), ponta do indicador, e a flor (BLOSSOM_FACE de build_grove.py).
const POINTS: Record<string, V3> = {
  hat: beside(0.0, 0.0, 1.86), eye: beside(0.08, 0.0, 1.66), chin: beside(0.07, 0.0, 1.5),
  tip: [1.608, 1.592, -0.672], tipReach: [1.63, 1.632, -0.703], flower: [1.63, 1.64, -0.71],
  elbow: beside(0.15, -0.2, 1.15),
};
const VIEWPORTS = { desktop: [1440, 900], phone: [390, 844], small: [360, 640] } as const;
function project(pose: CameraPose, w: number, h: number, p: V3): [number, number] | null {
  const f = pose.target.map((t, k) => t - pose.position[k]) as V3;
  const n = Math.hypot(...f); const fw: V3 = [f[0] / n, f[1] / n, f[2] / n];
  let r: V3 = [-fw[2], 0, fw[0]]; const rn = Math.hypot(...r); r = [r[0] / rn, r[1] / rn, r[2] / rn];
  const u: V3 = [r[1] * fw[2] - r[2] * fw[1], r[2] * fw[0] - r[0] * fw[2], r[0] * fw[1] - r[1] * fw[0]];
  const d: V3 = [p[0] - pose.position[0], p[1] - pose.position[1], p[2] - pose.position[2]];
  const z = d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2];
  if (z <= 0.1) return null;
  const t = Math.tan((cameraFov(pose, w / h) * Math.PI) / 360);
  return [(((d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / (z * t * (w / h)) + 1) / 2) * w, ((1 - (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / (z * t)) / 2) * h];
}
const asPose = (n: number[]) => ({ position: beside(n[0], n[1], n[2]), target: beside(n[3], n[4], n[5]), fov: n[6], ...(n[7] !== undefined ? { minHfov: n[7] } : {}) });
function waypointsOf(cam: { wide: number[]; narrow?: number[] } | null, aspect: number): Waypoint[] {
  const wps = WAYPOINTS.map((w) => {
    if (!cam || w.id !== "profile") return { ...w };
    const wide = asPose(cam.wide);
    return { ...w, ...wide, narrow: cam.narrow ? asPose(cam.narrow) : { position: wide.position, target: wide.target } } as Waypoint;
  });
  return aspect < NARROW_ASPECT ? wps.map((w) => ({ ...w, ...w.narrow })) : wps;
}
const nearest = (p: V3, pts: V3[]) => { let b = Infinity; for (const q of pts) b = Math.min(b, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])); return b; };

const [camsFile, capFile] = process.argv.slice(2);
const cams: Record<string, { wide: number[]; narrow?: number[] } | null> = { today: null, ...JSON.parse(fs.readFileSync(camsFile, "utf8")) };
const cap = capFile ? JSON.parse(fs.readFileSync(capFile, "utf8")) : {};
const out: Record<string, unknown> = {};
const SHORT = { desktop: "d", phone: "p", small: "s" } as const;
for (const [name, cam] of Object.entries(cams)) {
  const res: Record<string, unknown> = {};
  for (const [vp, [w, h]] of Object.entries(VIEWPORTS) as [keyof typeof VIEWPORTS, readonly [number, number]][]) {
    const wps = waypointsOf(cam, w / h);
    const prof = wps.find((q) => q.id === "profile")!;
    const pose: CameraPose = { position: [0, 0, 0], target: [0, 0, 0], fov: 0, minHfov: 0 };
    sampleJourney(prof.at, pose, wps);
    const screen = Object.fromEntries(Object.entries(POINTS).map(([k, p]) => [k, project(pose, w, h, p)?.map(Math.round) ?? null]));
    const rects = (cap[`${name}-${SHORT[vp]}`]?.rects ?? cap[`today-${SHORT[vp]}`]?.rects ?? []) as { kind: string; x: number; y: number; w: number; h: number }[];
    const caption = rects.find((b) => b.kind === "caption");
    const header = Math.max(0, ...rects.filter((b) => b.kind === "header").map((b) => b.y + b.h));
    const inside = (s: number[], b: { x: number; y: number; w: number; h: number }) => s[0] >= b.x - 8 && s[0] <= b.x + b.w + 8 && s[1] >= b.y - 8 && s[1] <= b.y + b.h + 8;
    const covered = Object.fromEntries(Object.entries(screen).map(([k, s]) => {
      if (!s) return [k, "atrás"];
      const off = s[0] < 0 || s[0] > w || s[1] < 0 || s[1] > h;
      const underHeader = rects.some((b) => b.kind === "header" && inside(s, b));
      return [k, off ? "fora da tela" : caption && inside(s, caption) ? "sob a legenda" : underHeader ? "sob o cabeçalho" : "livre"];
    }));
    // Caminhos: grove -> profile e profile -> wishes, 300 passos cada: a menor distância a uma flor ou folha,
    // e ao corpo dele (o segmento vertical do chão à copa do chapéu, no lugar dele).
    const legs: Record<string, { leaves: number; at: number; him: number }> = {};
    const ids = ["grove", "profile", "wishes"];
    for (let l = 0; l < 2; l++) {
      const a0 = wps.find((q) => q.id === ids[l])!.at, a1 = wps.find((q) => q.id === ids[l + 1])!.at;
      let leaves = Infinity, at = 0, him = Infinity;
      for (let i = 0; i <= 300; i++) {
        const pr = a0 + ((a1 - a0) * i) / 300;
        const pp: CameraPose = { position: [0, 0, 0], target: [0, 0, 0], fov: 0, minHfov: 0 };
        sampleJourney(pr, pp, wps);
        const d = nearest(pp.position as V3, allLeaves); if (d < leaves) { leaves = d; at = pr; }
        const [x, y, z] = pp.position;
        const yc = Math.min(Math.max(y, CHARACTER_POSITION[1]), CHARACTER_POSITION[1] + 1.86);
        him = Math.min(him, Math.hypot(x - CHARACTER_POSITION[0], y - yc, z - CHARACTER_POSITION[2]));
      }
      legs[`${ids[l]}->${ids[l + 1]}`] = { leaves: +leaves.toFixed(2), at: +at.toFixed(4), him: +him.toFixed(2) };
    }
    const crownDist = Object.fromEntries(Object.entries(crowns).map(([k, pts]) => [k, +nearest(pose.position as V3, pts).toFixed(2)]));
    res[vp] = { position: pose.position.map((x) => +x.toFixed(3)), target: pose.target.map((x) => +x.toFixed(3)), fov: +cameraFov(pose, w / h).toFixed(1),
      toHim: +Math.hypot(pose.position[0] - POINTS.eye[0], pose.position[1] - POINTS.eye[1], pose.position[2] - POINTS.eye[2]).toFixed(2),
      screen, covered, caption: caption ? [caption.x, caption.y, caption.w, caption.h].map(Math.round) : null, header,
      crownDist, legs };
  }
  out[name] = res;
}
console.log(JSON.stringify(out, null, 1));

// Issue #175 (from #169's search.ts, docs/review/m06-13): the ume's placements and the right-hand tree's moves,
// each under a set of camera overrides (hill175.ts's CAMS shape: the Katawaredoki and #constellations poses and
// the night sky's floor and sides). For each camera set, at 1440x900, 390x844 and 360x640:
//   - the right-hand tree (OPEN_TREES[0] of build_grove.py: Trees_Open_Wood's instance at (15.2, -11.6) and the
//     leaves of Trees_Near_Leaves around it), moved by each (dx, dz);
//   - the ume (a GLB of build_ume_white.py, every 15th point) at each (x, z, scale, yaw);
// how many of its points fall in the open sky of #constellations (skyRect of scene/starPlaces.ts, redone here for
// the overridden camera), its nearest screen distance to the sun at Katawaredoki and at #horizon, the nearest the
// camera comes to it from the companion on (800 steps), its points in the Horizon's text, and for the ume `over`,
// the share of its points above his body (as #169). Run from the repository root:
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-16/search.ts <spec.json>
// spec: { cams: { name: HillCam }, tree: [[dx, dz], ...], ume?: { glb, x: [x0, x1, step], z: [...], yaw: [...],
//         scale: [...] }, header: the header's bottom, px (76 on the three screens, measured), horizon?: results.json with today-h-<d|p|s> rects }
import fs from "node:fs";
import { NodeIO, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import { cameraFov, sampleJourney, type CameraPose } from "../../../src/components/experience/camera/interpolate";
import { NARROW_ASPECT, WAYPOINTS, type Waypoint } from "../../../src/components/experience/camera/waypoints";
import { withCam, type HillCam } from "./hill175";
import { dawnSunAt, sunAt, type Sun } from "../../../src/components/experience/scene/sunset";
import { layoutSky, targetSizes } from "../../../src/components/experience/constellations/skyLayout";
import { nameRegion, showsToolNames, skyNames } from "../../../src/components/experience/constellations/skyNames";
import { TOOLS, visibleDomains } from "../../../src/content/tools";

/** The stars as page.tsx gives them to the scene. */
const DOMAINS = visibleDomains(TOOLS).map((domain) => ({
  domain,
  tools: TOOLS.filter((t) => t.domain === domain).map(({ slug, role, name }) => ({ slug, role, name })),
}));

type V3 = [number, number, number];
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });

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
type Instancing = { getAttribute(n: string): Attribute | null } | null;

/** The vertices of a node's mesh, per instance (one list without instancing). */
function nodeInstances(node: Node): { at: V3; points: V3[] }[] {
  const world = node.getWorldMatrix() as unknown as number[];
  const verts: V3[] = [];
  for (const prim of node.getMesh()!.listPrimitives()) {
    const pos = prim.getAttribute("POSITION")!;
    for (let i = 0; i < pos.getCount(); i++) verts.push(pos.getElement(i, [0, 0, 0]) as V3);
  }
  const inst = node.getExtension("EXT_mesh_gpu_instancing") as unknown as Instancing;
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

const env = await io.read("public/models/environment/grove-environment.glb");
const byName = (name: string) => env.getRoot().listNodes().find((n: Node) => n.getName() === name)!;

/** The ground's height under (x, z), as Ume.tsx and moveTree.ts find it. */
const groundTris: V3[][] = [];
{
  const node = byName("Terrain_Ground");
  const m = node.getWorldMatrix() as unknown as number[];
  for (const prim of node.getMesh()!.listPrimitives()) {
    const pos = prim.getAttribute("POSITION")!, idx = prim.getIndices()!;
    const v = (i: number) => mul(m, pos.getElement(idx.getScalar(i), [0, 0, 0]) as V3);
    for (let i = 0; i < idx.getCount(); i += 3) groundTris.push([v(i), v(i + 1), v(i + 2)]);
  }
}
export function ground(x: number, z: number) {
  let best = -Infinity;
  for (const [a, b, c] of groundTris) {
    const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
    const l1 = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
    const l2 = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
    const l3 = 1 - l1 - l2;
    if (l1 >= 0 && l2 >= 0 && l3 >= 0) best = Math.max(best, l1 * a[1] + l2 * b[1] + l3 * c[1]);
  }
  return best;
}

/** The right-hand tree: its wood instance and the leaves whose nearest trunk it is (as moveTree.ts). */
export const RIGHT_TREE: [number, number] = [15.2, -11.6];
let rightCache: V3[] | null = null;
export function rightTreePoints(): V3[] {
  if (rightCache) return rightCache;
  const wood = nodeInstances(byName("Trees_Open_Wood"));
  const trunks = [...wood.map((w) => [w.at[0], w.at[2]]), [-7.4, -7.0]];
  const mine = wood.findIndex((w) => Math.hypot(w.at[0] - RIGHT_TREE[0], w.at[2] - RIGHT_TREE[1]) < 0.5);
  const near = (p: V3) => trunks.reduce((k, t, i) => (Math.hypot(p[0] - t[0], p[2] - t[1]) < Math.hypot(p[0] - trunks[k][0], p[2] - trunks[k][1]) ? i : k), 0);
  const leaves = nodeInstances(byName("Trees_Near_Leaves")).filter((l) => near(l.at) === mine);
  return (rightCache = [...wood[mine].points, ...leaves.flatMap((l) => l.points)]);
}

export const VIEWPORTS = { desktop: [1440, 900], phone: [390, 844], small: [360, 640] } as const;

/** Screen pixel of a world point for a pose, or null behind the camera. */
export function project(pose: CameraPose, w: number, h: number, p: V3): [number, number] | null {
  const f = pose.target.map((t, k) => t - pose.position[k]) as V3;
  const n = Math.hypot(...f);
  const fw: V3 = [f[0] / n, f[1] / n, f[2] / n];
  let r: V3 = [-fw[2], 0, fw[0]];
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

/** The waypoints of a camera set at an aspect, as waypointsFor does for the page. */
export function waypointsOf(cam: HillCam | null, aspect: number): Waypoint[] {
  const wps = withCam<Waypoint>(WAYPOINTS.map((w) => ({ ...w })), cam);
  return aspect < NARROW_ASPECT ? wps.map((w) => ({ ...w, ...w.narrow })) : wps;
}

const pose0 = (): CameraPose => ({ position: [0, 0, 0], target: [0, 0, 0], fov: 0, minHfov: 0 });

/** skyRect of scene/starPlaces.ts, for a pose and the sky's floor and sides. */
export function skyRect(pose: CameraPose, w: number, h: number, header: number, cam: HillCam | null) {
  const floor = (w < h ? cam?.sky?.floorNarrow : undefined) ?? cam?.sky?.floor ?? 6;
  const side = w < h ? (cam?.sky?.sideNarrow ?? 22) : (cam?.sky?.side ?? 18);
  const yaw = Math.atan2(pose.target[0] - pose.position[0], pose.position[2] - pose.target[2]);
  const DEG = Math.PI / 180;
  const at = (s: number, up: number) => {
    const a = yaw + s * DEG;
    const p = project(pose, w, h, [pose.position[0] + Math.sin(a) * Math.cos(up * DEG) * 100, pose.position[1] + Math.sin(up * DEG) * 100, pose.position[2] - Math.cos(a) * Math.cos(up * DEG) * 100]);
    return p ? { x: p[0], y: p[1] } : { x: NaN, y: NaN };
  };
  const top = Math.max(header, 0) + 8;
  let bottom = h - 8;
  for (let s = -side; s <= side; s += side / 4) bottom = Math.min(bottom, at(s, floor).y);
  let left = 8, right = w - 8;
  for (let up = floor; up < 85; up += 1) {
    const l = at(-side, up), r = at(side, up);
    if (l.y >= top && l.y <= bottom) left = Math.max(left, l.x);
    if (r.y >= top && r.y <= bottom) right = Math.min(right, r.x);
  }
  return { left, top, right, bottom };
}

type Box = { kind: string; text: string; x: number; y: number; w: number; h: number };
export type View = { pose: CameraPose; sun: [number, number] | null; boxes: Box[]; sky?: ReturnType<typeof skyRect>; fits?: boolean };

/**
 * The star buttons (their targets) and the names in the sky, as Stars.tsx lays them out for the sky: touch on
 * the desktop as on the phones: headless Brave has no fine pointer, so the captures get touch targets too (40 px on
 * the desktop). Null when the stars do not fit.
 */
export function starBoxes(sky: ReturnType<typeof skyRect>, w: number, h: number): Box[] | null {
  const layout = layoutSky(DOMAINS, sky, targetSizes(false));
  if (!layout) return null;
  const at = new Map(layout.stars.map((st) => [st.slug, st]));
  const names = skyNames(DOMAINS, layout, nameRegion(sky, w, h), showsToolNames(w));
  return [
    ...layout.stars.map((st) => ({ kind: "star", text: st.slug, x: st.x - layout.size / 2, y: st.y - layout.size / 2, w: layout.size, h: layout.size })),
    ...names.map((n) => {
      const a = at.get(n.anchor)!;
      return { kind: "name", text: n.text, x: a.sx + n.dx - n.width / 2, y: a.sy + n.dy - n.height / 2, w: n.width, h: n.height };
    }),
  ];
}

/** The views and the camera path of a camera set at a screen. */
export function viewsOf(cam: HillCam | null, w: number, h: number, header: number, horizonBoxes: Box[]) {
  const wps = waypointsOf(cam, w / h);
  const start = wps.find((q) => q.id === "companion")!.at;
  const path: V3[] = [];
  for (let i = 0; i <= 800; i++) {
    const pose = pose0();
    sampleJourney(start + ((1 - start) * i) / 800, pose, wps);
    path.push(pose.position as V3);
  }
  const views: Record<string, View> = {};
  for (const id of ["katawaredoki", "constellations", "horizon"]) {
    const pose = pose0();
    const at = wps.find((q) => q.id === id)!.at;
    sampleJourney(at, pose, wps);
    const sunDir: Sun = { x: 0, y: 0, z: 0, elevation: 0, toSun: 0, light: 0, disc: 0, glow: 0 };
    dawnSunAt(at, sunAt(at, sunDir, wps), wps);
    const sun = id === "constellations" ? null : project(pose, w, h, [pose.position[0] + sunDir.x * 1000, pose.position[1] + sunDir.y * 1000, pose.position[2] + sunDir.z * 1000]);
    const sky = id === "constellations" ? skyRect(pose, w, h, header, cam) : undefined;
    const stars = sky ? starBoxes(sky, w, h) : null;
    views[id] = { pose, sun, boxes: id === "horizon" ? horizonBoxes : (stars ?? []), sky, fits: sky ? !!stars : undefined };
  }
  return { path, views };
}

/** The checks of one object (its points in place) for a camera set at a screen. */
export function check(pts: V3[], { path, views }: ReturnType<typeof viewsOf>, w: number, h: number, withPath = true) {
  const res: Record<string, number> = {};
  if (withPath) {
    let near = Infinity;
    for (const cam of path) for (const q of pts) near = Math.min(near, Math.hypot(q[0] - cam[0], q[1] - cam[1], q[2] - cam[2]));
    res.cam = +near.toFixed(2);
  }
  for (const id of ["katawaredoki", "constellations", "horizon"]) {
    const { pose, sun, boxes, sky } = views[id];
    let gap = Infinity, hit = 0, inSky = 0;
    const touched = new Set<string>();
    const bx0 = Math.min(...boxes.map((b) => b.x)), bx1 = Math.max(...boxes.map((b) => b.x + b.w));
    const by0 = Math.min(...boxes.map((b) => b.y)), by1 = Math.max(...boxes.map((b) => b.y + b.h));
    for (const q of pts) {
      const p = project(pose, w, h, q);
      if (!p || p[0] < 0 || p[1] < 0 || p[0] > w || p[1] > h) continue;
      if (sun) gap = Math.min(gap, Math.hypot(p[0] - sun[0], p[1] - sun[1]));
      if (sky && p[0] >= sky.left && p[0] <= sky.right && p[1] >= sky.top && p[1] <= sky.bottom) inSky++;
      if (p[0] < bx0 || p[0] > bx1 || p[1] < by0 || p[1] > by1) continue;
      for (const b of boxes)
        if (p[0] >= b.x && p[0] <= b.x + b.w && p[1] >= b.y && p[1] <= b.y + b.h) {
          hit++;
          touched.add(`${b.kind}:${b.text}`);
        }
    }
    if (sky) {
      res.cSky = inSky;
      res.cFits = views[id].fits ? 1 : 0;
      res.cStars = [...touched].filter((t) => t.startsWith("star:")).length;
      res.cNames = [...touched].filter((t) => t.startsWith("name:")).length;
    }
    if (sun) res[`${id[0]}Sun`] = Math.round(Math.min(gap, 9999));
    if (id !== "katawaredoki") res[`${id[0]}Hit`] = hit;
  }
  return res;
}

/** Every vertex of a GLB in its own space (wood and each flower instance). */
export async function glbPoints(file: string): Promise<V3[]> {
  const doc = await io.read(file);
  return doc.getRoot().listNodes().filter((n: Node) => n.getMesh()).flatMap((n: Node) => nodeInstances(n).flatMap((i) => i.points));
}

const BODY = { x: [10.25, 10.95], z: [-7.6, -5.8] };

if (process.argv[1]?.endsWith("/search.ts")) {
  const spec = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
  const horizon = spec.horizon ? JSON.parse(fs.readFileSync(spec.horizon, "utf8")) : {};
  const right = rightTreePoints().filter((_, i) => i % 3 === 0);
  const [rx, rz] = RIGHT_TREE;
  const ume = spec.ume ? (await glbPoints(spec.ume.glb)).filter((_, i) => i % 15 === 0) : [];
  for (const [name, cam] of Object.entries(spec.cams as Record<string, HillCam | null>)) {
    const screens = Object.entries(VIEWPORTS).map(([vp, [w, h]]) => {
      const boxes = (horizon[`today-h-${vp[0]}`]?.rects ?? []).filter((b: Box) => b.kind === "horizon");
      return { v: vp[0], w, h, views: viewsOf(cam, w, h, spec.header ?? 76, boxes) };
    });
    for (const [dx, dz] of spec.tree ?? []) {
      const dy = ground(rx + dx, rz + dz) - ground(rx, rz);
      const pts = right.map(([x, y, z]) => [x + dx, y + dy, z + dz] as V3);
      const res: Record<string, number> = {};
      for (const s of screens) for (const [k, v] of Object.entries(check(pts, s.views, s.w, s.h))) res[`${s.v}${k}`] = v;
      console.log(JSON.stringify({ cam: name, tree: [dx, dz], ...res }));
    }
    if (!spec.ume) continue;
    const { x: cx, z: cz, yaw: yaws, scale: scales } = spec.ume;
    for (let x = cx[0]; x <= cx[1] + 1e-9; x += cx[2])
      for (let z = cz[0]; z <= cz[1] + 1e-9; z += cz[2])
        for (const yaw of yaws)
          for (const scale of scales) {
            const y0 = ground(x, z) - 0.05;
            const c = Math.cos((yaw * Math.PI) / 180), s = Math.sin((yaw * Math.PI) / 180);
            const pts = ume.map(([px, py, pz]) => [x + scale * (c * px + s * pz), y0 + scale * py, z + scale * (-s * px + c * pz)] as V3);
            const res: Record<string, number> = {};
            res.over = +(pts.filter((q) => q[0] >= BODY.x[0] && q[0] <= BODY.x[1] && q[2] >= BODY.z[0] && q[2] <= BODY.z[1] && q[1] > y0 + 1).length / pts.length).toFixed(3);
            for (const sc of screens) for (const [k, v] of Object.entries(check(pts, sc.views, sc.w, sc.h, false))) res[`${sc.v}${k}`] = v;
            // The camera's path only where both suns stay clear (45 px, as #166): it is the slow part.
            if (Object.entries(res).every(([k, v]) => !k.endsWith("Sun") || v >= 45))
              for (const sc of screens) res[`${sc.v}cam`] = check(pts, sc.views, sc.w, sc.h).cam;
            console.log(JSON.stringify({ cam: name, x: +x.toFixed(2), z: +z.toFixed(2), yaw, scale, ...res }));
          }
  }
}

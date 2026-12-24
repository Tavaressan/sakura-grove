// Issue #196: headerwin.ts again, with the ume's faces, not only its vertices: a long limb can cross a box with no
// vertex in it (at #horizon on the phones one crosses the sound button). The wood's and the stalks' triangles are
// tested against each box (separating axes in 2D, the box grown by 4 px); the flowers, a couple of centimetres
// each, by all their vertices. Every 2,000th of the journey on the three screens, with today's cameras.
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-22/headerwin2.ts > headerwin2.json
import { NodeIO, type Node } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";
import {
  cameraFov,
  sampleJourney,
  type CameraPose,
} from "../../../src/components/experience/camera/interpolate";
import { waypointsFor } from "../../../src/components/experience/camera/waypoints";
import { UME_PLACE } from "../../../src/components/experience/scene/layout";

type V3 = [number, number, number];
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read("assets/source-models/environment/ume.glb");
const [ux, uy, uz] = UME_PLACE.position;
const c = Math.cos(UME_PLACE.yaw),
  s = Math.sin(UME_PLACE.yaw),
  k = UME_PLACE.scale;
const place = ([px, py, pz]: V3): V3 => [
  ux + k * (c * px + s * pz),
  uy + k * py,
  uz + k * (-s * px + c * pz),
];
const mul = (m: number[], [x, y, z]: V3): V3 => [
  m[0] * x + m[4] * y + m[8] * z + m[12],
  m[1] * x + m[5] * y + m[9] * z + m[13],
  m[2] * x + m[6] * y + m[10] * z + m[14],
];
const quat = ([qx, qy, qz, qw]: number[], [x, y, z]: V3): V3 => {
  const ix = qw * x + qy * z - qz * y,
    iy = qw * y + qz * x - qx * z,
    iz = qw * z + qx * y - qy * x,
    iw = -qx * x - qy * y - qz * z;
  return [
    ix * qw + iw * -qx + iy * -qz - iz * -qy,
    iy * qw + iw * -qy + iz * -qx - ix * -qz,
    iz * qw + iw * -qz + ix * -qy - iy * -qx,
  ];
};

const tris: V3[][] = [];
const points: V3[] = [];
for (const node of doc
  .getRoot()
  .listNodes()
  .filter((n: Node) => n.getMesh())) {
  const world = node.getWorldMatrix() as unknown as number[];
  const faces = !node.getName().startsWith("Ume_Blossoms");
  const inst = node.getExtension("EXT_mesh_gpu_instancing") as unknown as {
    getAttribute(n: string): {
      getCount(): number;
      getElement(i: number, t: number[]): number[];
    } | null;
  } | null;
  const xforms: ((v: V3) => V3)[] = [];
  if (!inst) xforms.push((v) => v);
  else {
    const t = inst.getAttribute("TRANSLATION")!,
      r = inst.getAttribute("ROTATION"),
      sc = inst.getAttribute("SCALE");
    for (let i = 0; i < t.getCount(); i++) {
      const ti = t.getElement(i, []),
        ri = r?.getElement(i, []) ?? [0, 0, 0, 1],
        si = sc?.getElement(i, []) ?? [1, 1, 1];
      xforms.push((v) => {
        const p = quat(ri, [v[0] * si[0], v[1] * si[1], v[2] * si[2]]);
        return [p[0] + ti[0], p[1] + ti[1], p[2] + ti[2]];
      });
    }
  }
  for (const prim of node.getMesh()!.listPrimitives()) {
    const pos = prim.getAttribute("POSITION")!,
      idx = prim.getIndices();
    const local = Array.from(
      { length: pos.getCount() },
      (_, i) => pos.getElement(i, [0, 0, 0]) as V3,
    );
    for (const xf of xforms) {
      const v = local.map((p) => place(mul(world, xf(p))));
      if (!faces) points.push(...v);
      else
        for (let i = 0; i < (idx ? idx.getCount() : v.length); i += 3) {
          const at = (j: number) => v[idx ? idx.getScalar(j) : j];
          tris.push([at(i), at(i + 1), at(i + 2)]);
        }
    }
  }
}

type Box = [number, number, number, number];
const BOXES: Record<string, Record<string, Box>> = {
  desktop: {
    name: [48, 20.4, 115.8, 35.2],
    sound: [1294.6, 16, 44, 44],
    menu: [1348.6, 16, 44, 44],
  },
  phone: {
    name: [16, 20.4, 115.8, 35.2],
    sound: [291.6, 16, 44, 44],
    menu: [335.6, 16, 44, 44],
  },
  small: {
    name: [16, 20.4, 115.8, 35.2],
    sound: [261.6, 16, 44, 44],
    menu: [305.6, 16, 44, 44],
  },
};
/** Whether a triangle on the screen meets a box (separating axes: the box's two, the triangle's three edges). */
function meets(a: number[], b: number[], cc: number[], [l, t, w, h]: Box) {
  const xs = [a[0], b[0], cc[0]],
    ys = [a[1], b[1], cc[1]];
  if (
    Math.max(...xs) < l ||
    Math.min(...xs) > l + w ||
    Math.max(...ys) < t ||
    Math.min(...ys) > t + h
  )
    return false;
  const corners = [
    [l, t],
    [l + w, t],
    [l, t + h],
    [l + w, t + h],
  ];
  for (const [p, q, r] of [
    [a, b, cc],
    [b, cc, a],
    [cc, a, b],
  ]) {
    const nx = q[1] - p[1],
      ny = p[0] - q[0];
    const side = Math.sign(nx * (r[0] - p[0]) + ny * (r[1] - p[1]));
    if (
      corners.every(
        ([x, y]) => Math.sign(nx * (x - p[0]) + ny * (y - p[1])) === -side,
      )
    )
      return false;
  }
  return true;
}

/** m06-16/search.ts's project, with the camera's axes worked out once per pose. */
function projector(pose: CameraPose, w: number, h: number) {
  const f = pose.target.map((t, i) => t - pose.position[i]);
  const n = Math.hypot(...f);
  const fw = [f[0] / n, f[1] / n, f[2] / n];
  const rn = Math.hypot(fw[2], fw[0]);
  const r = [-fw[2] / rn, 0, fw[0] / rn];
  const u = [
    r[1] * fw[2] - r[2] * fw[1],
    r[2] * fw[0] - r[0] * fw[2],
    r[0] * fw[1] - r[1] * fw[0],
  ];
  const t = Math.tan((cameraFov(pose, w / h) * Math.PI) / 360);
  const [px, py, pz] = pose.position;
  return (p: V3): [number, number] | null => {
    const d0 = p[0] - px,
      d1 = p[1] - py,
      d2 = p[2] - pz;
    const z = d0 * fw[0] + d1 * fw[1] + d2 * fw[2];
    if (z <= 0.1) return null;
    const x = (d0 * r[0] + d1 * r[1] + d2 * r[2]) / (z * t * (w / h));
    const y = (d0 * u[0] + d1 * u[1] + d2 * u[2]) / (z * t);
    return [((x + 1) / 2) * w, ((1 - y) / 2) * h];
  };
}

const SCREENS = {
  desktop: [1440, 900],
  phone: [390, 844],
  small: [360, 640],
} as const;
const pose: CameraPose = {
  position: [0, 0, 0],
  target: [0, 0, 0],
  fov: 0,
  minHfov: 0,
};
const N = 2000;
const out: Record<string, unknown> = {
  triangles: tris.length,
  flowerPoints: points.length,
};
for (const [vp, [w, h]] of Object.entries(SCREENS)) {
  const wps = waypointsFor(w / h);
  const grown = Object.fromEntries(
    Object.entries(BOXES[vp]).map(([n, [l, t, bw, bh]]) => [
      n,
      [l - 4, t - 4, bw + 8, bh + 8] as Box,
    ]),
  );
  const runs: Record<string, [number, number, number][]> = {};
  for (let i = 0; i <= N; i++) {
    const p = i / N;
    sampleJourney(p, pose, wps);
    const project = projector(pose, w, h);
    const hits: Record<string, number> = {};
    for (const tri of tris) {
      const q = tri.map(project);
      if (q.some((x) => !x)) continue;
      for (const [n, box] of Object.entries(grown))
        if (meets(q[0]!, q[1]!, q[2]!, box)) hits[n] = (hits[n] ?? 0) + 1;
    }
    for (const v of points) {
      const at = project(v);
      if (!at) continue;
      for (const [n, [l, t, bw, bh]] of Object.entries(grown))
        if (at[0] >= l && at[0] <= l + bw && at[1] >= t && at[1] <= t + bh)
          hits[n] = (hits[n] ?? 0) + 1;
    }
    for (const [n, count] of Object.entries(hits)) {
      const list = (runs[n] ??= []);
      const last = list[list.length - 1];
      if (last && Math.abs(last[1] - (p - 1 / N)) < 1e-9) {
        last[1] = p;
        last[2] = Math.max(last[2], count);
      } else list.push([p, p, count]);
    }
  }
  out[vp] = Object.fromEntries(
    Object.entries(runs).map(([b, l]) => [
      b,
      l.map(([a, z, n]) => ({
        from: +a.toFixed(4),
        to: +z.toFixed(4),
        most: n,
      })),
    ]),
  );
  console.error(vp, "done");
}
console.log(JSON.stringify(out, null, 1));

// The ground of the environment model: what is read from its mesh (height, color, slope),
// and what is painted (turf.ts) and planted (grass.ts) on it.
import {
  Color,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from "three";
import type { QualityProfile } from "../../runtime/quality";
import { LAKE_LEVEL } from "../layout";
import { fieldGrass, grassMaterial, lawn, modelTufts } from "./grass";
import { fallenPetals } from "./petals";
import { groundMaterial, soilShare } from "./turf";
import { inParts } from "../parts";

export type Ground = (x: number, z: number) => number;

/** The last value of a sorted list that is not over `v`, and how far `v` is to the next. */
function between(list: readonly number[], v: number): [number, number] {
  let lo = 0;
  let hi = list.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (list[mid] <= v) lo = mid;
    else hi = mid;
  }
  const t = (v - list[lo]) / (list[hi] - list[lo]);
  return [lo, Math.min(1, Math.max(0, t))];
}

/** Reads values of the ground from its mesh, whose vertices stand on a grid. */
function grid(geometry: BufferGeometry) {
  const p = geometry.getAttribute("position");
  const near = (v: number) => Math.round(v * 100) / 100;
  const xs = [...new Set(Array.from({ length: p.count }, (_, i) => near(p.getX(i))))].sort((a, b) => a - b);
  const zs = [...new Set(Array.from({ length: p.count }, (_, i) => near(p.getZ(i))))].sort((a, b) => a - b);
  const column = new Map(xs.map((x, i) => [x, i]));
  const row = new Map(zs.map((z, j) => [z, j]));
  const cell = Int32Array.from({ length: p.count }, (_, i) =>
    (column.get(near(p.getX(i))) ?? 0) + (row.get(near(p.getZ(i))) ?? 0) * xs.length,
  );
  // The mesh has no vertices deep under the lake: `missing` is their value.
  return (value: (vertex: number) => number, missing = 0): Ground => {
    const table = new Float32Array(xs.length * zs.length).fill(missing);
    cell.forEach((at, vertex) => (table[at] = value(vertex)));
    return (x, z) => {
      const [i, u] = between(xs, x);
      const [j, v] = between(zs, z);
      const a = j * xs.length + i;
      const b = a + xs.length;
      return (
        (table[a] * (1 - u) + table[a + 1] * u) * (1 - v) +
        (table[b] * (1 - u) + table[b + 1] * u) * v
      );
    };
  };
}

/** The height of the ground at a place. */
export function groundOf(geometry: BufferGeometry): Ground {
  const p = geometry.getAttribute("position");
  return grid(geometry)((i) => p.getY(i));
}

/** Everything the grass asks of the ground it stands on. */
export type Land = {
  height: Ground;
  /** How much of a place is bare earth (0..1). */
  soil: Ground;
  color: (x: number, z: number, out: Color) => Color;
  normal: (x: number, z: number, out: Vector3) => Vector3;
};

function landOf(geometry: BufferGeometry): Land {
  const read = grid(geometry);
  const p = geometry.getAttribute("position");
  const c = geometry.getAttribute("color");
  const height = read((i) => p.getY(i), LAKE_LEVEL - 1);
  const [r, g, b] = [read((i) => c.getX(i)), read((i) => c.getY(i)), read((i) => c.getZ(i))];
  return {
    height,
    soil: (x, z) => soilShare(r(x, z), g(x, z)),
    color: (x, z, out) => out.setRGB(r(x, z), g(x, z), b(x, z)),
    normal: (x, z, out) =>
      out
        .set(height(x - 0.3, z) - height(x + 0.3, z), 0.6, height(x, z - 0.3) - height(x, z + 0.3))
        .normalize(),
  };
}

/** The tufts of the model: how many blades of a new one, and how wide. */
const MODEL_TUFTS: Readonly<Record<string, readonly [blades: number, wide: number, seed: number]>> = {
  Grass_Short: [11, 0.02, 5],
  Grass_Tall: [13, 0.017, 9],
};

/** Em quantas partes cada malha de capim é cortada da vista, e quanto (m) o vento o leva. */
const PARTS = 8;
const SWAY = 0.2;

/** Paints and plants the ground of the loaded environment. Call `undo` to leave it as it was. */
export function growField(scene: Object3D, quality: QualityProfile) {
  const ground = scene.getObjectByName("Terrain_Ground");
  if (!(ground instanceof Mesh)) return { lawn: null, undo: () => {} };
  const { turf, grass, blade } = quality.ground;
  const loaded = ground.material as MeshStandardMaterial;
  const painted = groundMaterial(loaded, turf);
  ground.material = painted;

  const land = landOf(ground.geometry);
  const material = grassMaterial();
  const near = lawn(land, material, grass, 0.05 * blade);
  const field = fieldGrass(land, material, quality.backdrop.grass, 0.03 * blade);

  const planted: InstancedMesh[] = inParts(field, PARTS, SWAY);
  const hidden: Object3D[] = [];
  for (const [name, [blades, wide, seed]] of Object.entries(MODEL_TUFTS)) {
    const from = scene.getObjectByName(name);
    if (!(from instanceof InstancedMesh)) continue;
    planted.push(...inParts(modelTufts(from, material, blades, wide * blade, seed), PARTS, SWAY));
    from.visible = false;
    hidden.push(from);
  }
  const petals = scene.getObjectByName("Sakura_FallenPetals");
  if (petals) {
    planted.push(fallenPetals(land, quality.ground.petals));
    if (petals.visible) hidden.push(petals);
    petals.visible = false;
  }
  scene.add(near, ...planted);
  for (const mesh of [...near.children, ...planted]) mesh.receiveShadow = quality.shadows;

  return {
    lawn: near,
    undo: () => {
      ground.material = loaded;
      painted.dispose();
      hidden.forEach((node) => (node.visible = true));
      scene.remove(near, ...planted);
      for (const mesh of [...near.children, ...planted] as InstancedMesh[]) {
        mesh.geometry.dispose();
        (mesh.material as Material).dispose();
        mesh.dispose();
      }
    },
  };
}

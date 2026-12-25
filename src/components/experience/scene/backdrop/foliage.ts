// The crowns of the trees around the lake, the bushes and the small cherries: painted
// tufts (paint.ts) on cards that stand out from each mass of leaves, lit as if the mass
// were round. They take the places the environment model gives (build_grove.py), so only
// the look changes.
import {
  BufferAttribute,
  BufferGeometry,
  InstancedMesh,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
  type Object3D,
  type Texture,
} from "three";
import { AIR_UNIFORMS } from "./air";
import { paintTufts, SOFT_EDGES, TUFTS } from "./paint";
import { seeded } from "./relief";

type RGB = readonly [number, number, number];
/** A mass of leaves: its middle and its radius (m). */
type Lobe = readonly [x: number, y: number, z: number, r: number];

/** Off the sheet of tufts: tells the material that this is wood, which has no holes. */
const WOOD = -1;

/** Gathers cards and limbs into one geometry. */
class Plant {
  private position: number[] = [];
  private normal: number[] = [];
  private uv: number[] = [];
  private color: number[] = [];
  private index: number[] = [];
  constructor(private next: () => number) {}

  private quad(corners: readonly Vector3[], normals: readonly Vector3[], uvs: readonly number[], shades: readonly number[], tint: RGB) {
    const o = this.position.length / 3;
    corners.forEach((c, i) => {
      this.position.push(c.x, c.y, c.z);
      this.normal.push(normals[i].x, normals[i].y, normals[i].z);
      this.uv.push(uvs[i * 2], uvs[i * 2 + 1]);
      for (const t of tint) this.color.push(t * shades[i]);
    });
    this.index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }

  /** `count` tufts around a mass, within a crown whose middle is `heart`. */
  tufts(lobe: Lobe, heart: Vector3, count: number, cells: readonly number[], tint: RGB, { flat = 0.8, size = 1.25 } = {}) {
    const { next } = this;
    const c = new Vector3(lobe[0], lobe[1], lobe[2]);
    const r = lobe[3];
    const q = new Quaternion();
    const spin = new Quaternion();
    for (let i = 0; i < count; i++) {
      // Even over the mass, with fewer below, where they are not seen.
      const up = 1 - (1.62 * (i + 0.5)) / count;
      const a = i * 2.39996 + next() * 0.7;
      const out = new Vector3(Math.cos(a) * Math.sqrt(1 - up * up), up, Math.sin(a) * Math.sqrt(1 - up * up));
      const at = out.clone().multiplyScalar(r * (0.5 + 0.22 * next()));
      at.y *= flat;
      at.add(c);
      // Turned out from the mass, and a little any way.
      const facing = out.clone().add(new Vector3(next() - 0.5, next() - 0.5, next() - 0.5).multiplyScalar(1.1)).normalize();
      q.setFromUnitVectors(new Vector3(0, 0, 1), facing);
      spin.setFromAxisAngle(facing, next() * Math.PI * 2);
      q.premultiply(spin);
      const half = r * size * (0.42 + 0.2 * next());
      const cell = cells[Math.floor(next() * cells.length)];
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) =>
        new Vector3(x * half, y * half, 0).applyQuaternion(q).add(at),
      );
      const normals = corners.map((p) =>
        p.clone().sub(c).normalize().multiplyScalar(0.8)
          .add(p.clone().sub(heart).normalize())
          .add(new Vector3(0, 0.35, 0)).normalize(),
      );
      // Leaves deep in the crown and under it are in shade.
      const shades = corners.map((p) => {
        const high = (p.y - c.y) / r;
        return Math.min(1.12, 0.74 + 0.3 * high) * (0.94 + 0.12 * next());
      });
      const u0 = (cell + 0.01) / TUFTS.across;
      const u1 = (cell + 0.99) / TUFTS.across;
      this.quad(corners, normals, [u0, 0.01, u1, 0.01, u1, 0.99, u0, 0.99], shades, tint);
    }
  }

  /** A tapered limb through some points. */
  limb(points: readonly Vector3[], radii: readonly number[], tint: RGB, sides = 5) {
    const o = this.position.length / 3;
    const along = new Vector3();
    const side = new Vector3();
    const other = new Vector3();
    points.forEach((p, j) => {
      along.copy(points[Math.min(j + 1, points.length - 1)]).sub(points[Math.max(j - 1, 0)]).normalize();
      side.set(along.y, -along.x, 0.01).normalize();
      other.crossVectors(along, side).normalize();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
        this.position.push(p.x + n.x * radii[j], p.y + n.y * radii[j], p.z + n.z * radii[j]);
        this.normal.push(n.x, n.y, n.z);
        this.uv.push(WOOD, 0);
        this.color.push(...tint);
      }
    });
    for (let j = 0; j < points.length - 1; j++)
      for (let i = 0; i < sides; i++) {
        const a = o + j * sides + i;
        const b = o + j * sides + ((i + 1) % sides);
        this.index.push(a, b, a + sides, b, b + sides, a + sides);
      }
  }

  build() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(Float32Array.from(this.position), 3));
    g.setAttribute("normal", new BufferAttribute(Float32Array.from(this.normal), 3));
    g.setAttribute("uv", new BufferAttribute(Float32Array.from(this.uv), 2));
    g.setAttribute("color", new BufferAttribute(Float32Array.from(this.color), 3));
    g.setIndex(this.index);
    return g;
  }
}

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

const BARK: RGB = [0.11, 0.075, 0.055];
const PALE: RGB = [0.42, 0.34, 0.27];
const LEAF: RGB = [0.215, 0.30, 0.085];
const OLIVE: RGB = [0.29, 0.33, 0.11];
const PINE: RGB = [0.075, 0.145, 0.07];
const PINK: RGB = [1.0, 0.72, 0.79];

/** A trunk, a limb to each mass of leaves, and the leaves. */
function crowned(seed: number, lobes: readonly Lobe[], top: number, bark: RGB, girth: number, tint: RGB, cards: number, flat: number) {
  const plant = new Plant(seeded(seed));
  // Wider at the roots.
  plant.limb(
    [v(0, -0.5, 0), v(0.03, 0.5, 0.01), v(0.15, top * 0.5, 0.05), v(0, top, 0)],
    [girth * 1.45, girth, girth * 0.8, girth * 0.45],
    bark,
    7,
  );
  const heart = lobes.reduce((h, l) => h.add(v(l[0], l[1], l[2])), v(0, 0, 0)).divideScalar(lobes.length);
  heart.y -= 0.6;
  lobes.forEach((l, i) => {
    const to = v(l[0], l[1], l[2]);
    // Limbs rise from the trunk, also to the lowest masses.
    const from = v(0, Math.min(top * 0.94, l[1] - 1.1), 0);
    // Every other mass shows its limb: more would look like the ribs of a fan.
    if (i % 2 === 0)
      plant.limb([from, from.clone().add(to).multiplyScalar(0.5).add(v(0, -0.2, 0)), to], [girth * 0.45, girth * 0.3, 0.05], bark, 4);
    plant.tufts(l, heart, cards, TUFTS.leaves, tint, { flat });
  });
  return plant.build();
}

// The masses are those of build_grove.py, a little fuller.
const round = () =>
  crowned(5, [
    [0.1, 4.7, 0, 1.75], [1.3, 3.6, 0.5, 1.7], [-1.4, 3.4, 0.3, 1.65], [0.2, 3.3, 1.4, 1.6], [-0.2, 3.7, -1.3, 1.6],
    [1.7, 2.0, -0.6, 1.55], [-1.5, 1.7, 0.4, 1.6], [0.2, 1.7, 1.5, 1.5],
  ], 2.6, BARK, 0.4, LEAF, 17, 0.95);

const spreading = () =>
  crowned(8, [
    [0.2, 3.1, 0.1, 1.4], [1.3, 2.4, 0.6, 1.3], [2.3, 3.4, -0.2, 1.35], [3.4, 2.7, 0.5, 1.5], [4.4, 3.2, 0, 1.3],
    [5.4, 2.6, 0.7, 1.4], [0.9, 0.8, 1.1, 1.6], [3.9, 1.0, 1.0, 1.4],
  ].map(([a, r, h, s]) => [Math.cos(a) * r, 5.6 + h, Math.sin(a) * r, s * 1.12] as const), 4.2, [0.17, 0.11, 0.075], 0.38, OLIVE, 17, 0.6);

const tall = () =>
  crowned(13, [
    [0.9, 5.2, 0.3, 1.05], [-1.0, 6.3, -0.2, 1.2], [0.7, 7.3, -0.6, 1.3], [-0.5, 8.3, 0.5, 1.25], [0.9, 8.9, 0.3, 1.1],
    [0, 10, -0.1, 1.2], [-1.1, 8.9, -0.7, 0.9],
  ], 8.2, PALE, 0.3, OLIVE, 15, 0.78);

/** The candelabra of the araucaria: upswept limbs with a tuft of needles at their ends. */
function araucaria() {
  const next = seeded(21);
  const plant = new Plant(next);
  plant.limb([v(0, -0.5, 0), v(0.1, 5, 0), v(0, 10, 0.1), v(0.1, 14, 0)], [0.46, 0.36, 0.26, 0.12], BARK, 7);
  const heart = v(0, 8.5, 0);
  const tiers = [[6.4, 3.4, 4], [7.8, 4.2, 5], [9.2, 4.1, 6], [10.6, 3.5, 6], [11.9, 2.6, 5], [13, 1.5, 4]];
  tiers.forEach(([y, reach, count], j) => {
    for (let k = 0; k < count; k++) {
      const a = (k * Math.PI * 2) / count + j * 0.7 + (next() - 0.5) * 0.5;
      const r = reach * (0.8 + 0.35 * next());
      const lift = 1.5 + 0.25 * r * next();
      const at = (t: number, h: number) => v(Math.cos(a) * r * t, y + h, Math.sin(a) * r * t);
      plant.limb([at(0, 0), at(0.45, 0.12), at(0.82, lift * 0.5), at(1, lift)], [0.12, 0.095, 0.07, 0.05], BARK, 4);
      const end = at(1, lift + 0.1);
      const s = 0.95 + 0.3 * next();
      plant.tufts([end.x, end.y, end.z, s], heart, 9, TUFTS.leaves, PINE, { flat: 0.75, size: 1.35 });
      if (r > 2.6) {
        const mid = at(0.8, lift * 0.5 + 0.2);
        plant.tufts([mid.x, mid.y, mid.z, s * 0.62], heart, 5, TUFTS.leaves, PINE, { flat: 0.75, size: 1.35 });
      }
    }
  });
  plant.tufts([0.1, 14.6, 0, 1.5], heart, 14, TUFTS.leaves, PINE, { flat: 0.8 });
  return plant.build();
}

/** One mass on its own, of radius 1: a bush, the leaves at the end of a twig, a bunch of flowers. */
function bunch(seed: number, count: number, cells: readonly number[], tint: RGB, size: number, flat: number) {
  const plant = new Plant(seeded(seed));
  plant.tufts([0, 0, 0, 1], v(0, -0.4, 0), count, cells, tint, { flat, size });
  return plant.build();
}

const DRESS: Readonly<Record<string, () => BufferGeometry>> = {
  TreeLine_Round: round,
  TreeLine_Spreading: spreading,
  TreeLine_Tall: tall,
  TreeLine_Araucaria: araucaria,
  Undergrowth_Bushes: () => bunch(34, 20, TUFTS.leaves, OLIVE, 1.35, 0.85),
  Trees_Near_Leaves: () => bunch(55, 11, [TUFTS.near], LEAF, 1.75, 0.75),
  Sakura_Hero_Clouds: () => bunch(144, 6, [TUFTS.blossoms], PINK, 2.1, 0.95),
  Sakura_Grove_Blossoms: () => bunch(89, 6, [TUFTS.blossoms], PINK, 2.5, 0.95),
};

/**
 * The tufts, lit by the scene as any leaf,
 * warm where the painting is light and cool where it is dark. Cards that face away are
 * not drawn: those in front cover them. `shade` tints the dark of the painting and `glow` is
 * the light that petals let through.
 */
function tuftMaterial(map: Texture, shade = "0.30, 0.40, 0.42", glow = 0.3) {
  const material = new MeshLambertMaterial({
    map,
    vertexColors: true,
    alphaTest: 0.42,
    ...SOFT_EDGES,
  });
  // three tells programs apart by the source of the hook, which is the same for both.
  material.customProgramCacheKey = () => `tufts:${shade}:${glow}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.litColor = AIR_UNIFORMS.litColor;
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform vec3 litColor;\nvoid main() {")
      // Thin leaves and petals let some of the light behind them through.
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(dot(litColor, vec3(0.3, 0.5, 0.2))), litColor, 0.3) * (0.10 + ${glow.toFixed(2)} * smoothstep(0.25, 0.6, diffuseColor.b));`,
      )
      .replace(
        "#include <map_fragment>",
        /* glsl */ `
        vec4 painted = texture2D(map, vMapUv);
        bool wood = vMapUv.x < 0.0;
        if (wood) painted = vec4(vec3(0.45), 1.0);
        diffuseColor.rgb *= mix(vec3(${shade}), vec3(1.42, 1.34, 1.12), painted.r);
        diffuseColor.a *= painted.a;
        // A card seen from its side would show as a streak.
        vec3 across = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
        float facing = smoothstep(0.12, 0.34, abs(dot(across, normalize(vViewPosition))));
        if (!wood) diffuseColor.a *= facing;`,
      );
  };
  return material;
}

/** Gives the plants of the loaded environment their crowns. Call what it returns to undo it. */
export function dressPlants(scene: Object3D, cell: number) {
  const map = paintTufts(cell);
  const material = tuftMaterial(map);
  // Cherry crowns are seen from under: their shade stays pink, where the grass would turn it tan.
  const petals = tuftMaterial(map, "0.62, 0.50, 0.62", 0.42);
  const undo: (() => void)[] = [];
  scene.traverse((node) => {
    const make = DRESS[node.name];
    if (!make || !(node instanceof InstancedMesh)) return;
    const { geometry: oldGeometry, material: oldMaterial } = node;
    const geometry = make();
    // A que galho cada tufo pertence, para o vento (treeWind.ts).
    const limb = oldGeometry.getAttribute("_LIMB");
    if (limb) geometry.setAttribute("_LIMB", limb);
    node.geometry = geometry;
    node.material = node.name.startsWith("Sakura_") ? petals : material;
    undo.push(() => {
      node.geometry = oldGeometry;
      node.material = oldMaterial;
      geometry.dispose();
    });
  });
  return () => {
    undo.forEach((back) => back());
    material.dispose();
    petals.dispose();
    map.dispose();
  };
}

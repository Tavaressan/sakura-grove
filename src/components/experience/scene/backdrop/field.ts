// The field behind the rise, which the Horizon looks over: the environment model has only
// a few large triangles there. Meadow colors painted by place, and grass standing on it.
import {
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from "three";
import { AIR_GLSL, AIR_UNIFORMS } from "./air";
import { fbm, noise, seeded } from "./relief";

export type Ground = (x: number, z: number) => number;

/** The last value of a sorted list that is not over `v`, and how far `v` is to the next. */
function between(list: readonly number[], v: number): [number, number] {
  let i = 0;
  while (i < list.length - 2 && list[i + 1] <= v) i++;
  const t = (v - list[i]) / (list[i + 1] - list[i]);
  return [i, Math.min(1, Math.max(0, t))];
}

/** Reads the height of the ground from its mesh, whose vertices stand on a grid. */
export function groundOf(geometry: BufferGeometry): Ground {
  const p = geometry.getAttribute("position");
  const near = (v: number) => Math.round(v * 100) / 100;
  const heights = new Map<string, number>();
  const across = new Set<number>();
  const along = new Set<number>();
  for (let i = 0; i < p.count; i++) {
    const x = near(p.getX(i));
    const z = near(p.getZ(i));
    across.add(x);
    along.add(z);
    heights.set(`${x},${z}`, p.getY(i));
  }
  const xs = [...across].sort((a, b) => a - b);
  const zs = [...along].sort((a, b) => a - b);
  const at = (i: number, j: number) => heights.get(`${xs[i]},${zs[j]}`) ?? 0;
  return (x, z) => {
    const [i, u] = between(xs, x);
    const [j, v] = between(zs, z);
    return (
      (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    );
  };
}

/** The ground, with the meadow painted where the mesh is coarse. */
function meadow(ground: MeshStandardMaterial) {
  const material = ground.clone();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, AIR_UNIFORMS);
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vGround;\nvoid main() {")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n  vGround = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying vec3 vGround;\n${AIR_GLSL}\nvoid main() {`)
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        vec2 g = vGround.xz;
        float field = smoothstep(3.0, 9.0, g.y + 2.0 * (grain(g * 0.5) - 0.5));
        // The far bank of the lake gives way to the hills, in a ragged line.
        float bank = length(g - vec2(0.0, -10.0)) + 7.0 * (grain(g * 0.35) - 0.5);
        if (g.y < 0.0) {
          if (bank > 78.0) discard;
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.075, 0.13, 0.04), vec3(0.20, 0.25, 0.08), grain(g * 0.3)), smoothstep(42.0, 66.0, bank) * 0.85);
        }
        if (field > 0.0) {
          float broad = grain(g * 0.09 + 3.0) * 0.6 + grain(g * 0.23 + 11.0) * 0.4;
          float clumps = grain(g * vec2(1.1, 1.5));
          float blades = grain(g * vec2(5.0, 3.0));
          float detail = exp(-length(cameraPosition - vGround) * 0.045);
          vec3 c = mix(vec3(0.105, 0.165, 0.036), vec3(0.200, 0.260, 0.058), smoothstep(0.25, 0.75, broad));
          c = mix(c, vec3(0.34, 0.33, 0.10), smoothstep(0.55, 0.8, grain(g * 0.16 + 40.0)) * 0.6);
          c *= 1.0 + (clumps - 0.5) * 0.7 * (0.35 + 0.65 * detail) + (blades - 0.5) * 0.7 * detail;
          diffuseColor.rgb = mix(diffuseColor.rgb, c, field);
        }`,
      )
      // The coarse mesh has no true slopes of its own: small swells instead.
      .replace(
        "#include <normal_fragment_begin>",
        /* glsl */ `#include <normal_fragment_begin>
        if (field > 0.0) {
          vec2 e = vec2(0.6, 0.0);
          vec2 q = g * 0.35;
          vec3 swell = normalize(vec3(
            grain(q - e.xy) - grain(q + e.xy), 7.0, grain(q - e.yx) - grain(q + e.yx)));
          normal = normalize(mix(normal, (viewMatrix * vec4(swell, 0.0)).xyz, field));
        }`,
      );
  };
  return material;
}

/** Where the Horizon looks from (x, z), and to which side (degrees from +Z). */
const LOOK = { x: 10.5, z: -9, from: -34, to: 46, reach: 62 };

/** Tufts of grass over the field, denser near the rise and larger far from it. */
function grass(tuft: InstancedMesh, ground: Ground, count: number) {
  const next = seeded(417);
  const mesh = new InstancedMesh(tuft.geometry, tuft.material, count);
  mesh.name = "Field_Grass";
  const m = new Matrix4();
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const tint = new Color();
  let n = 0;
  for (let tries = 0; n < count && tries < count * 20; tries++) {
    const b = ((LOOK.from + (LOOK.to - LOOK.from) * next()) * Math.PI) / 180;
    const r = 9 + (LOOK.reach - 9) * next() ** 1.35;
    const x = LOOK.x + Math.sin(b) * r;
    const z = LOOK.z + Math.cos(b) * r;
    if (z < 2.5 || (x < 6 && z < 12) || z > 58) continue;
    if (noise(x * 0.32 + 9, z * 0.32 + 77) < 0.36 + 0.1 * next()) continue;
    const far = r / LOOK.reach;
    const k = (0.2 + 0.24 * next()) * (1 + 1.1 * far);
    q.setFromAxisAngle(up, next() * Math.PI * 2);
    m.compose(new Vector3(x, ground(x, z) - 0.04, z), q, new Vector3(k * 1.35, k, k * 1.35));
    mesh.setMatrixAt(n, m);
    const dry = fbm(x * 0.14 + 30, z * 0.14, 2);
    const v = 0.78 + 0.34 * next();
    mesh.setColorAt(n, tint.setRGB(v * (0.85 + 0.5 * dry), v, v * 0.8));
    n++;
  }
  mesh.count = n;
  mesh.computeBoundingSphere();
  return mesh;
}

/** Paints and plants the field of the loaded environment. Call what it returns to undo it. */
export function growField(scene: Object3D, count: number) {
  const ground = scene.getObjectByName("Terrain_Ground");
  const tuft = scene.getObjectByName("Grass_Tall");
  if (!(ground instanceof Mesh) || !(tuft instanceof InstancedMesh)) return () => {};
  const loaded = ground.material as MeshStandardMaterial;
  const painted = meadow(loaded);
  ground.material = painted;
  const blades = grass(tuft, groundOf(ground.geometry), count);
  scene.add(blades);
  return () => {
    ground.material = loaded;
    painted.dispose();
    scene.remove(blades);
    blades.dispose();
  };
}

// The material of the flowers that are modeled, petal by petal: the sakura's and the ume's,
// and the petals that fell from the sakura.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from "three";
import { LAKE_LEVEL } from "../layout";
import { AIR_UNIFORMS } from "./air";
import type { Land } from "./field";
import { seeded } from "./relief";

/**
 * Petals: matte, seen from both sides, and thin enough to let through some of the light
 * behind them, so the shaded side of the crown keeps its color instead of turning brown. `glow` is how much.
 */
export function petals(glow = 0.34) {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  // three tells programs apart by the source of the hook, which is the same for every glow.
  material.customProgramCacheKey = () => `petals:${glow}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.litColor = AIR_UNIFORMS.litColor;
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform vec3 litColor;\nvoid main() {")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(dot(litColor, vec3(0.3, 0.5, 0.2))), litColor, 0.3) * ${glow.toFixed(2)};`,
      );
  };
  return material;
}

/**
 * Uma pétala de cerejeira, de meio comprimento 1 e virada para +Y: estreita na base, larga
 * perto da ponta, que tem o entalhe, e um pouco côncava. Rosada na base e na borda.
 */
export function petalGeometry() {
  // x ao longo da pétala, z de lado, y a concavidade.
  const outline = [
    [-1, 0, 0.1], [-0.45, 0.4, 0.16], [0.25, 0.68, 0.3], [0.86, 0.42, 0.26],
    [0.68, 0, 0.12], [0.86, -0.42, 0.26], [0.25, -0.68, 0.3], [-0.45, -0.4, 0.16],
  ];
  const position = [0.1, 0, 0];
  const normal = [0, 1, 0];
  const color = [1, 0.93, 0.95];
  const index: number[] = [];
  outline.forEach(([x, z, y], i) => {
    position.push(x, y, z);
    const n = new Vector3(-x * 0.25, 1, -z * 0.35).normalize();
    normal.push(n.x, n.y, n.z);
    color.push(0.98, x < -0.9 ? 0.55 : 0.8, x < -0.9 ? 0.66 : 0.87);
    index.push(0, i + 1, ((i + 1) % outline.length) + 1);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(position), 3));
  geometry.setAttribute("normal", new BufferAttribute(Float32Array.from(normal), 3));
  geometry.setAttribute("color", new BufferAttribute(Float32Array.from(color), 3));
  geometry.setIndex(index);
  return geometry;
}

/** As árvores que as deixam cair (x, z), até onde (m) e a parte de cada uma. */
const UNDER = [
  [3.4, -2.2, 4.6, 0.8], [-4.6, -7.4, 1.9, 0.07], [7.6, -4.4, 1.9, 0.07], [9.6, 5.2, 1.9, 0.06],
] as const;

/** As pétalas no chão sob as cerejeiras, com cerca de 3 cm: o dobro das de verdade, como as que caem. */
export function fallenPetals(land: Land, count: number) {
  const next = seeded(2604);
  const mesh = new InstancedMesh(petalGeometry(), petals(0.2), count);
  mesh.name = "Fallen_Petals";
  const matrix = new Matrix4();
  const at = new Vector3();
  const turn = new Quaternion();
  const size = new Vector3();
  const tint = new Color();
  let n = 0;
  for (const [cx, cz, reach, share] of UNDER)
    for (let i = 0; i < count * share && n < count; i++) {
      const a = next() * Math.PI * 2;
      const r = reach * next() ** 0.62;
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r;
      const y = land.height(x, z);
      if (y < LAKE_LEVEL + 0.05) continue;
      // Na relva ficam sobre as lâminas; na terra, deitadas no chão.
      const grass = 1 - land.soil(x, z);
      turn.setFromEuler(new Euler((next() - 0.5) * (0.3 + 1.1 * grass), next() * Math.PI * 2, (next() - 0.5) * (0.3 + 1.1 * grass)));
      const k = 0.013 + 0.007 * next();
      matrix.compose(at.set(x, y + 0.004 + 0.045 * grass * next(), z), turn, size.set(k, k, k));
      mesh.setMatrixAt(n, matrix);
      const v = 0.86 + 0.16 * next();
      mesh.setColorAt(n, tint.setRGB(v, v * (0.9 + 0.1 * next()), v * 0.98));
      n++;
    }
  mesh.count = n;
  mesh.computeBoundingSphere();
  return mesh;
}

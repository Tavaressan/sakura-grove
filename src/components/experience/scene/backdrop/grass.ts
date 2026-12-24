// A grama: lâminas finas e curvas, em tufos instanciados. A relva baixa cobre o chão em
// quadras, cada uma com menos tufos quanto mais longe da câmera; os tufos altos ficam nos
// lugares que o modelo dá (build_grove.py) e o campo atrás da colina tem os seus.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Sphere,
  Vector3,
  type Camera,
} from "three";
import { LAKE_LEVEL, RISE_POSITION } from "../layout";
import { GUST_GLSL, WIND } from "../wind";
import { AIR_UNIFORMS } from "./air";
import type { Land } from "./field";
import { fbm, noise, seeded } from "./relief";

/** Um tufo de altura 1: lâminas de três triângulos, que se abrem e se curvam para fora. */
export function tuftGeometry(blades: number, wide: number, seed: number) {
  const next = seeded(seed);
  const position: number[] = [];
  const normal: number[] = [];
  const color: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + (next() - 0.5) * 1.6;
    const [ux, uz] = [Math.cos(a), Math.sin(a)];
    // A face da lâmina não olha para o centro do tufo: cada uma gira um pouco no eixo.
    const turn = a + Math.PI / 2 + (next() - 0.5) * 1.8;
    const [wx, wz] = [Math.cos(turn), Math.sin(turn)];
    const root = 0.03 + 0.34 * Math.sqrt(next());
    const high = 0.5 + 0.5 * next();
    const lean = (0.12 + 0.5 * next()) * high;
    const w = wide * (0.7 + 0.6 * next());
    const tone = 0.88 + 0.24 * next();
    const o = position.length / 3;
    // Altura, quanto se curvou, largura e claridade em cada nível da lâmina.
    for (const [h, bend, half, light] of [[0, 0, 1, 0.5], [0.5, 0.26, 0.82, 0.88], [1, 1, 0, 1.3]]) {
      const x = ux * (root + lean * bend);
      const z = uz * (root + lean * bend);
      const y = high * h * (1 - 0.12 * bend);
      for (const side of half ? [-1, 1] : [0]) {
        position.push(x + wx * w * half * side, y, z + wz * w * half * side);
        // Quase a normal do chão, para a grama receber a luz dele.
        const n = new Vector3(ux * 0.3 + wx * side * 0.25, 1, uz * 0.3 + wz * side * 0.25).normalize();
        normal.push(n.x, n.y, n.z);
        // A ponta puxa para o amarelo.
        const warm = 0.9 + 0.22 * h;
        color.push(tone * light * warm, tone * light, tone * light * (1.06 - 0.3 * h));
      }
    }
    index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(position), 3));
  geometry.setAttribute("normal", new BufferAttribute(Float32Array.from(normal), 3));
  geometry.setAttribute("color", new BufferAttribute(Float32Array.from(color), 3));
  geometry.setIndex(index);
  return geometry;
}

/** Até onde a relva está inteira, onde chega ao mínimo (m), e esse mínimo. */
const THIN = { from: 5, to: 26, least: 0.1 };
/** A parte dos tufos desenhada a uma distância; a mesma conta está no shader. */
export function shareAt(distance: number) {
  const t = Math.min(1, Math.max(0, (distance - THIN.from) / (THIN.to - THIN.from)));
  return 1 + (THIN.least - 1) * (1 - (1 - t) * (1 - t));
}

/**
 * O material de toda a grama. `rank` é a ordem do tufo na quadra (0..1): os de ordem maior
 * encolhem até sumir com a distância, sem pular, e os que ficam alargam para compensar. Quem
 * não tem o atributo (tufos do modelo) recebe 0 e nunca some.
 */
export function grassMaterial() {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  material.customProgramCacheKey = () => "grass";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, WIND, {
      sunDir: AIR_UNIFORMS.sunDir,
      sunGlow: AIR_UNIFORMS.sunGlow,
      litColor: AIR_UNIFORMS.litColor,
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        "void main() {",
        /* glsl */ `${GUST_GLSL}
        attribute float rank;
        uniform vec3 sunDir;
        uniform float sunGlow;
        varying float vThrough;
        void main() {`,
      )
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
        vec3 rootAt = (modelMatrix * instanceMatrix[3]).xyz;
        float rootAway = distance(rootAt, cameraPosition);
        float thin = 1.0 - clamp((rootAway - ${THIN.from.toFixed(1)}) / ${(THIN.to - THIN.from).toFixed(1)}, 0.0, 1.0);
        float shown = mix(1.0, ${THIN.least.toFixed(2)}, 1.0 - thin * thin);
        transformed *= rank > 0.0 ? clamp((shown - rank) * 9.0, 0.0, 1.0) : 1.0;
        transformed.xz *= min(1.0 / sqrt(shown), 1.9);`,
      )
      .replace(
        "#include <project_vertex>",
        /* glsl */ `#include <project_vertex>
        {
          float tall = length(instanceMatrix[1].xyz);
          float rise = transformed.y * transformed.y;
          float wave = sin(windTime * 2.1 + rootAt.x * 1.3 + rootAt.z * 0.7);
          float tremble = sin(windTime * 6.3 + rootAt.x * 17.0 + rootAt.z * 11.0);
          vec2 push = windStrength * rise * tall * 0.34 * gustAt(rootAt.xz)
            * (windDir * (0.6 + 0.4 * wave) + vec2(-windDir.y, windDir.x) * 0.25 * tremble);
          mvPosition.xyz += mat3(viewMatrix) * vec3(push.x, -0.3 * length(push), push.y);
          gl_Position = projectionMatrix * mvPosition;
        }
        // Contra o sol baixo a luz atravessa a ponta da lâmina.
        vThrough = pow(max(dot(normalize(rootAt - cameraPosition), sunDir), 0.0), 6.0) * sunGlow * transformed.y;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        "uniform vec3 litColor;\nvarying float vThrough;\nvoid main() {",
      )
      // As duas faces recebem a luz do chão, sem inverter a normal da de trás.
      .replace(
        "#include <normal_fragment_begin>",
        "vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * litColor * vThrough * 0.9;",
      );
  };
  return material;
}

/**
 * Onde ele se deita (LyingDown leva os ombros para trás de RISE_POSITION) e onde deixa o
 * chapéu (HAT_DOWN em animation.py): relva amassada. Menos de 1 é embaixo deles.
 */
const lying = (x: number, z: number) =>
  Math.min(
    Math.hypot((x - RISE_POSITION[0]) / 0.62, (z - (RISE_POSITION[2] + 0.95)) / 1.3),
    Math.hypot(x - (RISE_POSITION[0] - 0.56), z - (RISE_POSITION[2] + 0.66)) / 0.3,
  );

/** A relva perto da jornada (x, z), e o lado de cada quadra (m). */
const NEAR = { x0: -13, x1: 20, z0: -13, z1: 7, side: 5.5 };

/** Troncos que a relva contorna (x, z, raio): o modelo do bosque e o das cerejeiras. */
const TRUNKS = [
  [3.45, -2.6, 0.46], [-7.4, -7, 0.5], [9.2, -7.6, 0.24],
  [-4.6, -7.4, 0.16], [-9.8, -5.2, 0.16], [7.6, -4.4, 0.16], [9.6, 5.2, 0.18], [15.5, -2.2, 0.18],
  [-8.4, 3.6, 0.16],
] as const;

const tint = new Color();
const at = new Vector3();
const size = new Vector3();
const turned = new Quaternion();
const leaning = new Quaternion();
const matrix = new Matrix4();
const UP = new Vector3(0, 1, 0);

/** A relva baixa: `density` tufos por metro quadrado, em quadras que entram e saem da vista. */
export function lawn(land: Land, material: MeshLambertMaterial, density: number, wide: number) {
  const next = seeded(90210);
  const tuft = tuftGeometry(8, wide, 77);
  const group = new Group();
  group.name = "Lawn";
  const { x0, x1, z0, z1, side } = NEAR;
  for (let cx = x0; cx < x1; cx += side)
    for (let cz = z0; cz < z1; cz += side) {
      const places: { rank: number; matrix: Matrix4; color: Color }[] = [];
      const wanted = Math.round(side * side * density);
      for (let i = 0; i < wanted; i++) {
        const x = cx + next() * side;
        const z = cz + next() * side;
        const [rank, roll, tall, spin, tip] = [next(), next(), next(), next(), next()];
        const y = land.height(x, z);
        const flat = lying(x, z);
        const soil = land.soil(x, z);
        if (y < LAKE_LEVEL + 0.1 || flat < 1 || soil + 0.55 * (roll - 0.5) + 0.42 * (noise(x * 2.7, z * 2.7) - 0.5) > 0.46) continue;
        // Ao pé de um tronco a relva não é pisada: cresce junto dele e esconde onde ele entra
        // no chão.
        const trunk = Math.min(...TRUNKS.map(([tx, tz, r]) => Math.hypot(x - tx, z - tz) - r));
        if (trunk < 0) continue;
        const beside = Math.max(0, 1 - trunk / 0.28);
        // Moitas mais altas e clareiras quase raspadas, em manchas que não seguem as quadras.
        const lush = fbm(x * 0.55 + 21, z * 0.55 + 8, 2);
        if (roll > 0.35 + 1.5 * lush + beside) continue;
        const low = Math.min(1, 0.45 + 0.55 * Math.max(0, flat - 1)) * (1 - 0.55 * soil);
        const k = (0.035 + 0.05 * tall + 0.16 * Math.max(0, lush - 0.42) + 0.13 * beside) * low;
        turned.setFromAxisAngle(UP, spin * Math.PI * 2);
        leaning.setFromUnitVectors(UP, land.normal(x, z, at));
        const spread = 0.085 + 0.055 * tip;
        matrix.compose(at.set(x, y - 0.008, z), leaning.multiply(turned), size.set(spread, k, spread));
        land.color(x, z, tint);
        const value = 0.35 * tint.r + 0.55 * tint.g + 0.1 * tint.b;
        tint.lerp(new Color(0.62 * value * 1.15, 1.02 * value * 1.15, 0.2 * value * 1.15), soil);
        const dry = fbm(x * 0.8 + 60, z * 0.8 + 14, 2);
        const v = 0.92 + 0.36 * tip;
        tint.setRGB(tint.r * v * (0.82 + 0.45 * dry), tint.g * v, tint.b * v * 0.95);
        // Os do pé dos troncos são os últimos que a distância tira.
        places.push({ rank: rank * (1 - 0.85 * Math.min(1, 2 * beside)), matrix: matrix.clone(), color: tint.clone() });
      }
      if (!places.length) continue;
      // Por ordem: cortar o fim da lista é tirar os tufos que já encolheram.
      places.sort((a, b) => a.rank - b.rank);
      const geometry = new BufferGeometry().copy(tuft);
      geometry.setAttribute("rank", new InstancedBufferAttribute(Float32Array.from(places, (p) => Math.max(1e-4, p.rank)), 1));
      const mesh = new InstancedMesh(geometry, material, places.length);
      places.forEach((p, i) => {
        mesh.setMatrixAt(i, p.matrix);
        mesh.setColorAt(i, p.color);
      });
      mesh.computeBoundingSphere();
      mesh.name = "Lawn_Plot";
      mesh.userData.planted = places.length;
      group.add(mesh);
    }
  tuft.dispose();
  return group;
}

const eye = new Vector3();
const ball = new Sphere();
/** Deixa em cada quadra só os tufos que a distância ainda mostra. */
export function thinLawn(lawnGroup: Group, camera: Camera) {
  eye.setFromMatrixPosition(camera.matrixWorld);
  for (const plot of lawnGroup.children as InstancedMesh[]) {
    if (!plot.boundingSphere) continue;
    ball.copy(plot.boundingSphere);
    const nearest = Math.max(0, eye.distanceTo(ball.center) - ball.radius);
    plot.count = Math.ceil(plot.userData.planted * Math.min(1, shareAt(nearest)));
  }
}

/** Os tufos do modelo, nos lugares deles, menos os que ficariam embaixo dele ou do chapéu. */
export function modelTufts(from: InstancedMesh, material: MeshLambertMaterial, blades: number, wide: number, seed: number) {
  const mesh = new InstancedMesh(tuftGeometry(blades, wide, seed), material, from.count);
  mesh.name = from.name;
  let n = 0;
  for (let i = 0; i < from.count; i++) {
    from.getMatrixAt(i, matrix);
    at.setFromMatrixPosition(matrix);
    if (lying(at.x, at.z) < 1.25) continue;
    mesh.setMatrixAt(n, matrix);
    from.getColorAt(i, tint);
    // As cores deles são partes de um tufo colorido; este é o verde dele.
    mesh.setColorAt(n, tint.setRGB(tint.r * 0.2, tint.g * 0.27, tint.b * 0.07));
    n++;
  }
  mesh.count = n;
  mesh.computeBoundingSphere();
  return mesh;
}

/** Where the Horizon looks from (x, z), and to which side (degrees from +Z). */
const LOOK = { x: 10.5, z: -9, from: -34, to: 46, reach: 62 };

/** Tufts of grass over the field, denser near the rise and larger far from it. */
export function fieldGrass(land: Land, material: MeshLambertMaterial, count: number, wide: number) {
  const next = seeded(417);
  const mesh = new InstancedMesh(tuftGeometry(9, wide, 31), material, count);
  mesh.name = "Field_Grass";
  let n = 0;
  for (let tries = 0; n < count && tries < count * 20; tries++) {
    const b = ((LOOK.from + (LOOK.to - LOOK.from) * next()) * Math.PI) / 180;
    const r = 9 + (LOOK.reach - 9) * next() ** 1.25;
    const x = LOOK.x + Math.sin(b) * r;
    const z = LOOK.z + Math.cos(b) * r;
    if (z < 2.5 || (x < 6 && z < 12) || z > 58) continue;
    // Manchas de capim alto entre a relva baixa, em vez de falhas.
    const lush = noise(x * 0.32 + 9, z * 0.32 + 77);
    if (lush < 0.08 + 0.3 * next()) continue;
    const far = r / LOOK.reach;
    const k = (0.1 + 0.3 * lush * (0.5 + next())) * (1 + 0.9 * far);
    turned.setFromAxisAngle(UP, next() * Math.PI * 2);
    const spread = (0.24 + 0.16 * next()) * (1 + 1.4 * far);
    matrix.compose(at.set(x, land.height(x, z) - 0.03, z), turned, size.set(spread, k, spread));
    mesh.setMatrixAt(n, matrix);
    const dry = fbm(x * 0.14 + 30, z * 0.14, 2);
    const v = (0.78 + 0.34 * next()) * 0.21;
    mesh.setColorAt(n, tint.setRGB(v * (0.5 + 1.0 * dry), v * 1.18, v * 0.26));
    n++;
  }
  mesh.count = n;
  mesh.computeBoundingSphere();
  return mesh;
}

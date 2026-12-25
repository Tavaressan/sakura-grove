// O vento na sakura e no ume (wind.ts): cada galho dobra a partir da raiz, no próprio
// ritmo, e leva junto os que saem dele, as flores e a sombra. Assim nenhuma flor sai do
// galho, nem de perto. Como em Habel, Kusternig e Wimmer, "Physically Guided Animation of
// Trees" (2009): cada galho oscila em torno da raiz e o deslocamento desce pela hierarquia.
//
// Os modelos trazem os galhos (`wind_limbs` em build_sakura.py) e, em `_LIMB`, a qual deles
// cada vértice da madeira e cada buquê pertence, e a que altura dele.
import {
  DataTexture,
  FloatType,
  MathUtils,
  MeshDepthMaterial,
  RGBAFormat,
  type Material,
  type Mesh,
} from "three";
import { WIND, gustAt } from "./wind";

/** Onde a página põe a árvore. */
export type TreePlace = {
  position: readonly [number, number, number];
  scale: number;
  yaw: number;
};

/** Quanto gira a ponta de um galho 85 vezes mais comprido que grosso numa rajada cheia, sem contar os pais. */
const BEND = MathUtils.degToRad(9);
/** O máximo que um galho e os pais dele somam. */
const MOST = MathUtils.degToRad(16);
/** Números por galho no modelo. */
const FIELDS = 9;

/**
 * Os galhos de uma árvore, os pais antes dos filhos. Cada um ocupa 16 números de `texels`:
 * o ponto `p` a uma fração `s` do galho anda T + s·U + s²·V + (Ω + s·B) × p, com
 * T e U.x, Ω e U.y, B e U.z, V e a força do tremor das flores.
 */
export function treeLimbs(model: readonly number[], { position, scale, yaw }: TreePlace) {
  const count = model.length / FIELDS;
  const texels = new Float32Array(count * 16);
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  // O vento no espaço da árvore.
  const { x: windX, y: windZ } = WIND.windDir.value;
  const dirX = windX * cos - windZ * sin;
  const dirZ = windX * sin + windZ * cos;

  const spent: number[] = [];
  const limbs = Array.from({ length: count }, (_, i) => {
    const [x, y, z, toX, toY, toZ, thick, parent, share] = model.slice(i * FIELDS, (i + 1) * FIELDS);
    const rootX = x / 1000;
    const rootZ = z / 1000;
    const length = Math.hypot(toX, toY, toZ) / 1000;
    // Os brotos da sakura são o dobro mais esbeltos que os do ume: dobram mais e mais devagar.
    const slender = length / (thick / 100_000) / 85;
    const before = parent < 0 ? 0 : spent[parent];
    // O tronco não se move com uma brisa.
    const bend = parent < 0 ? 0 : Math.min(BEND * MathUtils.clamp(slender, 0.2, 1.6) ** 1.3, MOST - before);
    spent.push(before + bend);
    // Cerca de 0,5 Hz num galho de 2,6 m e 1,2 Hz num broto de 25 cm.
    const beat =
      ((Math.PI * 1.2) / Math.sqrt(Math.max(length * scale, 0.15))) *
      MathUtils.clamp(slender ** -0.5, 0.8, 1.35);
    return {
      x: rootX, y: y / 1000, z: rootZ,
      // Do pé à ponta, de comprimento 1, e até o meio (m).
      wayX: toX / 1000 / length, wayY: toY / 1000 / length, wayZ: toZ / 1000 / length,
      midX: toX / 2000, midY: toY / 2000, midZ: toZ / 2000,
      parent, share: share / 1000, bend, beat,
      phase: (Math.sin(i * 127.1 + 3.7) * 43758.5453) % (Math.PI * 2),
      worldX: position[0] + scale * (rootX * cos + rootZ * sin),
      worldZ: position[2] + scale * (rootZ * cos - rootX * sin),
    };
  });

  /** A pose num instante do vento, com a força dele (0 a 1). */
  const pose = (time: number, strength: number) => {
    for (let i = 0; i < count; i++) {
      const l = limbs[i];
      const o = i * 16;
      if (l.parent < 0) continue;
      const p = l.parent * 16;
      const s = l.share;
      // A rajada chega e o galho responde um pouco depois, numa batida que cresce e míngua.
      const gust = gustAt(time - 0.8 / l.beat, l.worldX, l.worldZ);
      const t = time * l.beat;
      const swing = Math.sin(t + l.phase) * (0.65 + 0.35 * Math.sin(t * 0.31 + l.phase * 2.1));
      const along = 0.45 + 0.42 * swing;
      const side = 0.3 * Math.sin(t * 1.13 + l.phase * 1.9);
      const lift = 0.22 * Math.sin(t * 0.87 + l.phase * 2.7);
      const x = dirX * along - dirZ * side;
      const z = dirZ * along + dirX * side;
      // Galho × força: um galho apontado para o vento quase não dobra.
      const k = l.bend * strength * gust;
      const bx = k * (l.wayY * z - l.wayZ * lift);
      const by = k * (l.wayZ * x - l.wayX * z);
      const bz = k * (l.wayX * lift - l.wayY * x);
      // O pai, no ponto de onde este sai.
      texels[o] = texels[p] + s * (texels[p + 3] + s * texels[p + 12]);
      texels[o + 1] = texels[p + 1] + s * (texels[p + 7] + s * texels[p + 13]);
      texels[o + 2] = texels[p + 2] + s * (texels[p + 11] + s * texels[p + 14]);
      texels[o + 4] = texels[p + 4] + s * texels[p + 8];
      texels[o + 5] = texels[p + 5] + s * texels[p + 9];
      texels[o + 6] = texels[p + 6] + s * texels[p + 10];
      texels[o + 8] = bx;
      texels[o + 9] = by;
      texels[o + 10] = bz;
      texels[o + 3] = bz * l.y - by * l.z;
      texels[o + 7] = bx * l.z - bz * l.x;
      texels[o + 11] = by * l.x - bx * l.y;
      texels[o + 12] = bz * l.midY - by * l.midZ;
      texels[o + 13] = bx * l.midZ - bz * l.midX;
      texels[o + 14] = by * l.midX - bx * l.midY;
      texels[o + 15] = strength * gust;
    }
  };
  return { count, texels, pose };
}

const PARS = /* glsl */ `
uniform highp sampler2D treeLimbs;
uniform float treeHeld;
uniform float treeFlutter;
uniform float windTime;
// O carregador do three põe em minúsculas o nome dos atributos da malha, mas não os das instâncias.
#ifdef USE_INSTANCING
  attribute vec2 _LIMB;
  #define LIMB _LIMB
#else
  attribute vec2 _limb;
  #define LIMB _limb
#endif
void main() {`;

// No lugar da projeção do three, com as mesmas contas.
const PROJECT = /* glsl */ `
int limbAt = int(LIMB.x + 0.5);
float limbShare = LIMB.y / 1000.0;
vec4 limbT = texelFetch(treeLimbs, ivec2(0, limbAt), 0);
vec4 limbR = texelFetch(treeLimbs, ivec2(1, limbAt), 0);
vec4 limbB = texelFetch(treeLimbs, ivec2(2, limbAt), 0);
vec4 limbV = texelFetch(treeLimbs, ivec2(3, limbAt), 0);
vec4 windy = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  // Cada buquê treme em volta do esporão, em ondas: nenhum treme sem parar.
  float beat = dot(instanceMatrix[3].xyz, vec3(37.1, 91.7, 53.3));
  vec3 turn = vec3(sin(windTime * 7.3 + beat), 0.5 * sin(windTime * 5.1 + beat * 1.7), cos(windTime * 6.1 + beat * 2.3));
  windy.xyz += cross(turn * treeFlutter * limbV.w * (0.5 + 0.5 * sin(windTime * 0.8 + beat * 0.37)), transformed);
  windy = instanceMatrix * windy;
#endif
// O galho da flor em que ele encosta o dedo fica parado na ponta.
float limbFree = LIMB.x == treeHeld ? 1.0 - smoothstep(0.0, 0.92, limbShare) : 1.0;
windy.xyz += limbFree * (limbT.xyz + limbShare * (vec3(limbT.w, limbR.w, limbB.w) + limbShare * limbV.xyz)
  + cross(limbR.xyz + limbShare * limbB.xyz, windy.xyz));
vec4 mvPosition = modelViewMatrix * windy;
gl_Position = projectionMatrix * mvPosition;
`;

// A sombra que a árvore recebe acompanha a pose.
const WORLD = /* glsl */ `
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 worldPosition = modelMatrix * windy;
#endif
`;

/** Uma malha que o vento move, e quanto as flores dela tremem (rad). */
export type Windy = { mesh: Mesh; flutter?: number };

/**
 * Põe uma árvore no vento. `wood` traz os galhos do modelo. Chame `blow` antes de cada
 * quadro e `dispose` ao sair.
 */
export function treeWind(wood: Mesh, place: TreePlace, windy: readonly Windy[]) {
  const { limbs: model, held = -1 } = wood.userData as { limbs: number[]; held?: number };
  const limbs = treeLimbs(model, place);
  const texture = new DataTexture(limbs.texels, 4, limbs.count, RGBAFormat, FloatType);

  const inWind = <M extends Material>(today: M, flutter: number) => {
    const material = today.clone() as M;
    // A casca, as pétalas e os tufos têm shader próprio: ele vai antes.
    material.customProgramCacheKey = () => `tree:${today.customProgramCacheKey()}`;
    material.onBeforeCompile = (shader, gl) => {
      today.onBeforeCompile(shader, gl);
      Object.assign(shader.uniforms, {
        windTime: WIND.windTime,
        treeLimbs: { value: texture },
        treeHeld: { value: held },
        treeFlutter: { value: flutter },
      });
      shader.vertexShader = shader.vertexShader
        .replace("void main() {", PARS)
        .replace("#include <project_vertex>", PROJECT)
        .replace("#include <worldpos_vertex>", WORLD);
    };
    return material;
  };

  // Malhas com o mesmo material dividem a cópia dele.
  const copies = new Map<Material, { moved: Material; depth: MeshDepthMaterial }>();
  const parts = windy.map(({ mesh, flutter = 0 }) => {
    const today = mesh.material as Material;
    let copy = copies.get(today);
    if (!copy) {
      copy = { moved: inWind(today, flutter), depth: inWind(new MeshDepthMaterial(), flutter) };
      copies.set(today, copy);
    }
    return { mesh, today, ...copy };
  });

  // Fora da tela e do mapa de sombra, a pose não é calculada.
  let seen = true;
  wood.onBeforeRender = wood.onBeforeShadow = () => {
    seen = true;
  };

  let strength = 0;
  const wear = (blowing: boolean) => {
    for (const { mesh, today, moved, depth } of parts) {
      mesh.material = blowing ? moved : today;
      mesh.customDepthMaterial = blowing ? depth : undefined;
    }
  };

  return {
    /**
     * A força chega e vai embora aos poucos: na pausa a árvore volta ao repouso sem salto.
     * Em repouso desenham os materiais de hoje, e o quadro é o de hoje.
     */
    blow(delta: number) {
      const wanted = WIND.windStrength.value;
      strength = MathUtils.damp(strength, wanted, 4, delta);
      if (wanted === 0 && strength < 0.004) strength = 0;
      wear(strength > 0);
      if (strength === 0 || !seen) return;
      seen = false;
      limbs.pose(WIND.windTime.value, strength);
      texture.needsUpdate = true;
    },
    dispose() {
      wear(false);
      wood.onBeforeRender = wood.onBeforeShadow = () => {};
      for (const { moved, depth } of copies.values()) {
        moved.dispose();
        depth.dispose();
      }
      texture.dispose();
    },
  };
}

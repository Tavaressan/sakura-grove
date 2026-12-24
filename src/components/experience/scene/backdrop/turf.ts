// O chão visto de perto, pintado quando a cena abre: relva (lâminas deitadas umas sobre as
// outras) e terra batida (grão, seixos, gravetos). A cor de cada lugar continua a do modelo
// (build_grove.py); a pintura só traz o detalhe, com média 1, e por isso some de longe sem
// mudar o tom.
import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
} from "three";
import { LAKE_LEVEL } from "../layout";
import { AIR_GLSL, AIR_UNIFORMS } from "./air";
import { seeded } from "./relief";

/** Lado do ladrilho (m). */
const TILE = 2.4;
/** O ladrilho em que os tamanhos abaixo foram medidos (px). */
const DRAWN = 1024;

type Pen = CanvasRenderingContext2D;

/** Uma cor que guarda dados: quão claro e quão alto (0..1). */
const ink = (light: number, height: number) =>
  `rgb(${Math.round(light * 255)},${Math.round(height * 255)},0)`;

function board(size: number): Pen {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  if (!pen) throw new Error("No 2D canvas to paint the ground on");
  pen.scale(size / DRAWN, size / DRAWN);
  return pen;
}

/** Desenha também do outro lado do que passa da borda, para o ladrilho emendar. */
function wrapped(pen: Pen, x: number, y: number, reach: number, draw: () => void) {
  if (x >= reach && x <= DRAWN - reach && y >= reach && y <= DRAWN - reach) {
    pen.save();
    pen.translate(x, y);
    draw();
    pen.restore();
    return;
  }
  for (const dx of [0, x < reach ? DRAWN : x > DRAWN - reach ? -DRAWN : 0])
    for (const dy of [0, y < reach ? DRAWN : y > DRAWN - reach ? -DRAWN : 0]) {
      pen.save();
      pen.translate(x + dx, y + dy);
      draw();
      pen.restore();
      if (dy === 0 && !(y < reach || y > DRAWN - reach)) break;
    }
}

/** Uma lâmina de relva, da base escura à ponta clara. */
function blade(pen: Pen, x: number, y: number, a: number, long: number, wide: number, bend: number, light: number, height: number) {
  wrapped(pen, x, y, long + 4, () => {
    pen.rotate(a);
    for (const [from, tone] of [[0, 0.72], [0.45, 1]] as const) {
      pen.fillStyle = ink(Math.min(1, light * tone), Math.min(1, height * (0.75 + 0.25 * tone)));
      const w = wide * (1 - from * 0.6);
      const start = long * from;
      const drift = bend * from * from;
      pen.beginPath();
      pen.moveTo(start, drift - w / 2);
      pen.quadraticCurveTo(long * 0.62, bend * 0.3 - w * 0.4, long, bend);
      pen.quadraticCurveTo(long * 0.62, bend * 0.3 + w * 0.5, start, drift + w / 2);
      pen.fill();
    }
  });
}

function paintTurf(size: number) {
  const next = seeded(8123);
  const pen = board(size);
  pen.fillStyle = ink(0.2, 0.08);
  pen.fillRect(0, 0, DRAWN, DRAWN);
  // As lâminas de um tufo saem quase do mesmo ponto; os tufos de cima são mais claros.
  const tufts = size > 700 ? 2500 : 1600;
  const thick = size > 700 ? 1.15 : 1.6;
  for (let i = 0; i < tufts; i++) {
    const over = i / tufts;
    const x = next() * DRAWN;
    const y = next() * DRAWN;
    const lean = next() * Math.PI * 2;
    const tone = 0.3 + 0.36 * over + 0.26 * (next() - 0.5);
    for (let k = 0; k < 6; k++)
      blade(
        pen,
        (x + (next() - 0.5) * 16 + DRAWN) % DRAWN,
        (y + (next() - 0.5) * 16 + DRAWN) % DRAWN,
        lean + (next() - 0.5) * 3.4,
        15 + 24 * next(),
        (2.1 + 2 * next()) * thick,
        (next() - 0.5) * 17,
        Math.max(0.1, tone + 0.2 * (next() - 0.5)),
        0.2 + 0.7 * over + 0.1 * next(),
      );
  }
  return pen.getImageData(0, 0, size, size).data;
}

function paintEarth(size: number) {
  const next = seeded(4711);
  const pen = board(size);
  pen.fillStyle = ink(0.5, 0.4);
  pen.fillRect(0, 0, DRAWN, DRAWN);
  const blot = (count: number, small: number, large: number, light: () => number, height: () => number, alpha: number, squash = 0.6) => {
    pen.globalAlpha = alpha;
    for (let i = 0; i < count; i++) {
      const r = small + (large - small) * next() ** 2;
      const [a, l, h] = [next() * Math.PI, light(), height()];
      const flat = squash + (1 - squash) * next();
      wrapped(pen, next() * DRAWN, next() * DRAWN, r + 2, () => {
        pen.rotate(a);
        pen.fillStyle = ink(l, h);
        pen.beginPath();
        pen.ellipse(0, 0, r, r * flat, 0, 0, Math.PI * 2);
        pen.fill();
      });
    }
    pen.globalAlpha = 1;
  };
  // Manchas largas e suaves, torrões, grão fino.
  blot(240, 30, 120, () => 0.36 + 0.3 * next(), () => 0.28 + 0.26 * next(), 0.09);
  blot(2200, 4, 20, () => 0.3 + 0.4 * next(), () => 0.22 + 0.4 * next(), 0.2);
  blot(size > 700 ? 15000 : 7000, 0.8, 2.8, () => 0.16 + 0.68 * next(), () => 0.2 + 0.5 * next(), 0.6);
  // Seixos meio enterrados: a luz da cena faz o volume pela altura, e a pintura só o tom.
  for (let i = 0; i < 700; i++) {
    const r = 1.6 + 6.5 * next() ** 3.5;
    const a = next() * Math.PI;
    const flat = 0.55 + 0.4 * next();
    const tone = 0.4 + 0.34 * next();
    wrapped(pen, next() * DRAWN, next() * DRAWN, r * 1.4, () => {
      pen.rotate(a);
      for (const [k, light, height] of [[1, 0.88, 0.6], [0.78, 1, 0.72], [0.48, 1.05, 0.8]]) {
        pen.fillStyle = ink(tone * light, height);
        pen.beginPath();
        pen.ellipse(0, 0, r * k, r * flat * k, 0, 0, Math.PI * 2);
        pen.fill();
      }
    });
  }
  // Palha seca e gravetos caídos.
  for (let i = 0; i < 320; i++)
    blade(pen, next() * DRAWN, next() * DRAWN, next() * Math.PI * 2, 10 + 26 * next(), 1.4 + next(), (next() - 0.5) * 12, i % 4 ? 0.72 + 0.2 * next() : 0.2, 0.62);
  return pen.getImageData(0, 0, size, size).data;
}

/** Leva a média da claridade a 0,5: vezes dois, a pintura não clareia nem escurece o chão. */
function centered(data: Uint8ClampedArray, contrast: number) {
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += data[i];
  const mean = sum / (data.length / 4);
  return (i: number) => 127.5 + (data[i] - mean) * contrast;
}

/** As duas pinturas em um par de texturas: claridade e altura, e a inclinação de cada uma. */
function paintGround(size: number) {
  const turf = paintTurf(size);
  const earth = paintEarth(size);
  const turfLight = centered(turf, size > 700 ? 1.15 : 0.9);
  const earthLight = centered(earth, 1.1);
  const looks = new Uint8ClampedArray(size * size * 4);
  const slopes = new Uint8ClampedArray(size * size * 4);
  const steep = (size / DRAWN) * 0.9;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const at = (y * size + x) * 4;
      const right = (y * size + ((x + 1) % size)) * 4 + 1;
      const left = (y * size + ((x + size - 1) % size)) * 4 + 1;
      const below = (((y + 1) % size) * size + x) * 4 + 1;
      const above = (((y + size - 1) % size) * size + x) * 4 + 1;
      looks[at] = turfLight(at);
      looks[at + 1] = turf[at + 1];
      looks[at + 2] = earthLight(at);
      looks[at + 3] = earth[at + 1];
      slopes[at] = 127.5 - (turf[right] - turf[left]) * steep;
      slopes[at + 1] = 127.5 - (turf[below] - turf[above]) * steep;
      slopes[at + 2] = 127.5 - (earth[right] - earth[left]) * steep;
      slopes[at + 3] = 127.5 - (earth[below] - earth[above]) * steep;
    }
  const texture = (data: Uint8ClampedArray<ArrayBuffer>) => {
    const t = new DataTexture(data, size, size, RGBAFormat);
    t.colorSpace = NoColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };
  return { looks: texture(looks), slopes: texture(slopes) };
}

let painted: { size: number; textures: ReturnType<typeof paintGround> } | null = null;

/**
 * Quanto de um lugar é terra (0..1), pela cor que o modelo dá a ele: a terra é mais vermelha
 * que verde. A mesma conta está no shader abaixo, que ainda a recorta pela altura da pintura.
 */
export const soilShare = (r: number, g: number) => {
  const t = Math.min(1, Math.max(0, (r / Math.max(g, 1e-3) - 0.95) / 0.5));
  return t * t * (3 - 2 * t);
};

/** O chão: a cor do modelo, o prado onde a malha é larga demais para ter cor, e o detalhe. */
export function groundMaterial(loaded: MeshStandardMaterial, size: number) {
  // Pintadas uma vez por tamanho e nunca descartadas, como as cascas (bark.ts).
  if (painted?.size !== size) painted = { size, textures: paintGround(size) };
  const { looks, slopes } = painted.textures;
  const material = loaded.clone();
  material.customProgramCacheKey = () => "ground";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, AIR_UNIFORMS, {
      groundLooks: { value: looks },
      groundSlopes: { value: slopes },
    });
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vGround;\nvoid main() {")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n  vGround = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        /* glsl */ `varying vec3 vGround;
        uniform sampler2D groundLooks;
        uniform sampler2D groundSlopes;
        ${AIR_GLSL}
        void main() {`,
      )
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
        float away = length(cameraPosition - vGround);
        float near = exp(-away * 0.06);
        if (field > 0.0) {
          float broad = grain(g * 0.09 + 3.0) * 0.6 + grain(g * 0.23 + 11.0) * 0.4;
          vec3 c = mix(vec3(0.105, 0.165, 0.036), vec3(0.200, 0.260, 0.058), smoothstep(0.25, 0.75, broad));
          c = mix(c, vec3(0.34, 0.33, 0.10), smoothstep(0.55, 0.8, grain(g * 0.16 + 40.0)) * 0.6);
          c *= 1.0 + (grain(g * vec2(1.1, 1.5)) - 0.5) * 0.7 * (0.35 + 0.65 * near);
          diffuseColor.rgb = mix(diffuseColor.rgb, c, field);
        }

        vec2 at = g / ${TILE.toFixed(2)};
        vec2 atX = dFdx(at), atY = dFdy(at);
        // No espelho do lago (LakeMirror.tsx, câmera debaixo da água) e de muito longe o
        // detalhe não aparece: fica só a cor do lugar.
        float worn = 0.0;
        vec2 tilt = vec2(0.0);
        if (cameraPosition.y > ${LAKE_LEVEL.toFixed(2)} && away < 60.0) {
          // Duas amostras do mesmo ladrilho, cada uma deslocada para um lugar próprio de uma
          // mancha de ruído: nenhum trecho se repete (Quilez, "texture repetition", técnica 3).
          float patchId = grain(g * 0.55 + 7.0) * 8.0;
          vec2 one = at + sin(vec2(3.0, 7.0) * floor(patchId));
          vec2 two = at + sin(vec2(3.0, 7.0) * (floor(patchId) + 1.0));
          vec4 looksOne = textureGrad(groundLooks, one, atX, atY);
          vec4 looksTwo = textureGrad(groundLooks, two, atX, atY);
          float swap = smoothstep(0.2, 0.8, fract(patchId) - 0.15 * dot(looksOne - looksTwo, vec4(1.0)));
          vec4 look = mix(looksOne, looksTwo, swap);

          // A terra entra pelos vãos da relva, e não numa faixa borrada.
          float soil = smoothstep(0.95, 1.45, diffuseColor.r / max(diffuseColor.g, 0.001)) * (1.0 - field);
          if (soil > 0.0)
            worn = smoothstep(0.42, 0.58, soil + (look.a - look.g) * 0.55 + (grain(g * 2.7) - 0.5) * 0.42 + (grain(g * 10.0) - 0.5) * 0.34);
          float value = dot(diffuseColor.rgb, vec3(0.35, 0.55, 0.10));
          vec3 grassy = mix(diffuseColor.rgb, vec3(0.62, 1.02, 0.20) * value * 1.15, soil);
          // Onde o modelo mistura as duas cores, a terra continua cor de terra, um pouco variada.
          vec3 earthy = mix(vec3(1.50, 0.88, 0.42), vec3(1.36, 0.92, 0.52), look.b) * value * 1.1;
          // Lâminas novas são frias e escuras; as secas, claras e amarelas.
          grassy *= mix(vec3(0.80, 0.92, 0.95), vec3(1.16, 1.06, 0.92), smoothstep(0.3, 0.75, look.r)) * (0.22 + 1.56 * look.r);
          earthy *= 0.40 + 1.20 * look.b;
          diffuseColor.rgb = mix(grassy, earthy, worn);

          if (away < 30.0) {
            vec4 slope = textureGrad(groundSlopes, swap < 0.5 ? one : two, atX, atY) * 2.0 - 1.0;
            tilt = mix(slope.xy * 0.75, slope.zw * 1.1, worn) * exp(-away * 0.09) * smoothstep(30.0, 24.0, away);
          }
        }
        // A beira molhada do lago.
        float wet = smoothstep(${(LAKE_LEVEL + 0.24).toFixed(2)}, ${(LAKE_LEVEL + 0.02).toFixed(2)}, vGround.y) * (1.0 - field) * step(bank, 42.0);
        diffuseColor.rgb *= 1.0 - 0.35 * wet;`,
      )
      // Contra o sol baixo a relva do campo acende, como as lâminas (grass.ts).
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        float through = pow(max(dot(normalize(vGround - cameraPosition), sunDir), 0.0), 6.0) * sunGlow;
        totalEmissiveRadiance += diffuseColor.rgb * litColor * through * field * 0.7;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = roughness * mix(1.0, 0.55, wet);",
      )
      .replace(
        "#include <normal_fragment_begin>",
        /* glsl */ `#include <normal_fragment_begin>
        // The coarse mesh has no true slopes of its own: small swells instead.
        if (field > 0.0) {
          vec2 e = vec2(0.6, 0.0);
          vec2 q = g * 0.35;
          vec3 swell = normalize(vec3(
            grain(q - e.xy) - grain(q + e.xy), 7.0, grain(q - e.yx) - grain(q + e.yx)));
          normal = normalize(mix(normal, (viewMatrix * vec4(swell, 0.0)).xyz, field));
        }
        normal = normalize(normal + (viewMatrix * vec4(tilt.x, 0.0, tilt.y, 0.0)).xyz);`,
      );
  };
  return material;
}

// The bark of the cherries and the ume, painted when the scene starts. The cherry's is smooth and gray, with the pale
// raised dashes (lenticels) that go around a cherry's trunk, dark slits between them and
// long cracks where it is old. One tile repeats along every limb; the model gives the UVs
// (assets/blender/environment/) and the vertex colors the hue of each one.
import {
  Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  type Material,
  type Object3D,
} from "three";
import { seeded } from "./relief";

/** Smooth noise on a tile, `cu` by `cv` cells, that repeats at its edges. */
function noise(next: () => number, cu: number, cv: number) {
  const table = Float32Array.from({ length: cu * cv }, next);
  return (u: number, v: number) => {
    const x = (u - Math.floor(u)) * cu;
    const y = (v - Math.floor(v)) * cv;
    const i = Math.floor(x);
    const j = Math.floor(y);
    let fx = x - i;
    let fy = y - j;
    fx *= fx * (3 - 2 * fx);
    fy *= fy * (3 - 2 * fy);
    const i1 = (i + 1) % cu;
    const j1 = ((j + 1) % cv) * cu;
    const j0 = (j % cv) * cu;
    const i0 = i % cu;
    const a = table[j0 + i0] + (table[j0 + i1] - table[j0 + i0]) * fx;
    const b = table[j1 + i0] + (table[j1 + i1] - table[j1 + i0]) * fx;
    return a + (b - a) * fy;
  };
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const step = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

type RGB = readonly [number, number, number];
const GROOVE: RGB = [92, 72, 70];
const SKIN: RGB = [196, 182, 178];
const SHEEN: RGB = [232, 226, 222];
const LENTICEL: RGB = [244, 212, 184];
const LICHEN: RGB = [196, 206, 178];

/** The cherry's bark is smooth and dashed; the ume's is dark, rough and split into plates. */
export type Bark = "cherry" | "ume";

/** The bark's color and the relief that goes with it, on a square of `size` pixels. */
function paintBark(kind: Bark, size: number) {
  const rough = kind === "ume";
  const next = seeded(619);
  const broad = noise(next, 3, 4);
  const cloudy = noise(next, 7, 11);
  const bands = noise(next, 9, 64);
  const threads = noise(next, 16, 150);
  const warp = noise(next, 6, 5);
  const cracks = noise(next, 11, 4);
  const pits = noise(next, 90, 90);
  const plates = noise(next, 14, 7);

  // The lenticels first: how much of one covers each pixel, and its dark slit.
  const mark = new Float32Array(size * size);
  const slit = new Float32Array(size * size);
  for (let k = 0; k < (rough ? 0 : 300); k++) {
    const u = next();
    const v = next();
    const long = (0.012 + 0.06 * next() ** 2) * size;
    const tall = (0.0026 + 0.0034 * next()) * size;
    const slope = (next() - 0.5) * 0.08;
    const strength = 0.55 + 0.45 * next();
    for (let dy = -Math.ceil(tall * 1.6); dy <= tall * 1.6; dy++)
      for (let dx = -Math.ceil(long); dx <= long; dx++) {
        const x = (Math.round(u * size + dx) + size) % size;
        const y = (Math.round(v * size + dy + dx * slope) + size) % size;
        const across = Math.abs(dx) / long;
        const thick = tall * Math.sqrt(1 - Math.min(1, across * across)) + 0.01;
        const d = Math.abs(dy) / thick;
        const at = y * size + x;
        mark[at] = Math.max(mark[at], strength * (1 - step(0.7, 1.35, d)));
        slit[at] = Math.max(slit[at], strength * (1 - step(0.08, 0.32, d)) * (1 - step(0.6, 0.95, across)));
      }
  }

  const height = new Float32Array(size * size);
  const color = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const at = y * size + x;
      const u = x / size;
      const v = y / size;
      // Cada ruído uma vez só por pixel: são a maior parte do tempo da pintura.
      const cloud = cloudy(u, v);
      const warped = warp(u, v);
      const pit = pits(u, v);
      const old = broad(u, v) * 0.6 + cloud * 0.4;
      const band = bands(u, v + 0.012 * warped);
      const thread = threads(u, v);
      // Cracks run up the trunk where noise crosses its middle; only the old patches split.
      const line = Math.abs(cracks(u + 0.09 * warped + 0.02 * thread, v) - 0.5);
      let crack = (1 - step(0.006, 0.06, line)) * step(0.38, 0.6, old);
      if (rough) {
        // Two sets of cracks that meet: long plates.
        const other = Math.abs(plates(u + 0.05 * warped, v + 0.03 * thread) - 0.5);
        crack = Math.max(1 - step(0.01, 0.11, line), 0.85 * (1 - step(0.01, 0.12, other)));
      }
      const ring = (1 - step(0.12, 0.3, band)) * step(0.35, 0.6, cloud);
      const h =
        0.5 + 0.22 * (old - 0.5) + 0.09 * (band - 0.5) + 0.08 * (thread - 0.5) +
        0.05 * (pit - 0.5) + 0.2 * mark[at] - 0.2 * slit[at] - 0.42 * crack - 0.05 * ring;
      height[at] = h;
      const shade = clamp(0.7 * crack + 0.13 * ring + 0.5 * slit[at] + 0.25 * (1 - thread) * (1 - band));
      const sheen = step(0.5, 0.85, band) * step(0.35, 0.7, 1 - old) * 0.75;
      const pale = mark[at] * (1 - slit[at]) * 0.72;
      const grain = 0.9 + 0.2 * pit;
      const lichen = rough ? 0.7 * step(0.6, 0.78, broad(u + 0.4, v)) * step(0.4, 0.6, pit * 0.4 + cloud * 0.6) : 0;
      for (let c = 0; c < 3; c++) {
        let tone = SKIN[c] * (0.8 + 0.4 * cloud);
        tone += (SHEEN[c] - tone) * sheen;
        tone += (LENTICEL[c] - tone) * pale;
        if (rough) tone += (LICHEN[c] - tone) * lichen;
        tone += (GROOVE[c] * (rough ? 0.6 : 1) - tone) * shade;
        color[at * 4 + c] = Math.min(255, tone * grain);
      }
      color[at * 4 + 3] = 255;
    }

  const relief = new Uint8Array(size * size * 4);
  const steep = size / (rough ? 60 : 48);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const at = y * size + x;
      const dx = height[y * size + ((x + 1) % size)] - height[y * size + ((x + size - 1) % size)];
      const dy = height[((y + 1) % size) * size + x] - height[((y + size - 1) % size) * size + x];
      const nx = -dx * steep;
      const ny = -dy * steep;
      const k = 127.5 / Math.sqrt(nx * nx + ny * ny + 1);
      relief[at * 4] = 127.5 + nx * k;
      relief[at * 4 + 1] = 127.5 + ny * k;
      relief[at * 4 + 2] = 127.5 + k;
      relief[at * 4 + 3] = 255;
    }

  const texture = (data: Uint8Array<ArrayBuffer>, colorSpace: string) => {
    const t = new DataTexture(data, size, size, RGBAFormat);
    t.colorSpace = colorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 8;
    t.needsUpdate = true;
    return t;
  };
  return { map: texture(color, SRGBColorSpace), normalMap: texture(relief, NoColorSpace) };
}

const painted = new Map<string, MeshStandardMaterial>();

/** A bark, painted once for a size and shared by every tree of its kind: it is never disposed. */
function barkMaterial(kind: Bark, size: number) {
  const key = `${kind}:${size}`;
  let material = painted.get(key);
  if (!material) {
    material = new MeshStandardMaterial({ ...paintBark(kind, size), vertexColors: true, roughness: 0.82 });
    painted.set(key, material);
  }
  return material;
}

/**
 * Gives the painted bark to a mesh of a model. `tint` makes up for vertex colors that were
 * chosen without the texture, which darkens them. Call what it returns to undo it.
 */
export function dressBark(scene: Object3D, name: string, size: number, tint = 1, kind: Bark = "cherry") {
  const mesh = scene.getObjectByName(name);
  if (!(mesh instanceof Mesh)) return () => {};
  const loaded = mesh.material as Material;
  const bark = barkMaterial(kind, size);
  const own = tint === 1 ? null : bark.clone();
  if (own) own.color = new Color(tint, tint, tint);
  mesh.material = own ?? bark;
  return () => {
    mesh.material = loaded;
    own?.dispose(); // its textures are the shared ones
  };
}

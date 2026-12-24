// The woods on the far hills: painted trees (paint.ts), each a card that turns to the
// visitor. One draw call for each side of the grove.
import {
  BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Sphere,
  Vector3,
} from "three";
import { CENTER, fbm, hillHeight, HILLS, nearSunset, noise, seeded } from "./relief";

export type Wood = {
  /** x, y, z of the foot, and the height, of each tree. */
  place: Float32Array;
  /** Column and row of its painting, its shade (−1..1), and how far off it is (0..1). */
  look: Float32Array;
  count: number;
};

/** Columns of the sheet: the cherries have two, of three forms each (paint.ts). */
const KIND = { broad: 0, tall: 1, conifer: 2, sakura: 3 } as const;

/**
 * Plants the hills between two bearings (degrees). Trees keep to woods with clearings
 * between them; cherries stand in groves at the edges. Stored shuffled: a share of them
 * is thinned evenly.
 */
export function plant(from: number, to: number, count: number, seed: number): Wood {
  const next = seeded(seed);
  const place: number[] = [];
  const look: number[] = [];
  let planted = 0;
  for (let tries = 0; planted < count && tries < count * 12; tries++) {
    const b = ((from + (to - from) * next()) * Math.PI) / 180;
    // As many per meter near as far, which the squeeze of the distance makes denser.
    const r = Math.sqrt(HILLS.from ** 2 + (HILLS.to ** 2 - HILLS.from ** 2) * next());
    const x = CENTER.x + Math.sin(b) * r;
    const z = CENTER.z + Math.cos(b) * r;
    // The far bank of the lake ends where the first trees stand (field.ts).
    if (Math.abs(b) > 1.4 && r < 78) continue;
    const y = hillHeight(x, z);
    if (y < -0.9) continue; // the field
    // The view down the lake stays open.
    if (r < 118 && next() < 1.25 * nearSunset(b)) continue;
    const wood = fbm(x * 0.03 + 90, z * 0.03 + 15, 3);
    const edge = wood - 0.47;
    if (edge < 0 && next() > 0.06) continue;
    const grove = noise(x * 0.045 + 7, z * 0.045 + 130) > 0.62 && edge < 0.09;
    const pines = noise(x * 0.03 + 55, z * 0.03 + 3) > 0.56;
    const kind = grove
      ? KIND.sakura
      : pines && next() < 0.7
        ? KIND.conifer
        : next() < 0.18
          ? KIND.tall
          : KIND.broad;
    const height =
      (kind === KIND.conifer ? 6.4 : kind === KIND.tall ? 6.2 : kind === KIND.sakura ? 4.3 : 5.2) *
      (0.72 + 0.55 * next());
    place.push(x, y - 0.35, z, height);
    // A grove mixes the six forms of cherry.
    const column = kind === KIND.sakura ? kind + (planted % 2) : kind;
    look.push(column, Math.floor(next() * 3), next() * 2 - 1, (r - HILLS.from) / (HILLS.to - HILLS.from));
    planted++;
  }
  return { place: Float32Array.from(place), look: Float32Array.from(look), count: planted };
}

/**
 * Trees that stand alone on the field behind the rise: x, z, height, kind and, of three, which
 * of its paintings. No two cherries in a view are of one form.
 */
const ALONE: readonly (readonly [number, number, number, number, number])[] = [
  [-13, 41, 5.8, KIND.sakura + 1, 0], [-8.5, 46, 6.2, KIND.sakura, 1], [-3, 53, 7.6, KIND.sakura, 2],
  [6, 56, 6.6, KIND.broad, 0], [11.5, 50, 6, KIND.sakura + 1, 1], [19.5, 57, 7, KIND.sakura, 0],
  [27, 45, 7.2, KIND.sakura, 0], [31, 51, 4.8, KIND.sakura + 1, 2], [38, 47, 7.2, KIND.broad, 2],
  [44, 40, 6.4, KIND.sakura, 1], [-19, 47, 7, KIND.broad, 1], [-26, 40, 7, KIND.sakura, 2],
];

/** The lone trees of the field, on the ground given. */
export function alone(ground: (x: number, z: number) => number): Wood {
  const next = seeded(5);
  return {
    place: Float32Array.from(ALONE.flatMap(([x, z, h]) => [x, ground(x, z) - 0.15, z, h])),
    look: Float32Array.from(ALONE.flatMap(([, , , kind, form]) => [kind, form, next() * 1.2 - 0.6, 0.02])),
    count: ALONE.length,
  };
}

/** The cards of a wood: the shader stands and turns them. */
export function cards(wood: Wood) {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute("place", new InstancedBufferAttribute(wood.place, 4));
  geometry.setAttribute("look", new InstancedBufferAttribute(wood.look, 4));
  geometry.instanceCount = wood.count;
  // For the culling: around all the feet.
  const middle = new Vector3();
  for (let i = 0; i < wood.count; i++)
    middle.add(new Vector3().fromArray(wood.place, i * 4));
  middle.divideScalar(Math.max(1, wood.count));
  let radius = 0;
  const foot = new Vector3();
  for (let i = 0; i < wood.count; i++)
    radius = Math.max(radius, foot.fromArray(wood.place, i * 4).distanceTo(middle));
  geometry.boundingSphere = new Sphere(middle, radius + 12);
  return geometry;
}

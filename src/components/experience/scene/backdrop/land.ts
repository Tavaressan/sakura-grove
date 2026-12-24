// Meshes of the land beyond the grove (relief.ts): rings around the middle, with more
// columns where a view of the journey looks.
import { BufferAttribute, BufferGeometry } from "three";
import { CENTER } from "./relief";

const DEG = Math.PI / 180;
const SEAM = -100;

/** Bearings (degrees) of the columns: `fine` apart toward the views, wider elsewhere. */
export function columns(fine: number) {
  const list: number[] = [];
  // It starts and ends to the side, where no view looks at the seam.
  let b = SEAM;
  while (b < SEAM + 360) {
    list.push(b);
    const south = b > -32 && b < 52;
    const north = b > 125 && b < 220;
    b += south ? fine : north ? fine * 1.4 : fine * 5;
  }
  list.push(SEAM + 360);
  return list;
}

/** A ring of land, `rows` deep between two distances from the middle, facing up. */
export function ring(
  bearings: readonly number[],
  rows: number,
  { from, to }: { from: number; to: number },
  height: (x: number, z: number) => number,
) {
  const w = bearings.length;
  const position = new Float32Array(w * (rows + 1) * 3);
  for (let j = 0, k = 0; j <= rows; j++) {
    const r = from + ((to - from) * j) / rows;
    for (let i = 0; i < w; i++, k += 3) {
      // The last column is the first: no seam.
      const b = (i === w - 1 ? bearings[0] : bearings[i]) * DEG;
      const x = CENTER.x + Math.sin(b) * r;
      const z = CENTER.z + Math.cos(b) * r;
      position[k] = x;
      position[k + 1] = height(x, z);
      position[k + 2] = z;
    }
  }
  const index = new Uint32Array((w - 1) * rows * 6);
  for (let j = 0, k = 0; j < rows; j++)
    for (let i = 0; i < w - 1; i++) {
      const a = j * w + i;
      index.set([a, a + w, a + 1, a + 1, a + w, a + w + 1], k);
      k += 6;
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.computeVertexNormals();
  return geometry;
}

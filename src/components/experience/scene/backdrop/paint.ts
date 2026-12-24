// Trees and leaves painted with a brush into small textures when the scene starts: many
// soft dabs, dark ones first and light ones over them, as in a painted background. Red is
// how much light a dab takes, so a shader or a tint gives the colors; alpha is the shape.
import {
  CanvasTexture,
  CustomBlending,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  OneFactor,
  ZeroFactor,
} from "three";
import { seeded } from "./relief";

type Random = () => number;
type Brush = CanvasRenderingContext2D;

/**
 * For a material whose painted shape has soft edges: its alpha says how much of a pixel it
 * covers, and stays out of the canvas, or the page would show through every edge.
 */
export const SOFT_EDGES = {
  alphaToCoverage: true,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: ZeroFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
} as const;

/** Cells across and down the sheet of far trees: three of each kind. */
export const TREE_SHEET = { across: 4, down: 3 } as const;
export const TREE_KINDS = ["broad", "tall", "conifer", "sakura"] as const;

const gray = (v: number, a = 1) => {
  const c = Math.round(Math.min(1, Math.max(0, v)) * 255);
  return `rgba(${c},${c},${c},${a})`;
};

/** A dab of leaves: a rough little blot, not a circle. */
function dab(g: Brush, next: Random, x: number, y: number, r: number, v: number) {
  g.fillStyle = gray(v);
  g.beginPath();
  const n = 7;
  const turn = next() * Math.PI * 2;
  for (let i = 0; i <= n; i++) {
    const a = turn + (i / n) * Math.PI * 2;
    const k = r * (0.72 + 0.5 * next());
    const px = x + Math.cos(a) * k * 1.15;
    const py = y + Math.sin(a) * k * 0.85;
    if (i === 0) g.moveTo(px, py);
    else
      g.quadraticCurveTo(
        x + Math.cos(a - Math.PI / n) * r * 1.25,
        y + Math.sin(a - Math.PI / n) * r * 0.95,
        px,
        py,
      );
  }
  g.fill();
}

/** One mass of leaves, lit from the upper left. */
function mass(
  g: Brush,
  next: Random,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fine: number,
  shade = 0,
) {
  const dabs = Math.round(150 / fine);
  for (let i = 0; i < dabs; i++) {
    const t = i / dabs; // from the back and dark to the front and light
    const a = next() * Math.PI * 2;
    const d = Math.sqrt(next()) * (1 - 0.35 * t);
    const dx = Math.cos(a) * d - 0.22 * t;
    const dy = Math.sin(a) * d - 0.3 * t;
    const light = 0.5 - dy * 0.42 - dx * 0.2;
    const v = (0.12 + 0.88 * light) * (0.42 + 0.6 * t) - shade + (next() - 0.5) * 0.12;
    dab(g, next, x + dx * rx, y + dy * ry, Math.min(rx, ry) * 0.2 * fine * (1.25 - 0.5 * t), v);
  }
}

function trunk(g: Brush, x: number, top: number, bottom: number, w: number, v = 0.1) {
  g.fillStyle = gray(v);
  g.beginPath();
  g.moveTo(x - w * 0.4, top);
  g.lineTo(x + w * 0.4, top);
  g.lineTo(x + w * 0.75, bottom);
  g.lineTo(x - w * 0.75, bottom);
  g.fill();
}

type Paint = (g: Brush, next: Random, s: number) => void;

const broad: Paint = (g, next, s) => {
  trunk(g, s * 0.5, s * 0.6, s, s * 0.035);
  const puffs = 6 + Math.floor(next() * 3);
  const list = Array.from({ length: puffs }, () => {
    const a = next() * Math.PI * 2;
    return [0.5 + Math.cos(a) * 0.23 * Math.sqrt(next()) * 1.25, 0.52 + Math.sin(a) * 0.2, 0.15 + 0.08 * next()];
  }).sort((a, b) => b[1] - a[1]);
  mass(g, next, s * 0.5, s * 0.62, s * 0.36, s * 0.24, 1, 0.12);
  for (const [x, y, r] of list) mass(g, next, x * s, y * s, r * s * 1.15, r * s, 0.8, (y - 0.4) * 0.3);
};

const tall: Paint = (g, next, s) => {
  trunk(g, s * 0.5, s * 0.25, s, s * 0.026, 0.3);
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const y = 0.72 - 0.56 * t;
    const side = (i % 2 ? 1 : -1) * (0.09 + 0.05 * next()) * (1 - 0.6 * t);
    mass(g, next, (0.5 + side) * s, y * s, (0.15 - 0.05 * t) * s, (0.1 - 0.02 * t) * s, 0.8, 0.12 * (1 - t));
  }
};

const conifer: Paint = (g, next, s) => {
  trunk(g, s * 0.5, s * 0.1, s, s * 0.02, 0.06);
  const lean = (next() - 0.5) * 0.03;
  const boughs = 46;
  for (let i = 0; i < boughs; i++) {
    const t = i / (boughs - 1);
    const y = 0.93 - 0.86 * t;
    // Boughs of uneven length, to one side and the other, hanging at their ends.
    const side = i % 2 ? 1 : -1;
    const w = (0.25 * (1 - t) ** 0.8 + 0.012) * (0.55 + 0.6 * next());
    const cx = 0.5 + lean * t;
    const n = 6 + Math.round(26 * w * 4);
    for (let k = 0; k < n; k++) {
      const u = k / n;
      const v = 0.2 + 0.3 * t + (side < 0 ? 0.24 : 0) * u + 0.22 * u + (next() - 0.5) * 0.2;
      dab(
        g,
        next,
        s * (cx + side * u * w),
        s * (y + u * u * w * 0.42 + (next() - 0.5) * 0.02),
        s * 0.021 * (1.15 - 0.45 * t) * (1.1 - 0.5 * u),
        v,
      );
    }
  }
  dab(g, next, s * (0.5 + lean), s * 0.065, s * 0.012, 0.6);
};

const sakura: Paint = (g, next, s) => {
  g.strokeStyle = gray(0.02);
  for (let i = 0; i < 6; i++) {
    g.lineWidth = s * 0.018;
    g.beginPath();
    g.moveTo(s * 0.5, s * 0.82);
    g.quadraticCurveTo(s * (0.5 + (i - 2.5) * 0.05), s * 0.6, s * (0.5 + (i - 2.5) * 0.12), s * 0.45);
    g.stroke();
  }
  trunk(g, s * 0.5, s * 0.72, s, s * 0.035, 0.02);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.05 + (0.9 * i) / 8);
    mass(g, next, s * (0.5 + Math.cos(a) * 0.3), s * (0.6 + Math.sin(a) * 0.2 + 0.05 * next()), s * 0.15, s * 0.11, 0.62, -0.12);
  }
  mass(g, next, s * 0.5, s * 0.46, s * 0.26, s * 0.17, 0.62, -0.14);
};

const PAINT: Record<(typeof TREE_KINDS)[number], Paint> = { broad, tall, conifer, sakura };

/** Empty places take the light of a leaf, so no dark fringe shows at the edges. */
function bleed(g: Brush, w: number, h: number, level: number) {
  const image = g.getImageData(0, 0, w, h);
  const px = image.data;
  for (let i = 0; i < px.length; i += 4)
    if (px[i + 3] === 0) px[i] = px[i + 1] = px[i + 2] = level;
  return image;
}

function sheet(
  width: number,
  height: number,
  draw: (g: Brush) => void,
  level: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  draw(g);
  g.putImageData(bleed(g, width, height, level), 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace; // light, not color
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 4;
  return texture;
}

/** The far trees: one kind per column. */
export function paintTrees(cell: number) {
  const next = seeded(73);
  return sheet(cell * TREE_SHEET.across, cell * TREE_SHEET.down, (g) => {
    TREE_KINDS.forEach((kind, i) => {
      for (let j = 0; j < TREE_SHEET.down; j++) {
        g.save();
        g.translate(i * cell, j * cell);
        g.beginPath();
        g.rect(1, 1, cell - 2, cell - 2);
        g.clip();
        PAINT[kind](g, next, cell);
        g.restore();
      }
    });
  }, 90);
}

/** Cells of the sheet of tufts: two of far leaves, one of leaves seen near, one of blossoms. */
export const TUFTS = { across: 4, leaves: [0, 1], near: 2, blossoms: 3 } as const;

/** A leaf with its rib, pointing along `a`. */
function leaf(g: Brush, x: number, y: number, a: number, long: number, v: number) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = gray(v);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(long * 0.45, -long * 0.3, long, 0);
  g.quadraticCurveTo(long * 0.45, long * 0.3, 0, 0);
  g.fill();
  g.strokeStyle = gray(v * 0.72);
  g.lineWidth = Math.max(1, long * 0.035);
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(long * 0.92, 0);
  g.stroke();
  g.restore();
}

/** A five-petalled flower seen a little from the side. */
function flower(g: Brush, next: Random, x: number, y: number, r: number, v: number) {
  g.save();
  g.translate(x, y);
  g.rotate(next() * Math.PI * 2);
  g.scale(1, 0.62 + 0.38 * next());
  const turn = next() * Math.PI;
  for (let i = 0; i < 5; i++) {
    g.save();
    g.rotate(turn + (i * Math.PI * 2) / 5);
    g.fillStyle = gray(v + (next() - 0.5) * 0.08);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(r * 0.3, -r * 0.62, r * 0.95, -r * 0.5, r * 0.98, -r * 0.1);
    g.lineTo(r * 0.88, 0); // the notch at the tip
    g.lineTo(r * 0.98, r * 0.1);
    g.bezierCurveTo(r * 0.95, r * 0.5, r * 0.3, r * 0.62, 0, 0);
    g.fill();
    g.restore();
  }
  g.fillStyle = gray(v * 0.68);
  g.beginPath();
  g.arc(0, 0, r * 0.13, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** The tufts the crowns near the lake are made of (foliage.ts). */
export function paintTufts(cell: number) {
  const next = seeded(311);
  const at = (i: number, draw: (g: Brush) => void) => (g: Brush) => {
    g.save();
    g.translate(i * cell, 0);
    g.beginPath();
    g.rect(1, 1, cell - 2, cell - 2);
    g.clip();
    draw(g);
    g.restore();
  };
  /** Random places in a round, denser in the middle; `t` goes from the back to the front. */
  const scatter = (n: number, reach: number, draw: (x: number, y: number, t: number, a: number) => void) => {
    for (let i = 0; i < n; i++) {
      const a = next() * Math.PI * 2;
      const d = reach * next() ** 0.6;
      draw(cell * (0.5 + Math.cos(a) * d), cell * (0.5 + Math.sin(a) * d), i / n, a);
    }
  };
  /** Even over the round, with sky between. */
  const spread: typeof scatter = (n, reach, draw) => {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + next() * 0.5;
      const d = reach * Math.sqrt(((i * 7) % n) / n + next() / n);
      draw(cell * (0.5 + Math.cos(a) * d), cell * (0.5 + Math.sin(a) * d), i / n, a);
    }
  };
  return sheet(cell * TUFTS.across, cell, (g) => {
    for (const i of TUFTS.leaves)
      at(i, (g) =>
        scatter(330, 0.43, (x, y, t, a) =>
          leaf(g, x, y, a + (next() - 0.5) * 1.6, cell * (0.075 + 0.035 * next()), 0.16 + 0.62 * t + 0.25 * (0.5 - y / cell) + (next() - 0.5) * 0.16),
        ),
      )(g);
    at(TUFTS.near, (g) =>
      scatter(120, 0.36, (x, y, t, a) =>
        leaf(g, x, y, a + (next() - 0.5) * 1.3, cell * (0.12 + 0.05 * next()), 0.2 + 0.6 * t + (next() - 0.5) * 0.2),
      ),
    )(g);
    at(TUFTS.blossoms, (g) =>
      spread(34, 0.41, (x, y, t) => flower(g, next, x, y, cell * (0.062 + 0.022 * next()), 0.62 + 0.36 * t)),
    )(g);
  }, 110);
}

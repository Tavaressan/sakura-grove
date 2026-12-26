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
import { noise, seeded } from "./relief";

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

/** Cells across and down the sheet of far trees: three of each kind, and six cherries. */
export const TREE_SHEET = { across: 5, down: 3 } as const;
export const TREE_KINDS = ["broad", "tall", "conifer", "sakura", "sakura"] as const;

const gray = (v: number, a = 1) => {
  const c = Math.round(Math.min(1, Math.max(0, v)) * 255);
  return `rgba(${c},${c},${c},${a})`;
};

/** A dab of leaves: a rough little blot, not a circle. */
function dab(g: Brush, next: Random, x: number, y: number, r: number, v: number) {
  g.fillStyle = gray(v);
  g.beginPath();
  // Uma mancha de poucos pixels não mostra mais que cinco lados.
  const n = r < 6 ? 5 : 7;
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

/**
 * A maneira de crescer de uma cerejeira, em partes da altura da célula: seis árvores que se
 * veem de longe pela silhueta, e não uma copa só repetida.
 */
type Cherry = {
  /** Onde o tronco se abre, sua largura, e quanto ele se inclina. */
  fork: number;
  trunk: number;
  lean: number;
  /** Os galhos: quantos, a abertura do leque (rad), o comprimento e para onde ele pende (rad). */
  limbs: number;
  fan: number;
  reach: number;
  tilt: number;
  /** Quanto cada galho se curva: para baixo (> 0) ou para o alto. */
  sag: number;
  /** Ramos pendentes, partes da altura: a cerejeira-chorona. */
  weep: number;
  /** Flores: o tamanho de uma mancha, o quanto se espalham em volta do ramo, e quantas. */
  bloom: number;
  loose: number;
  full: number;
  /** A parte da copa por onde se vê o céu (0..1). */
  airy: number;
};

const CHERRIES: readonly Cherry[] = [
  // Somei-yoshino: baixa e larga, de galhos longos quase deitados.
  { fork: 0.74, trunk: 0.036, lean: 0.03, limbs: 7, fan: 2.5, reach: 0.27, tilt: 0, sag: 0.35, weep: 0, bloom: 0.015, loose: 0.03, full: 5, airy: 0.4 },
  // Shidare-zakura: a chorona, uma fonte de ramos que descem quase até o chão.
  { fork: 0.5, trunk: 0.028, lean: -0.03, limbs: 7, fan: 2.6, reach: 0.17, tilt: 0, sag: 0.75, weep: 0.3, bloom: 0.0095, loose: 0.009, full: 3, airy: 0.36 },
  // Yamazakura: alta e esguia, rala, com o céu entre os galhos.
  { fork: 0.68, trunk: 0.022, lean: 0.02, limbs: 6, fan: 1.15, reach: 0.32, tilt: 0.05, sag: -0.15, weep: 0, bloom: 0.012, loose: 0.022, full: 4, airy: 0.5 },
  // Kanzan: um vaso aberto em V, de flores dobradas em cachos cheios.
  { fork: 0.78, trunk: 0.034, lean: 0, limbs: 6, fan: 1.7, reach: 0.29, tilt: -0.04, sag: -0.25, weep: 0, bloom: 0.019, loose: 0.03, full: 5, airy: 0.38 },
  // Uma velha, que o vento do lago inclinou: a copa toda para um lado.
  { fork: 0.7, trunk: 0.04, lean: 0.13, limbs: 6, fan: 1.9, reach: 0.27, tilt: 0.55, sag: 0.4, weep: 0, bloom: 0.014, loose: 0.026, full: 5, airy: 0.42 },
  // Uma nova: tronco fino e poucas flores.
  { fork: 0.7, trunk: 0.017, lean: -0.02, limbs: 5, fan: 1.7, reach: 0.21, tilt: -0.1, sag: 0, weep: 0, bloom: 0.012, loose: 0.02, full: 3, airy: 0.48 },
];

type Twig = readonly [x: number, y: number];

const sakura = (form: Cherry): Paint => (g, next, s) => {
  const wood: { line: Twig[]; from: number; to: number; order: number }[] = [];
  const blooms: Twig[] = [];
  const grow = (x: number, y: number, angle: number, long: number, wide: number, order: number) => {
    const line: Twig[] = [[x, y]];
    const steps = 7;
    const bend = (next() - 0.5) * 0.5;
    let a = angle;
    for (let i = 1; i <= steps; i++) {
      // Para baixo pela carga das flores, mais para a ponta; o ângulo zero é o alto.
      a += (bend + form.sag * Math.sign(Math.sin(a) || 1) * (i / steps) + (next() - 0.5) * 0.5) / steps;
      x += (Math.sin(a) * long) / steps;
      y -= (Math.cos(a) * long) / steps;
      line.push([x, y]);
      if (order > 0 || i > 4) blooms.push([x, y]);
      if (order < 2 && i >= 2 && next() < (order === 0 ? 0.95 : 0.6)) {
        const side = (i % 2 ? 1 : -1) * (0.5 + 0.55 * next());
        grow(x, y, a + side, long * (0.62 - 0.05 * i) * (0.75 + 0.5 * next()), wide * 0.5 * (1 - i / 12), order + 1);
      }
    }
    if (form.weep > 0 && order > 0)
      for (let k = 0; k < 2; k++) {
        const [hx, hy] = line[steps - k * 3];
        const drop = Math.min(form.weep * (0.35 + next()), (0.95 - hy) * (0.7 + 0.3 * next()));
        const strand: Twig[] = [];
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          strand.push([hx + Math.sin(a) * 0.03 * Math.sqrt(t) + Math.sin(t * 5 + hx * 40) * 0.004, hy + drop * t]);
        }
        wood.push({ line: strand, from: wide * 0.3, to: 0.0012, order: 2 });
        for (let i = 1; i <= 12; i++) blooms.push(strand[i]);
      }
    wood.push({ line, from: wide, to: wide * 0.3, order });
  };

  const foot = 0.5 - form.lean * 0.6;
  const top = foot + form.lean;
  for (let i = 0; i < form.limbs; i++) {
    const t = form.limbs === 1 ? 0 : i / (form.limbs - 1) - 0.5;
    // Os do meio saem mais alto e vão mais longe que os das bordas.
    const y = form.fork - 0.06 * (1 - Math.abs(t) * 2) + 0.02 * next();
    grow(top, y, form.tilt + t * form.fan + (next() - 0.5) * 0.16, form.reach * (1.1 - 0.35 * Math.abs(t)) * (0.85 + 0.3 * next()), form.trunk * 0.5, 0);
  }

  const stroke = ({ line, from, to }: (typeof wood)[number], level: number) => {
    g.strokeStyle = gray(level);
    g.lineCap = "round";
    for (let i = 1; i < line.length; i++) {
      g.lineWidth = Math.max(0.8, s * (from + ((to - from) * i) / line.length));
      g.beginPath();
      g.moveTo(line[i - 1][0] * s, line[i - 1][1] * s);
      g.lineTo(line[i][0] * s, line[i][1] * s);
      g.stroke();
    }
  };

  // De trás para a frente: a sombra das flores, a madeira, e as flores cada vez mais claras.
  const mid = blooms.reduce((sum, [x, y]) => [sum[0] + x / blooms.length, sum[1] + y / blooms.length], [0, 0]);
  const patch = next() * 100;
  // Os cachos se juntam em massas, com o céu e os galhos entre elas. Só no miolo: na beira
  // da copa, um galho nu parece uma parte que falta, e um cacho sozinho fica solto no ar.
  const wide = Math.max(...blooms.map(([x]) => Math.abs(x - mid[0])));
  const high = Math.max(...blooms.map(([, y]) => Math.abs(y - mid[1])));
  const inside = ([x, y]: Twig) => Math.min(1, Math.max(0, (0.75 - Math.hypot((x - mid[0]) / wide, (y - mid[1]) / high)) / 0.3));
  const open = blooms.filter((at) => noise(at[0] * 19 + patch, at[1] * 19) > form.airy * inside(at));
  const bunch = (share: number, light: number, dx: number, dy: number, size: number) => {
    for (const [x, y] of open) {
      // O alto e o lado de onde vem o sol, mais claros: a copa tem volume, e cada cacho também.
      const lit = light - (y - mid[1]) * 0.9 - (x - mid[0]) * 0.4 + (noise(x * 34 + patch, y * 34 + 7) - 0.5) * 0.5;
      const many = Math.floor(form.full * share + next());
      for (let k = 0; k < many; k++) {
        const a = next() * Math.PI * 2;
        const d = Math.sqrt(next());
        const v = lit - Math.sin(a) * d * 0.16 - Math.cos(a) * d * 0.07 + (next() - 0.5) * 0.12;
        dab(
          g,
          next,
          (x + Math.cos(a) * d * form.loose + dx) * s,
          (y + Math.sin(a) * d * form.loose * 0.8 + dy) * s,
          form.bloom * s * size * (0.7 + 0.6 * next()),
          Math.min(0.97, Math.max(0.17, v)),
        );
      }
    }
  };
  bunch(0.6, 0.26, 0.007, 0.011, 1.15);
  g.fillStyle = gray(0.03);
  g.beginPath();
  g.moveTo((top - form.trunk * 0.42) * s, (form.fork - 0.03) * s);
  g.quadraticCurveTo((foot - form.trunk * 0.4) * s, (form.fork + 0.1) * s, (foot - form.trunk * 0.95) * s, s);
  g.lineTo((foot + form.trunk * 0.95) * s, s);
  g.quadraticCurveTo((foot + form.trunk * 0.5) * s, (form.fork + 0.1) * s, (top + form.trunk * 0.42) * s, (form.fork - 0.03) * s);
  g.fill();
  for (const w of wood) stroke(w, 0.03 + 0.02 * w.order);
  bunch(0.55, 0.47, 0, 0, 0.95);
  bunch(0.45, 0.68, -0.006, -0.01, 0.75);
};

const PAINT: Record<Exclude<(typeof TREE_KINDS)[number], "sakura">, Paint> = { broad, tall, conifer };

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
        const paint = kind === "sakura" ? sakura(CHERRIES[(i - 3) * TREE_SHEET.down + j]) : PAINT[kind];
        paint(g, next, cell);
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

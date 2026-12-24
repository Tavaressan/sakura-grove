// Onde ficam os alvos das estrelas das ferramentas na tela, em px CSS, em #constellations. As
// estrelas estão onde o céu as põe (scene/starPlaces.ts); aqui cada uma recebe um alvo de
// toque, que se afasta dela o mínimo para não cobrir o das vizinhas. Puro.

export type SkyDomain = {
  domain: string;
  tools: readonly { slug: string; role: "main" | "supporting" }[];
};

export type Rect = { left: number; top: number; right: number; bottom: number };

export type Spot = { slug: string; domain: string; x: number; y: number };

export type Target = {
  slug: string;
  domain: string;
  /** Onde a estrela aparece. */
  sx: number;
  sy: number;
  /** Centro e lado do alvo, quadrado, que sempre contém a estrela. */
  x: number;
  y: number;
  size: number;
};

/** O menor alvo: o mínimo das WCAG 2.2 (critério 2.5.8). */
export const TARGET_MIN = 24;
/** O maior que cada ponteiro recebe, onde o céu dá espaço: o dedo e o mouse. */
export const TOUCH_TARGET = 44;
export const POINTER_TARGET = 32;

export const largestTarget = (precisePointer: boolean) =>
  precisePointer ? POINTER_TARGET : TOUCH_TARGET;

/** O mais que um alvo se afasta da sua estrela, px por eixo: ela fica bem dentro dele. */
const STRAY = TARGET_MIN / 2 - 4;
const ROUNDS = 200;
const GROW = 2;

/**
 * Os alvos das estrelas, ou null quando não cabem na tela (a página mostra então a lista).
 * Primeiro o menor alvo de cada uma, afastado das vizinhas próximas; depois cada alvo cresce,
 * uma volta por vez, até o maior ou até encostar em outro.
 */
export function layTargets(
  spots: readonly Spot[],
  rect: Rect,
  largest: number,
): Target[] | null {
  const targets: Target[] = spots.map(({ slug, domain, x, y }) => ({
    slug,
    domain,
    sx: x,
    sy: y,
    x,
    y,
    size: TARGET_MIN,
  }));
  const inside = (t: Target, size: number) =>
    t.x - size / 2 >= rect.left &&
    t.x + size / 2 <= rect.right &&
    t.y - size / 2 >= rect.top &&
    t.y + size / 2 <= rect.bottom;
  /** Quanto dois alvos se cobrem em cada eixo (só se cobrem quando ambos são positivos). */
  const cover = (a: Target, b: Target, size: number): [number, number] => [
    size - Math.abs(a.x - b.x),
    size - Math.abs(a.y - b.y),
  ];
  const hold = (v: number, star: number, lo: number, hi: number) =>
    Math.min(
      Math.max(v, star - STRAY, lo + TARGET_MIN / 2),
      star + STRAY,
      hi - TARGET_MIN / 2,
    );

  let apart = false;
  for (let round = 0; round < ROUNDS && !apart; round++) {
    apart = true;
    for (let i = 0; i < targets.length; i++)
      for (let j = i + 1; j < targets.length; j++) {
        const a = targets[i];
        const b = targets[j];
        const [cx, cy] = cover(a, b, TARGET_MIN);
        if (cx <= 0 || cy <= 0) continue;
        apart = false;
        // Pelo eixo em que falta menos, metade para cada um.
        const push = Math.min(cx, cy) / 2 + 0.05;
        if (cx <= cy) {
          const way = a.x <= b.x ? -1 : 1;
          a.x = hold(a.x + way * push, a.sx, rect.left, rect.right);
          b.x = hold(b.x - way * push, b.sx, rect.left, rect.right);
        } else {
          const way = a.y <= b.y ? -1 : 1;
          a.y = hold(a.y + way * push, a.sy, rect.top, rect.bottom);
          b.y = hold(b.y - way * push, b.sy, rect.top, rect.bottom);
        }
      }
  }
  if (!apart || targets.some((t) => !inside(t, TARGET_MIN))) return null;

  for (let size = TARGET_MIN + GROW; size <= largest; size += GROW)
    for (const t of targets) {
      if (t.size !== size - GROW || !inside(t, size)) continue;
      const free = targets.every(
        (o) =>
          o === t ||
          Math.abs(o.x - t.x) >= (o.size + size) / 2 ||
          Math.abs(o.y - t.y) >= (o.size + size) / 2,
      );
      if (free) t.size = size;
    }
  return targets;
}

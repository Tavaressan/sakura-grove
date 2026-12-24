// Lógica pura do carrossel de imagens: qual slide está em cena e para onde as setas levam.

/** Tolerância em px para arredondamentos do scroll. */
const SLOP = 2;

export interface CarouselState {
  readonly index: number;
  readonly atStart: boolean;
  readonly atEnd: boolean;
}

/**
 * Onde a trilha para em cada slide: centrado na vista, limitado ao que ela
 * rola. Centrar dá a cada slide uma posição própria mesmo quando cabem vários
 * na tela (alinhando pelo início, os do meio não seriam alcançáveis).
 */
export function snapPositions(
  slides: readonly { start: number; width: number }[],
  view: number,
  maxScroll: number,
): number[] {
  return slides.map((s) =>
    Math.min(maxScroll, Math.max(0, s.start + s.width / 2 - view / 2)),
  );
}

/**
 * `positions` vêm de snapPositions; `maxScroll` é o quanto a trilha rola
 * (scrollWidth - clientWidth).
 */
export function carouselState({
  positions,
  scrollLeft,
  maxScroll,
}: {
  positions: readonly number[];
  scrollLeft: number;
  maxScroll: number;
}): CarouselState {
  const atStart = scrollLeft <= SLOP;
  const atEnd = scrollLeft >= maxScroll - SLOP;
  // No fim, o último slide é o atual, mesmo se dois chegam à mesma posição.
  if (atEnd && !atStart) return { index: positions.length - 1, atStart, atEnd };
  let index = 0;
  for (let i = 1; i < positions.length; i++) {
    if (Math.abs(positions[i] - scrollLeft) < Math.abs(positions[index] - scrollLeft)) index = i;
  }
  return { index, atStart, atEnd };
}

/** Índice do slide para onde rolar: o primeiro depois do scroll, ou o último antes dele. */
export function stepTarget(positions: readonly number[], scrollLeft: number, dir: 1 | -1): number {
  if (dir === 1) {
    const i = positions.findIndex((s) => s > scrollLeft + SLOP);
    return i === -1 ? positions.length - 1 : i;
  }
  for (let i = positions.length - 1; i >= 0; i--) {
    if (positions[i] < scrollLeft - SLOP) return i;
  }
  return 0;
}

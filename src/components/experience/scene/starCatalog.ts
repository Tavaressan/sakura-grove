// As estrelas do firmamento, lidas do catálogo compacto (skyCatalog.ts), e a cor de cada uma.
import { MathUtils } from "three";
import { CATALOG } from "./skyCatalog";

/** Bytes de uma estrela: scripts/sky/build-catalog.mjs os escreve. */
const STRIDE = 6;

export type CatalogStar = {
  /** Ascensão reta (h) e declinação (°), J2000. */
  ra: number;
  dec: number;
  magnitude: number;
  /** Índice de cor B−V: negativo é azul, 0,6 é o Sol, 1,5 é alaranjado. */
  color: number;
};

let stars: readonly CatalogStar[] | null = null;

/** As estrelas do catálogo, da mais brilhante à mais fraca. */
export function catalogStars(): readonly CatalogStar[] {
  if (stars) return stars;
  const text = atob(CATALOG);
  const bytes = new DataView(
    Uint8Array.from(text, (c) => c.charCodeAt(0)).buffer,
  );
  stars = Array.from({ length: bytes.byteLength / STRIDE }, (_, i) => ({
    ra: (bytes.getUint16(i * STRIDE, true) / 65535) * 24,
    dec: (bytes.getInt16(i * STRIDE + 2, true) / 32767) * 90,
    magnitude: bytes.getUint8(i * STRIDE + 4) / 25 - 2,
    color: bytes.getUint8(i * STRIDE + 5) / 100 - 0.4,
  }));
  return stars;
}

/** A estrela do catálogo em uma posição: das que se confundem ali, a mais brilhante. */
export const catalogStarAt = (ra: number, dec: number) =>
  catalogStars().find(
    (s) =>
      Math.abs(s.dec - dec) < 0.03 &&
      Math.abs(s.ra - ra) * 15 * Math.cos(dec * MathUtils.DEG2RAD) < 0.03,
  );

// A cor de um corpo negro com a temperatura que cada índice B−V indica, um pouco mais
// saturada: a tela mostra pontos pequenos, e a adaptação do olho ao escuro não é a dela.
const COLORS = [
  [-0.4, 0.6, 0.71, 1],
  [0, 0.77, 0.84, 1],
  [0.4, 0.95, 0.96, 1],
  [0.65, 1, 0.95, 0.88],
  [1, 1, 0.85, 0.68],
  [1.5, 1, 0.73, 0.47],
  [2, 1, 0.6, 0.31],
] as const;

/** A cor (RGB linear, 0..1) de um índice B−V. */
export function starColor(index: number): [number, number, number] {
  let i = 1;
  while (i < COLORS.length - 1 && index > COLORS[i][0]) i++;
  const from = COLORS[i - 1];
  const to = COLORS[i];
  const t = MathUtils.clamp((index - from[0]) / (to[0] - from[0]), 0, 1);
  return [1, 2, 3].map((k) => MathUtils.lerp(from[k], to[k], t)) as [
    number,
    number,
    number,
  ];
}

/**
 * O quanto uma estrela se destaca (0..1), da mais fraca que o olho vê (magnitude 6,2) à mais
 * brilhante do céu. A magnitude já é o logaritmo do brilho, como a vista o percebe.
 */
export const prominence = (magnitude: number) =>
  MathUtils.clamp((6.2 - magnitude) / 7, 0, 1);

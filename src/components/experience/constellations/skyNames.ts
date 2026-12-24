// Os nomes escritos no céu em #constellations: o de cada domínio, com o da constelação que ele
// ocupa, perto do centro da figura; e os das ferramentas, ao lado das estrelas. Puro: Stars.tsx
// põe cada nome na página, sobre a sua estrela, e a lista (Constellations.tsx) tem o mesmo
// texto para as tecnologias assistivas.

import type { Rect, Target } from "./skyLayout";

/** Tamanhos da letra, px; os mesmos de `.sky-name` em globals.css. */
export const NAME_FONT = {
  tool: 13,
  domain: 18,
  phoneDomain: 14,
  constellation: 12,
  phoneConstellation: 10.5,
} as const;
/** Largura média de uma letra, em em: Inter, e a Cormorant Garamond itálica dos domínios. */
const EM = { plain: 0.56, display: 0.44 } as const;
const LINE = 1.2;
/** Folga em volta de um nome, px. */
const PAD = 3;
/** Largura (px) em que o nome de um domínio quebra no celular: `max-width` em globals.css. */
export const PHONE_WRAP = 88;
/** O lugar de uma estrela, px: nenhum nome fica sobre ela. */
const STAR = 14;
/** Do centro de uma estrela ao nome dela, px. */
const GAP = 13;

const SCREEN_MARGIN = 8;
/** O mais que o cartão da introdução toma da parte de baixo da tela, px. */
const CARD = 170;

/** Onde os nomes podem ficar: sob o menu, acima do cartão da introdução e dentro da tela. */
export const nameRegion = (sky: Rect, width: number, height: number): Rect => ({
  left: SCREEN_MARGIN,
  right: width - SCREEN_MARGIN,
  top: sky.top,
  bottom: height - CARD,
});

/** No celular, o céu não tem lugar para os nomes das ferramentas: o painel os mostra. */
export const showsToolNames = (width: number) => width >= 640;

export type SkyName = {
  /** `slug` de uma ferramenta, ou `domain:<nome>`. */
  key: string;
  kind: "tool" | "domain";
  /** A estrela que o nome acompanha. */
  anchor: string;
  /** Do centro da estrela ao do nome, px. */
  dx: number;
  dy: number;
  width: number;
  height: number;
  /**
   * Quando aparece: sempre; quando uma estrela da sua constelação está apontada; ou só
   * quando a sua está, porque os das vizinhas não deixam lugar para ele.
   */
  shown: "always" | "constellation" | "alone";
};

export type NamedDomain = {
  domain: string;
  /** Its name in the language of the page, if it is not `domain`. */
  label?: string;
  tools: readonly {
    slug: string;
    role: "main" | "supporting";
    name?: string;
  }[];
};

/** A figura de um domínio na tela (scene/starPlaces.ts). */
export type FigureOnScreen = {
  domain: string;
  constellation: string;
  lines: readonly { px: readonly [number, number, number, number] }[];
  spots: readonly { x: number; y: number }[];
};

type Box = { cx: number; cy: number; w: number; h: number };

const overlaps = (a: Box, b: Box) =>
  Math.abs(a.cx - b.cx) < (a.w + b.w) / 2 &&
  Math.abs(a.cy - b.cy) < (a.h + b.h) / 2;

const inside = (b: Box, region: Rect) =>
  b.cx - b.w / 2 >= region.left &&
  b.cx + b.w / 2 <= region.right &&
  b.cy - b.h / 2 >= region.top &&
  b.cy + b.h / 2 <= region.bottom;

/** Se um traço passa por uma caixa (recorte de Liang e Barsky). */
function runsUnder(
  [x1, y1, x2, y2]: readonly [number, number, number, number],
  b: Box,
) {
  const left = b.cx - b.w / 2;
  const top = b.cy - b.h / 2;
  // Quase todos os traços ficam de um lado só da caixa.
  if (Math.max(x1, x2) <= left || Math.min(x1, x2) >= left + b.w) return false;
  if (Math.max(y1, y2) <= top || Math.min(y1, y2) >= top + b.h) return false;
  let from = 0;
  let to = 1;
  if (x1 !== x2) {
    const enter = (left - x1) / (x2 - x1);
    const leave = (left + b.w - x1) / (x2 - x1);
    from = Math.max(from, Math.min(enter, leave));
    to = Math.min(to, Math.max(enter, leave));
  }
  if (y1 !== y2) {
    const enter = (top - y1) / (y2 - y1);
    const leave = (top + b.h - y1) / (y2 - y1);
    from = Math.max(from, Math.min(enter, leave));
    to = Math.min(to, Math.max(enter, leave));
  }
  return from < to;
}

const mean = (values: readonly number[]) =>
  values.reduce((sum, v) => sum + v, 0) / values.length;

/** O nome de um domínio quebrado como o celular o mostra: a maior linha, e quantas. */
function wrapped(text: string, font: number) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (longer.length * font * EM.display <= PHONE_WRAP || lines.at(-1) === "")
      lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  return {
    letters: Math.max(...lines.map((l) => l.length)),
    lines: lines.length,
  };
}

/** Passo e alcance da busca do lugar de um nome em volta do centro da figura, px. */
const STEP = 5;
const REACH = 170;
/** Os lugares da busca, do mais perto do centro ao mais longe. */
const PLACES: readonly { dx: number; dy: number; away: number }[] = (() => {
  const places = [];
  for (let dx = -REACH; dx <= REACH; dx += STEP)
    for (let dy = -REACH; dy <= REACH; dy += STEP) {
      const away = Math.hypot(dx, dy);
      if (away <= REACH) places.push({ dx, dy, away });
    }
  return places.sort((a, b) => a.away - b.away);
})();
/** Quanto custa um traço passar por baixo de um nome, em px de distância do centro. */
const OWN_LINE = 14;
const OTHER_LINE = 45;
/**
 * Um nome mais perto da estrela de outra figura que das suas diria a constelação errada: ali
 * ele não entra, a não ser por esta folga, px. Sem outro lugar, só o painel o diz.
 */
const NEARER_OTHER = 3;
/** Dois nomes lado a lado se leem como um: a folga entre eles, px, onde ela cabe. */
const BETWEEN = 16;
/** Um nome sem lugar custa mais que qualquer lugar ruim. */
const UNPLACED = 1000;
const ATTEMPTS = 12;

/** De uma caixa a um ponto, px. */
const distance = (b: Box, { x, y }: { x: number; y: number }) =>
  Math.hypot(
    Math.max(0, Math.abs(x - b.cx) - b.w / 2),
    Math.max(0, Math.abs(y - b.cy) - b.h / 2),
  );
const nearest = (b: Box, spots: FigureOnScreen["spots"]) =>
  spots.reduce((least, s) => Math.min(least, distance(b, s)), Infinity);

/**
 * Os nomes do céu. O de cada domínio fica no lugar livre mais perto do centro da sua figura:
 * nunca sobre uma estrela nem sobre outro nome, e de preferência fora dos traços. Depois os
 * das ferramentas, se `tools`: os das principais (dois ou mais projetos, D13) aparecem sempre
 * que têm lugar; os outros, quando a constelação é apontada.
 */
export function skyNames(
  domains: readonly NamedDomain[],
  stars: readonly Target[],
  figures: readonly FigureOnScreen[],
  region: Rect,
  tools = true,
): SkyName[] {
  const at = new Map(stars.map((s) => [s.slug, s]));
  const spots: Box[] = figures.flatMap((f) =>
    f.spots.map(({ x, y }) => ({ cx: x, cy: y, w: STAR, h: STAR })),
  );
  const onStar = (b: Box) => spots.some((s) => overlaps(s, b));

  const font = tools ? NAME_FONT.domain : NAME_FONT.phoneDomain;
  const small = tools ? NAME_FONT.constellation : NAME_FONT.phoneConstellation;
  /** A figura de cada domínio, o centro dela e o tamanho do nome. */
  const wanted = domains.flatMap(({ domain, label = domain, tools: own }) => {
    const figure = figures.find((f) => f.domain === domain);
    if (!figure) return [];
    const drawn = own.flatMap((t) => at.get(t.slug) ?? []);
    const seen = figure.spots.filter(
      ({ x, y }) =>
        x > region.left &&
        x < region.right &&
        y > region.top &&
        y < region.bottom,
    );
    const middle =
      drawn.length > 2 || seen.length === 0
        ? drawn.map((s) => ({ x: s.sx, y: s.sy }))
        : seen;
    const name = tools
      ? { letters: label.length, lines: 1 }
      : wrapped(label, font);
    return {
      figure,
      others: figures.filter((f) => f !== figure).flatMap((f) => f.spots),
      x0: mean(middle.map((p) => p.x)),
      y0: mean(middle.map((p) => p.y)),
      w:
        Math.max(
          name.letters * font * EM.display,
          figure.constellation.length * small * EM.plain,
        ) +
        2 * PAD,
      h: (name.lines * font + small) * LINE + 2 * PAD,
    };
  });
  let labels = new Map<string, Box>();
  /** Põe um nome no melhor lugar livre, e diz quanto ele custa; sem lugar, `Infinity`. */
  const place = (
    { figure, others, x0, y0, w, h }: (typeof wanted)[number],
    between: number,
  ) => {
    let best: Box | null = null;
    let least = Infinity;
    for (const { dx, dy, away } of PLACES) {
      if (away >= least) break;
      const b = { cx: x0 + dx, cy: y0 + dy, w, h };
      if (!inside(b, region) || onStar(b)) continue;
      const wide = { ...b, w: w + 2 * between };
      if (
        [...labels].some(([d, l]) => d !== figure.domain && overlaps(l, wide))
      )
        continue;
      if (nearest(b, figure.spots) > nearest(b, others) + NEARER_OTHER) continue;
      let cost = away;
      for (const f of figures)
        for (const { px } of f.lines)
          if (runsUnder(px, b)) cost += f === figure ? OWN_LINE : OTHER_LINE;
      if (cost < least) {
        least = cost;
        best = b;
      }
    }
    if (best) labels.set(figure.domain, best);
    else labels.delete(figure.domain);
    return least;
  };
  const settle = (label: (typeof wanted)[number]) => {
    const cost = place(label, BETWEEN);
    if (cost < Infinity) return cost;
    // Encostado num vizinho, só onde não há outro jeito.
    return Math.min(place(label, 0) + 20, UNPLACED);
  };
  // Os maiores primeiro, que têm menos onde caber. Depois, o que ficou pior passa à frente
  // e todos se acomodam de novo: fica a disposição que custou menos no total.
  wanted.sort((a, b) => b.w * b.h - a.w * a.h);
  let kept = labels;
  let total = Infinity;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    labels = new Map();
    wanted.forEach(settle);
    const costs = wanted.map(settle);
    const sum = costs.reduce((a, c) => a + c, 0);
    if (sum < total) {
      total = sum;
      kept = labels;
    }
    const worst = costs.indexOf(Math.max(...costs));
    wanted.unshift(...wanted.splice(worst || 1, 1));
  }
  labels = kept;

  const names: SkyName[] = [];
  const add = (
    key: string,
    kind: SkyName["kind"],
    anchor: string,
    b: Box,
    shown: SkyName["shown"],
  ) => {
    const star = at.get(anchor)!;
    names.push({
      key,
      kind,
      anchor,
      dx: b.cx - star.sx,
      dy: b.cy - star.sy,
      width: b.w,
      height: b.h,
      shown,
    });
  };
  for (const { domain, tools: own } of domains) {
    const b = labels.get(domain);
    if (b) add(`domain:${domain}`, "domain", own[0].slug, b, "always");
  }
  if (!tools) return names;

  /** Os lugares em volta de uma estrela, do preferido ao último. */
  const around = (star: Target, w: number, h: number): Box[] => {
    const side = GAP + w / 2;
    const over = GAP + h / 2 - 2;
    return [
      [side, 0],
      [-side, 0],
      [0, over],
      [0, -over],
      [side - 5, over - 4],
      [side - 5, 4 - over],
      [5 - side, over - 4],
      [5 - side, 4 - over],
    ].map(([dx, dy]) => ({ cx: star.sx + dx, cy: star.sy + dy, w, h }));
  };
  const box = (name: string) => ({
    w: name.length * NAME_FONT.tool * EM.plain + 2 * PAD,
    h: NAME_FONT.tool * LINE + 2 * PAD,
  });
  const taken: Box[] = [...labels.values()];
  const free = (b: Box, others: readonly Box[]) =>
    inside(b, region) && !onStar(b) && !others.some((o) => overlaps(o, b));
  const lines = figures.flatMap((f) => f.lines);
  const choose = (candidates: readonly Box[]) => {
    const under = (b: Box) => lines.filter(({ px }) => runsUnder(px, b)).length;
    return candidates.reduce<Box | null>(
      (best, b) => (best === null || under(b) < under(best) ? b : best),
      null,
    );
  };

  const waiting: { domain: string; star: Target; name: string }[] = [];
  for (const { domain, tools: own } of domains)
    for (const { slug, role, name } of own) {
      const star = at.get(slug);
      if (!star || !name) continue;
      const { w, h } = box(name);
      const spot =
        role === "main"
          ? choose(around(star, w, h).filter((b) => free(b, taken)))
          : null;
      if (spot) {
        taken.push(spot);
        add(slug, "tool", slug, spot, "always");
      } else waiting.push({ domain, star, name });
    }
  const beside = new Map<string, Box[]>();
  for (const { domain, star, name } of waiting) {
    const { w, h } = box(name);
    const own = beside.get(domain) ?? [];
    const candidates = around(star, w, h);
    const spot = choose(
      candidates.filter((b) => free(b, [...taken, ...own])),
    );
    if (spot) {
      beside.set(domain, [...own, spot]);
      add(star.slug, "tool", star.slug, spot, "constellation");
    } else {
      const last =
        candidates.find((b) => inside(b, region) && !onStar(b)) ??
        candidates.find((b) => inside(b, region)) ??
        candidates[0];
      add(star.slug, "tool", star.slug, last, "alone");
    }
  }
  return names;
}

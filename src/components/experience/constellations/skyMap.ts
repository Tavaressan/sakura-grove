// O céu de São Paulo sobre as ferramentas: cada domínio ocupa uma constelação do sul, e cada
// ferramenta é uma estrela verdadeira dela. As posições (J2000: ascensão reta em horas e
// declinação em graus) são do Bright Star Catalogue, 5ª edição revisada; o brilho e a cor vêm
// do mesmo catálogo (scene/starCatalog.ts). Os traços são os do d3-celestial (© 2015 Olaf
// Frohn, licença BSD de 3 cláusulas em scripts/sky/LICENSE-d3-celestial.txt), sem os que saem
// do quadro. Os nomes próprios são os aprovados pela União Astronômica Internacional (IAU
// Catalog of Star Names).

export type Figure = {
  /** Nome da constelação, e o genitivo que as designações das estrelas usam. */
  constellation: string;
  genitive: string;
  /** As estrelas da figura, pela letra de Bayer: [ascensão reta (h), declinação (°)]. */
  stars: Readonly<Record<string, readonly [number, number]>>;
  /** Os traços: pares de letras. */
  lines: string;
  /** A estrela de cada ferramenta do domínio. */
  tools: Readonly<Record<string, string>>;
  /** As que têm nome próprio. */
  names?: Readonly<Record<string, string>>;
};

export const FIGURES: Readonly<Record<string, Figure>> = {
  // A quilha do navio: as linguagens sustentam o resto.
  Languages: {
    constellation: "Carina",
    genitive: "Carinae",
    stars: {
      β: [9.22, -69.72],
      ω: [10.229, -70.04],
      θ: [10.716, -64.39],
      p: [10.534, -61.69],
      q: [10.285, -61.33],
      ι: [9.285, -59.28],
      ε: [8.375, -59.51],
      χ: [7.946, -52.98],
    },
    lines: "βω ωθ θp pq qι ιε εχ",
    tools: {
      typescript: "β",
      kotlin: "ε",
      java: "ι",
      rust: "θ",
      python: "ω",
      cpp: "q",
    },
    names: { β: "Miaplacidus", ε: "Avior", ι: "Aspidiske" },
  },
  "Front end": {
    constellation: "Triangulum Australe",
    genitive: "Trianguli Australis",
    stars: {
      α: [16.811, -69.03],
      β: [15.919, -63.43],
      γ: [15.315, -68.68],
    },
    lines: "αβ βγ γα",
    tools: { nextjs: "α", react: "β", "tailwind-css": "γ" },
    names: { α: "Atria" },
  },
  "Back end": {
    constellation: "Musca",
    genitive: "Muscae",
    stars: {
      α: [12.62, -69.14],
      β: [12.771, -68.11],
      γ: [12.541, -72.13],
      δ: [13.038, -71.55],
      ε: [12.293, -67.96],
      λ: [11.76, -66.73],
    },
    lines: "λε εα αβ βδ δγ γα",
    tools: { "spring-boot": "α" },
  },
  // O Cruzeiro do Sul.
  "Data and messaging": {
    constellation: "Crux",
    genitive: "Crucis",
    stars: {
      α: [12.443, -63.1],
      β: [12.795, -59.69],
      γ: [12.519, -57.11],
      δ: [12.252, -58.75],
    },
    lines: "αγ βδ",
    tools: { postgresql: "α", pgvector: "β", flyway: "γ", rabbitmq: "δ" },
    names: { α: "Acrux", β: "Mimosa", γ: "Gacrux", δ: "Imai" },
  },
  AI: {
    constellation: "Chamaeleon",
    genitive: "Chamaeleontis",
    stars: {
      α: [8.309, -76.92],
      β: [12.306, -79.31],
      γ: [10.591, -78.61],
      δ: [10.754, -80.47],
      ε: [11.994, -78.22],
    },
    lines: "αγ γδ δβ βε εγ",
    tools: { "vertex-ai": "α", ollama: "γ" },
  },
  "Cross-platform apps": {
    constellation: "Hydrus",
    genitive: "Hydri",
    stars: {
      α: [1.98, -61.57],
      β: [0.429, -77.25],
      γ: [3.787, -74.24],
      δ: [2.362, -68.66],
      ε: [2.66, -68.27],
      η: [1.916, -67.65],
    },
    lines: "βγ γε εδ δη ηα",
    tools: { "kotlin-multiplatform": "β", ktor: "γ" },
  },
  "Embedded and hardware": {
    constellation: "Volans",
    genitive: "Volantis",
    stars: {
      α: [9.041, -66.4],
      β: [8.429, -66.14],
      γ: [7.146, -70.5],
      δ: [7.28, -67.96],
      ε: [8.132, -68.62],
    },
    lines: "αβ βε εδ δγ γε εα",
    tools: {
      esp32: "β",
      "esp-idf": "γ",
      freertos: "δ",
      mqtt: "α",
      kicad: "ε",
    },
  },
  "Cloud and delivery": {
    constellation: "Centaurus",
    genitive: "Centauri",
    stars: {
      α: [14.66, -60.84],
      β: [14.064, -60.37],
      γ: [12.692, -48.96],
      δ: [12.139, -50.72],
      ε: [13.665, -53.47],
      ζ: [13.926, -47.29],
      η: [14.592, -42.16],
      θ: [14.111, -36.37],
      κ: [14.986, -42.1],
      μ: [13.827, -42.47],
      ν: [13.825, -41.69],
      π: [11.35, -54.49],
      σ: [12.467, -50.23],
    },
    lines: "αε εβ εγ γσ σδ δπ εζ ζμ μν νθ θη ηκ",
    tools: {
      docker: "α",
      "github-actions": "β",
      "aws-iot-core": "γ",
      vercel: "ε",
    },
    names: { α: "Rigil Kentaurus", β: "Hadar" },
  },
  Content: {
    constellation: "Apus",
    genitive: "Apodis",
    stars: {
      α: [14.798, -79.04],
      β: [16.718, -77.52],
      γ: [16.558, -78.9],
      δ: [16.339, -78.7],
    },
    lines: "αδ δβ βγ",
    tools: { sanity: "α" },
  },
  // O compasso de desenho: o que mede o resto.
  Testing: {
    constellation: "Circinus",
    genitive: "Circini",
    stars: {
      α: [14.708, -64.98],
      β: [15.292, -58.8],
      γ: [15.39, -59.32],
    },
    lines: "βα αγ",
    tools: { junit: "α", jacoco: "β" },
  },
  // Em volta do polo sul celeste.
  "Agent tooling": {
    constellation: "Octans",
    genitive: "Octantis",
    stars: {
      β: [22.768, -81.38],
      δ: [14.449, -83.67],
      ν: [21.691, -77.39],
    },
    lines: "δβ βν νδ",
    tools: { deno: "ν", "github-cli": "β", "git-worktree": "δ" },
  },
};

/** A estrela de uma ferramenta, como o painel a apresenta: "Avior, ε Carinae". */
export function starOf(domain: string, slug: string): string | null {
  const figure = FIGURES[domain];
  const letter = figure?.tools[slug];
  if (!letter) return null;
  const designation = `${letter} ${figure.genitive}`;
  const name = figure.names?.[letter];
  return name ? `${name}, ${designation}` : designation;
}

/** Os traços de uma figura, em pares de letras. */
export const linesOf = (figure: Figure): readonly (readonly [string, string])[] =>
  figure.lines.split(" ").map((pair) => {
    const [a, b] = [...pair];
    return [a, b] as const;
  });

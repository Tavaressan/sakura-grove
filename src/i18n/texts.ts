// Every text of the interface, in the two languages of the site. The case studies, the
// tools and Columbina's notes have theirs in src/content.
export const LOCALES = ["en", "pt"] as const;
export type Locale = (typeof LOCALES)[number];

/** The `lang` of the pages. */
export const LANG: Record<Locale, string> = { en: "en", pt: "pt-BR" };

/** The address of a page of the site: English at the root, Portuguese under /pt. */
export const localePath = (locale: Locale, path: string) =>
  locale === "en" ? path : `/${locale}${path}`;

const en = {
  site: {
    title: "Vitor Tavares · Software engineer",
    description:
      "I build backend services, connected devices and applied AI. Software engineer in São Paulo.",
    imageAlt:
      "Vitor Tavares, software developer: a figure on a grassy rise by a lake at sunset.",
  },
  /** The link to the same page in the other language, written in that language. */
  otherLanguage: "Português",
  skip: "Skip to content",
  menu: {
    button: "Menu",
    nav: "Primary",
    arrival: "Arrival",
    grove: "The grove",
    profile: "Profile view",
    wishes: "The wishes",
    companion: "Companion",
    katawaredoki: "Katawaredoki",
    constellations: "Constellations",
    contact: "Contact",
    source: "Source",
  },
  /** The stops of the journey. */
  stops: {
    arrival: "Arrival",
    grove: "The grove",
    profile: "Profile view",
    wishes: "The wishes",
    companion: "Columbina",
    katawaredoki: "Katawaredoki",
    constellations: "Constellations",
    "night-sky": "The turning sky",
    horizon: "The Horizon",
  } as Record<string, string>,
  nextStop: {
    invitation: "Scroll to walk",
    next: (stop: string) => `Next: ${stop}`,
  },
  hero: {
    // A no-break space keeps "AI" with its adjective.
    lede: "I build backend services, connected devices and applied\u00a0AI. Software engineer in São Paulo.",
    work: "See the work",
    resume: "Résumé (PDF)",
  },
  // No-break spaces keep each phrase whole when the line wraps.
  captions: {
    grove: "Rust services, Java\u00a0APIs, ESP32\u00a0firmware.",
    profile: "Every project starts with something worth noticing.",
  },
  motion: { play: "Play motion", pause: "Pause motion" },
  loading: {
    preparing: "Preparing the grove",
    almost: "Almost there",
    progress: "Loading the scene",
    skip: "Continue without waiting",
    failed: "The scene could not load.",
    retry: "Try again",
    page: "Continue to the page",
  },
  sound: {
    name: "Sound",
    on: "On",
    off: "Off",
    ambience: "Ambience",
    effects: "Effects",
    music: "Music",
    sakamoto: "by Ryuichi Sakamoto, on YouTube",
  },
  wishes: {
    /** The number of projects in words: the list decides it, never a literal. */
    title: (n: number) =>
      `${["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven"][n] ?? n} projects`,
    invitation: {
      plain: "Pick a paper to see how it was built.",
      touch: "Tap a paper to see how it was built.",
      mouse: "Click a paper to see how it was built.",
    },
    open: "Read the case study",
    openNamed: (project: string) => `Read the case study: ${project}`,
  },
  stars: {
    invitation: {
      plain: "Each star is a tool I have used in my projects.",
      touch: "Each circled star is a tool. Tap one to see where I used it.",
      mouse: "Each circled star is a tool. Click one to see where I used it.",
    },
    usedIn: "Used in",
    alsoIn: (domain: string) => `Also in ${domain}`,
    and: " and ",
    close: "Close",
  },
  companion: {
    card: "I answer questions about Vitor’s work.",
    ask: "Ask Columbina",
    close: "Close",
    about: "Not an AI: a search over written notes.",
    noScript:
      "The search needs JavaScript. The case studies, where most of its answers come from, do not:",
    quoted: (project: string) => `From the ${project} case study:`,
    more: "Where to read more",
    caseStudy: (project: string) => `${project} case study`,
    closedSources: (n: number) => `Sources without a link (${n})`,
    reviewed: "Reviewed on",
    failed: "The notes could not be loaded. Check your connection.",
    retry: "Try again",
    loading: "Loading the notes…",
    also: "You could also ask",
    field: "Or ask in your own words",
    fieldHint: "Write a question",
    submit: "Ask",
  },
  horizon: {
    title: "If something here caught your eye, write to me.",
    contact: "Contact",
    email: "Email",
    resume: "Résumé (PDF)",
    source: "Source",
    bird: "Bird:",
    birdBy: "by Wen Yeh,",
    birdChanges:
      ", adapted: resized, smoothed, perched, with the animation trimmed.",
    music: "Music:",
    musicBy: "played by",
    musicFor: "for Musopen",
    musicLicence: "public domain",
  },
  caseStudy: {
    back: "Back to the grove",
    after: "After this case study",
    next: (project: string) => `Next project: ${project}`,
    write: "Write to me",
    summary: "Summary",
    role: "Role: ",
    technologies: "Technologies: ",
    status: "Status: ",
    glance: "At a glance",
    interpretation: "Interpretation: ",
    downloadVideo: "Download the video",
    imagesOf: (project: string) => `Images of ${project}`,
    images: "Images",
    slide: (i: number, n: number) => `${i} of ${n}`,
    showImage: (i: number, n: number) => `Show image ${i} of ${n}`,
    previous: "Previous image",
    nextImage: "Next image",
    links: "Links",
    sections: {
      context: "Context",
      objective: "Objective",
      role: "Role",
      architecture: "Architecture",
      stack: "Stack",
      decisions: "Decisions",
      implementation: "Implementation",
      results: "Results",
      limitations: "Limitations",
    },
  },
};

export type Texts = typeof en;

const pt: Texts = {
  site: {
    title: "Vitor Tavares · Engenheiro de software",
    description:
      "Desenvolvo serviços de backend, dispositivos conectados e IA aplicada. Engenheiro de software em São Paulo.",
    imageAlt:
      "Vitor Tavares, desenvolvedor de software: uma figura em uma colina gramada à beira de um lago ao pôr do sol.",
  },
  otherLanguage: "English",
  skip: "Pular para o conteúdo",
  menu: {
    button: "Menu",
    nav: "Principal",
    arrival: "Chegada",
    grove: "O bosque",
    profile: "De perfil",
    wishes: "Os desejos",
    companion: "Companheira",
    katawaredoki: "Katawaredoki",
    constellations: "Constelações",
    contact: "Contato",
    source: "Código-fonte",
  },
  stops: {
    arrival: "Chegada",
    grove: "O bosque",
    profile: "De perfil",
    wishes: "Os desejos",
    companion: "Columbina",
    katawaredoki: "Katawaredoki",
    constellations: "Constelações",
    "night-sky": "O céu que gira",
    horizon: "O horizonte",
  },
  nextStop: {
    invitation: "Role para caminhar",
    next: (stop) => `A seguir: ${stop}`,
  },
  hero: {
    lede: "Desenvolvo serviços de backend, dispositivos conectados e IA\u00a0aplicada. Engenheiro de software em São Paulo.",
    work: "Ver os projetos",
    resume: "Currículo (PDF)",
  },
  captions: {
    grove:
      "Serviços em Rust, APIs\u00a0em\u00a0Java, firmware\u00a0para\u00a0ESP32.",
    profile: "Todo projeto começa com algo que vale a pena notar.",
  },
  motion: { play: "Retomar movimento", pause: "Pausar movimento" },
  loading: {
    preparing: "Preparando o bosque",
    almost: "Quase lá",
    progress: "Carregando a cena",
    skip: "Continuar sem esperar",
    failed: "Não foi possível carregar a cena.",
    retry: "Tentar de novo",
    page: "Continuar para a página",
  },
  sound: {
    name: "Som",
    on: "Ligado",
    off: "Desligado",
    ambience: "Ambiente",
    effects: "Efeitos",
    music: "Música",
    sakamoto: "de Ryuichi Sakamoto, no YouTube",
  },
  wishes: {
    title: (n) =>
      n === 1
        ? "Um projeto"
        : `${["Nenhum", "Um", "Dois", "Três", "Quatro", "Cinco", "Seis", "Sete"][n] ?? n} projetos`,
    invitation: {
      plain: "Escolha um papel para ver como foi feito.",
      touch: "Toque em um papel para ver como foi feito.",
      mouse: "Clique em um papel para ver como foi feito.",
    },
    open: "Ler o estudo de caso",
    openNamed: (project) => `Ler o estudo de caso: ${project}`,
  },
  stars: {
    invitation: {
      plain: "Cada estrela é uma ferramenta que usei nos meus projetos.",
      touch:
        "Cada estrela com um anel é uma ferramenta. Toque em uma para ver onde a usei.",
      mouse:
        "Cada estrela com um anel é uma ferramenta. Clique em uma para ver onde a usei.",
    },
    usedIn: "Usada em",
    alsoIn: (domain) => `Também em ${domain}`,
    and: " e ",
    close: "Fechar",
  },
  companion: {
    card: "Respondo perguntas sobre o trabalho do Vitor.",
    ask: "Pergunte à Columbina",
    close: "Fechar",
    about: "Não é uma IA: é uma busca em notas escritas.",
    noScript:
      "A busca precisa de JavaScript. Os estudos de caso, de onde vem a maior parte das respostas, não:",
    quoted: (project) => `Do estudo de caso ${project}:`,
    more: "Onde ler mais",
    caseStudy: (project) => `Estudo de caso ${project}`,
    closedSources: (n) => `Fontes sem link (${n})`,
    reviewed: "Revisado em",
    failed: "Não foi possível carregar as notas. Verifique sua conexão.",
    retry: "Tentar de novo",
    loading: "Carregando as notas…",
    also: "Você também pode perguntar",
    field: "Ou pergunte com suas palavras",
    fieldHint: "Escreva uma pergunta",
    submit: "Perguntar",
  },
  horizon: {
    title: "Se algo aqui chamou sua atenção, escreva para mim.",
    contact: "Contato",
    email: "E-mail",
    resume: "Currículo (PDF)",
    source: "Código-fonte",
    bird: "Pássaro:",
    birdBy: "de Wen Yeh,",
    birdChanges:
      ", adaptado: redimensionado, suavizado, pousado no galho e com a animação cortada.",
    music: "Música:",
    musicBy: "interpretada por",
    musicFor: "para o Musopen",
    musicLicence: "domínio público",
  },
  caseStudy: {
    back: "Voltar ao bosque",
    after: "Depois deste estudo de caso",
    next: (project) => `Próximo projeto: ${project}`,
    write: "Escreva para mim",
    summary: "Resumo",
    role: "Papel: ",
    technologies: "Tecnologias: ",
    status: "Situação: ",
    glance: "Em resumo",
    interpretation: "Interpretação: ",
    downloadVideo: "Baixar o vídeo",
    imagesOf: (project) => `Imagens de ${project}`,
    images: "Imagens",
    slide: (i, n) => `${i} de ${n}`,
    showImage: (i, n) => `Mostrar imagem ${i} de ${n}`,
    previous: "Imagem anterior",
    nextImage: "Próxima imagem",
    links: "Links",
    sections: {
      context: "Contexto",
      objective: "Objetivo",
      role: "Papel",
      architecture: "Arquitetura",
      stack: "Tecnologias",
      decisions: "Decisões",
      implementation: "Implementação",
      results: "Resultados",
      limitations: "Limitações",
    },
  },
};

export const TEXTS: Record<Locale, Texts> = { en, pt };

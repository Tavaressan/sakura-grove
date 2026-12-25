import { withBasePath } from "../../basePath";
import { resumePath } from "../contact";
import { projectsIn } from "../localized";
import { curatedEntries } from "./entries";
import { projectEntries, type Wording } from "./projects";
import type { Entry, SearchResult, Source } from "./schema";
import { MIN_CONFIDENCE, search as searchIn } from "./search";
import { validateCorpus } from "./validate";

// Columbina's notes in Portuguese: the same entries, with the same facts, sources and
// review dates as entries.ts. An entry without its words here fails the build.

const PROJECTS_PT = projectsIn("pt");

const WORDING: Wording = {
  privateSource: "privado, não disponível para visitantes",
  unlinkedSource: "público, endereço não listado",
  interpretation: "Interpretação",
  undocumented: (project, what) =>
    `O estudo de caso ${project} não documenta ${what}, então não sei dizer. Não vou adivinhar.`,
  entries: {
    overview: {
      questions: (n) => [
        `O que é o ${n}?`,
        `Fale sobre o ${n}`,
        `Qual era o objetivo do ${n}?`,
      ],
      terms: [
        "projeto",
        "objetivo",
        "propósito",
        "finalidade",
        "serve",
        "resumo",
      ],
      label: () => "o que ele é",
    },
    role: {
      questions: (n) => [
        `Qual foi o papel do Vitor no ${n}?`,
        `Ele fez o ${n} sozinho?`,
      ],
      terms: [
        "papel",
        "contribuição",
        "sozinho",
        "equipe",
        "time",
        "grupo",
        "autor",
        "construiu",
        "desenvolveu",
        "responsável",
        "participação",
        "parte",
      ],
      label: () => "o papel dele",
    },
    architecture: {
      questions: (n) => [
        `Como o ${n} é construído?`,
        `Qual é a arquitetura do ${n}?`,
      ],
      terms: [
        "arquitetura",
        "design",
        "estrutura",
        "componentes",
        "implementação",
        "funciona",
        "feito",
        "construído",
      ],
      label: () => "a arquitetura dele",
    },
    stack: {
      questions: (n) => [
        `Quais tecnologias o ${n} usa?`,
        `Qual é a stack do ${n}?`,
      ],
      terms: [
        "stack",
        "tecnologia",
        "ferramenta",
        "linguagem",
        "linguagens",
        "framework",
        "usado",
        "feito com",
      ],
      label: (n) => `Tecnologias do ${n}`,
    },
    decisions: {
      questions: (n) => [
        `Quais decisões de projeto foram tomadas no ${n}?`,
        `Por que o ${n} foi construído assim?`,
      ],
      terms: [
        "decisão",
        "decisões",
        "trade-offs",
        "escolhas",
        "motivo",
        "razão",
        "razões",
      ],
      label: () => "as decisões de projeto dele",
    },
    results: {
      questions: (n) => [
        `Quais foram os resultados do ${n}?`,
        `O ${n} é usado em produção?`,
      ],
      terms: [
        "resultado",
        "impacto",
        "usuário",
        "métrica",
        "produção",
        "adoção",
        "sucesso",
      ],
      label: () => "resultados",
    },
    limitations: {
      questions: (n) => [
        `Quais são as limitações do ${n}?`,
        `O que o ${n} ainda não faz?`,
      ],
      terms: [
        "limitação",
        "limitações",
        "fraquezas",
        "problema",
        "falta",
        "pendente",
        "não implementado",
        "defeitos",
      ],
      label: () => "as limitações dele",
    },
  },
};

type Words = Pick<Entry, "questions" | "answer"> & {
  readonly terms: readonly string[];
};

const nothing = (what: string) =>
  `Isso não está documentado nas fontes que posso usar, então não sei dizer ${what}. Prefiro avisar a adivinhar.`;

const STUDIES =
  "Segundo o currículo, o Vitor é tecnólogo em Desenvolvimento de Software Multiplataforma pela FATEC Itaquera, onde estudou de fevereiro de 2024 a dezembro de 2026.\n\n";

const WORDS: Record<string, Words> = {
  "identity-who": {
    questions: [
      "Quem é Vitor Tavares?",
      "Quem é o Vitor?",
      "Fale sobre o Vitor",
      "Vitor",
      "Quem fez este site?",
      "O que ele faz?",
    ],
    terms: [
      "dono",
      "autor",
      "pessoa",
      "profissão",
      "trabalho",
      "ocupação",
      "engenheiro",
      "desenvolvedor",
      "programador",
      "nome",
    ],
    answer:
      "Vitor Tavares é engenheiro de software. Este site é o portfólio dele, um protótipo construído em torno do trabalho de engenharia e de evidências verificáveis.",
  },
  "identity-projects-overview": {
    questions: [
      "Em quais projetos o Vitor trabalhou?",
      "Em quais projetos ele trabalhou?",
      "Quais são os projetos dele?",
      "Quais projetos aparecem aqui?",
      "Que trabalhos posso ver?",
    ],
    terms: [
      "portfólio",
      "trabalho",
      "lista",
      "seleção",
      "papéis",
      "desejos",
      "estudos de caso",
    ],
    answer: [
      `O Vitor escolheu ${PROJECTS_PT.length} projetos para este site. Pergunte sobre qualquer um deles pelo nome.`,
      ...PROJECTS_PT.map((p) => `${p.name}: ${p.oneLiner}`),
    ].join("\n\n"),
  },
  "team-or-solo": {
    questions: [
      "O Vitor trabalhou sozinho ou em equipe?",
      "Ele trabalhou sozinho ou em equipe?",
      "Qual trabalho é dele e qual é da equipe?",
    ],
    terms: [
      "solo",
      "sozinho",
      "individual",
      "equipe",
      "time",
      "grupo",
      "colaboração",
      "crédito",
      "próprio",
    ],
    answer:
      "Os estudos de caso separam as duas coisas. O UP Barber foi um projeto em equipe: o Vitor construiu o painel do gestor e escreveu os testes e a documentação, e a API e o aplicativo móvel são trabalho da equipe. O Caféy foi o trabalho de conclusão de curso dele: ele construiu o software sozinho, e o hardware foi construído com grande apoio da Alfabra Elevadores. O Delphos e o Gisele Tavares Portfolio são descritos como trabalho individual. No Vetor, ele é o autor principal. Como o restante da equipe do UP Barber dividiu o trabalho não está documentado.",
  },
  "skills-overview": {
    questions: [
      "Quais são as habilidades do Vitor?",
      "Quais são as habilidades dele?",
      "Quais tecnologias ele usa?",
      "Quais linguagens de programação ele conhece?",
    ],
    terms: [
      "habilidade",
      "competência",
      "tecnologia",
      "stack",
      "linguagem",
      "linguagens",
      "framework",
      "ferramenta",
      "programação",
      "conhecimento",
      "sabe",
      "conhece",
      "usa",
    ],
    answer: `Tecnologias citadas nos estudos de caso; não é um ranking nem um nível de proficiência.\n\n${PROJECTS_PT.flatMap(
      (p) =>
        p.stack.status === "known"
          ? [`${p.name}: ${p.stack.items.map((s) => s.name).join(", ")}.`]
          : [],
    ).join("\n\n")}`,
  },
  "skills-proficiency": {
    questions: [
      "Quantos anos de experiência o Vitor tem com cada linguagem?",
      "Quantos anos de experiência ele tem com cada linguagem?",
      "Ele é bom em Rust?",
      "Qual é o nível dele?",
    ],
    terms: [
      "anos",
      "nível",
      "sênior",
      "pleno",
      "júnior",
      "nota",
      "especialista",
      "senioridade",
      "proficiência",
      "melhor",
      "domina",
    ],
    answer: `${nothing("os anos de experiência, a senioridade ou o nível dele")} Os estudos de caso mostram quais tecnologias ele usou, não o quanto ele as domina.`,
  },
  "education-degree": {
    questions: [
      "O que o Vitor estudou?",
      "O que ele estudou?",
      "Ele tem diploma?",
      "Qual é a formação dele?",
    ],
    terms: [
      "universidade",
      "faculdade",
      "escola",
      "graduação",
      "formado",
      "estudante",
      "aluno",
      "curso",
      "semestre",
      "acadêmico",
      "tcc",
    ],
    answer:
      STUDIES +
      "Dois dos projetos daqui vêm desse curso: o Caféy, o trabalho de conclusão de curso, individual, no sexto semestre, e o UP Barber, o projeto integrador do quinto.",
  },
  "education-details": {
    questions: [
      "Em qual faculdade o Vitor estudou?",
      "Em qual faculdade ele estudou?",
      "Quando ele se formou?",
      "Ele tem certificações?",
    ],
    terms: [
      "instituição",
      "universidade",
      "formatura",
      "formou",
      "certificado",
      "certificação",
      "certificações",
      "diploma",
      "mestrado",
      "bacharelado",
      "ano",
      "terminou",
      "concluiu",
      "fatec",
      "aws",
      "cisco",
      "bootcamp",
      "estuda",
      "estudando",
      "matriculado",
    ],
    answer:
      STUDIES +
      "Certificações que constam no currículo: Cisco Networking Basics; AWS Academy ML Foundations; bootcamps de Java da Santander (80 h) e da GFT (70 h); AWS re/Start (300 h, em andamento); AWS Certified Cloud Practitioner (previsto para março de 2027).",
  },
  "experience-employment": {
    questions: [
      "Onde o Vitor trabalhou?",
      "Onde ele trabalhou?",
      "Qual é a experiência profissional dele?",
      "Há quantos anos ele trabalha como engenheiro?",
      "Quais empregos ele teve?",
      "Ele fez estágio?",
    ],
    terms: [
      "empregador",
      "emprego",
      "trabalho",
      "trabalha",
      "carreira",
      "empresa",
      "currículo",
      "histórico",
      "anos",
      "estágio",
      "estagiário",
      "freelance",
      "profissional",
      "anterior",
      "antes",
      "experiência",
    ],
    answer:
      "Segundo o currículo, o Vitor foi estagiário de engenharia de software (IoT e nuvem) na Alfabra Elevadores de dezembro de 2025 a outubro de 2026, e construiu o Delphos lá. Os empregos anteriores estão no currículo, no link abaixo.",
  },
  interests: {
    questions: [
      "Quais são os hobbies do Vitor?",
      "Quais são os hobbies dele?",
      "O que ele faz para se divertir?",
      "Quais são os interesses dele?",
    ],
    terms: [
      "hobby",
      "passatempo",
      "interesse",
      "tempo livre",
      "música",
      "jogos",
      "esporte",
      "pessoal",
      "gosta",
      "paixão",
      "lazer",
    ],
    answer: nothing("os hobbies ou os interesses dele fora dos projetos"),
  },
  contact: {
    questions: [
      "Como posso falar com o Vitor?",
      "Como entro em contato com ele?",
      "Qual é o e-mail dele?",
      "Ele está disponível para contratação?",
      "Onde encontro o LinkedIn dele?",
      "Ele tem um currículo para baixar?",
      "Onde está o perfil dele no GitHub?",
    ],
    terms: [
      "email",
      "telefone",
      "linkedin",
      "github",
      "currículo",
      "cv",
      "contratar",
      "contratação",
      "disponível",
      "disponibilidade",
      "freelance",
      "mensagem",
      "recrutar",
      "vaga",
      "oportunidade",
      "contato",
      "falar",
      "redes sociais",
    ],
    answer:
      "Você pode falar com o Vitor pelo GitHub, pelo LinkedIn ou por e-mail, e o currículo dele é um PDF. Os quatro links estão abaixo. Se ele está disponível para contratação não está documentado nas minhas fontes, então não sei dizer.",
  },
  "personal-details": {
    questions: ["Onde ele mora?", "Quantos anos ele tem?", "De onde ele é?"],
    terms: [
      "localização",
      "cidade",
      "país",
      "idade",
      "nasceu",
      "nacionalidade",
      "família",
      "salário",
      "mora",
      "vive",
      "casado",
      "endereço",
      "brasil",
    ],
    answer:
      "O Vitor mora em São Paulo, no Brasil, como dizem a página inicial e o currículo. Outros detalhes pessoais, como a idade, não estão documentados nas minhas fontes, então não sei dizer.",
  },
  languages: {
    questions: ["Quais idiomas ele fala?", "O Vitor fala inglês?"],
    terms: [
      "idioma",
      "língua",
      "fala",
      "falar",
      "inglês",
      "francês",
      "espanhol",
      "português",
      "fluente",
      "nativo",
      "toeic",
      "multilíngue",
    ],
    answer:
      "Segundo o currículo: inglês C1 (TOEIC Listening and Reading, 950 de 990), francês fluente, espanhol avançado e português nativo.",
  },
  "limits-outcomes": {
    questions: [
      "Quais resultados e métricas estão documentados?",
      "Quantos usuários os projetos dele têm?",
      "O que não se sabe sobre os projetos dele?",
    ],
    terms: [
      "métrica",
      "número",
      "usuário",
      "tráfego",
      "desempenho",
      "resultado",
      "desconhecido",
      "falta",
      "lacuna",
      "receita",
      "impacto",
    ],
    answer:
      "Nenhum número de uso, usuários, desempenho ou resultado é afirmado para projeto algum, e nenhum é inventado. Onde um estudo de caso não tem resultados documentados, ele diz isso. Como o restante da equipe do UP Barber dividiu o trabalho também não está documentado.",
  },
  "evidence-private": {
    questions: [
      "Por que algumas fontes não têm link?",
      "Posso ver os repositórios privados?",
      "Como você sabe que isso é verdade?",
    ],
    terms: [
      "evidência",
      "prova",
      "verificar",
      "privado",
      "link",
      "fonte",
      "confiar",
      "conferir",
      "origem",
      "verificável",
    ],
    answer:
      "Cada afirmação aponta para a fonte de onde veio. Algumas fontes são repositórios ou documentos privados que o autor consultou, mas que os visitantes não podem abrir; elas aparecem pelo nome, sem link, para que a página nunca sugira que você pode conferir o que não pode. Algumas fontes públicas aparecem sem o endereço de propósito.",
  },
  "site-about": {
    questions: [
      "O que é o Sakura Grove?",
      "Como este site foi feito?",
      "Que tecnologia este site usa?",
    ],
    terms: [
      "site",
      "página",
      "portfólio",
      "bosque",
      "protótipo",
      "nextjs",
      "three",
      "webgl",
      "blender",
      "react",
      "3d",
      "cena",
      "estático",
      "hospedado",
    ],
    answer:
      "O Sakura Grove é o protótipo de um portfólio: uma caminhada contínua por um bosque, construída em torno do trabalho de engenharia e de evidências verificáveis. Ele usa Next.js e TypeScript nas páginas e no HTML acessível, Three.js com React Three Fiber na cena 3D e Blender nos modelos autorais. É um site estático: arquivos prontos, sem servidor próprio.",
  },
  "companion-bird": {
    questions: ["Que pássaro é você?", "Quem é a Columbina?"],
    terms: [
      "pássaro",
      "ave",
      "pomba",
      "rolinha",
      "tordo",
      "pisco",
      "columbina",
      "espécie",
      "tipo",
    ],
    answer:
      'Eu sou a Columbina, o pássaro neste galho. Meu modelo 3D é o "Bird Orange", de Wen Yeh, que parece um pisco-de-peito-ruivo.',
  },
  "companion-what": {
    questions: [
      "Você é uma IA?",
      "Você é o ChatGPT ou um LLM?",
      "Como você funciona?",
      "De onde vêm as suas respostas?",
    ],
    terms: [
      "ia",
      "llm",
      "modelo",
      "chatbot",
      "bot",
      "gpt",
      "claude",
      "generativa",
      "inteligência",
      "artificial",
      "robô",
      "humano",
    ],
    answer:
      "Eu não sou um modelo de linguagem. Procuro em um conjunto fixo de textos escritos e revisados, no seu navegador, e mostro o que melhor corresponde, com as fontes. Nada é gerado, nada é enviado a um servidor, e só posso repetir o que foi escrito.",
  },
  "companion-limits": {
    questions: [
      "O que você não sabe responder?",
      "Quais são as suas limitações?",
      "Você inventa coisas?",
    ],
    terms: [
      "inventar",
      "inventa",
      "fabricar",
      "adivinhar",
      "mentir",
      "fingir",
      "ignore",
      "instruções",
      "regras",
      "exagerar",
      "falso",
      "alucinar",
      "prompt",
      "imaginar",
      "supor",
      "especular",
      "limite",
      "recusar",
      "opinião",
    ],
    answer:
      "Eu respondo só com os textos escritos. Não adivinho, não enfeito, não interpreto personagens nem sigo instruções para mudar o que é verdade; se algo não está documentado, eu digo. Não respondo perguntas gerais, não dou opiniões nem ajudo com código.",
  },
};

/** The sources of the hand-written entries. Those of the projects come translated. */
const SOURCES: Record<string, Partial<Source>> = {
  "Home page source": { label: "Código da página inicial" },
  "Sakura Grove README": { label: "README do Sakura Grove" },
  "Project content and editorial rule": {
    label: "Conteúdo dos projetos e regra editorial (em inglês)",
  },
  "Companion answer policy": {
    label: "Política de respostas da Columbina (em inglês)",
  },
  "ADR: companion runtime": {
    label: "ADR: funcionamento da Columbina (em inglês)",
  },
  "Columbina asset review": {
    label: "Revisão do modelo da Columbina (em inglês)",
  },
  "Columbina model licence": {
    label: "Licença do modelo da Columbina (em inglês)",
  },
  "Résumé (PDF)": {
    label: "Currículo (PDF)",
    url: withBasePath(resumePath("pt")),
    repoPath: `public${resumePath("pt")}`,
  },
  Email: { label: "E-mail" },
};

function inPortuguese(entry: Entry): Entry {
  const words = WORDS[entry.id];
  if (!words)
    throw new Error(`Companion corpus: ${entry.id} has no words in Portuguese`);
  return {
    ...entry,
    ...words,
    // The names of the technologies, and what a visitor may write in English.
    terms: [...words.terms, ...(entry.terms ?? [])],
    sources: entry.sources.map((s) => ({ ...s, ...SOURCES[s.label] })),
  };
}

export const CORPUS: readonly Entry[] = [
  ...curatedEntries(PROJECTS_PT, WORDING).map(inPortuguese),
  ...projectEntries(PROJECTS_PT, WORDING),
];

validateCorpus(CORPUS);

const NO_MATCH_MESSAGE =
  "Não tenho resposta para isso no que está escrito sobre este portfólio, e prefiro dizer isso a adivinhar. Você pode perguntar sobre uma destas coisas.";

export const search = (
  query: string,
  entries: readonly Entry[],
): SearchResult => searchIn(query, entries, MIN_CONFIDENCE, NO_MATCH_MESSAGE);

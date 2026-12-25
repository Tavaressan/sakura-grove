import { withBasePath } from "../../basePath";
import { CONTACT, contactLinks } from "../contact";
import type { Project } from "../projects/schema";
import { REVIEWED_ON, toSource, type Wording } from "./projects";
import type { Entry, Source } from "./schema";

// Hand-written entries. Allowed sources: what is published on main (the home
// page, the README, docs/ and the project case studies). A gap is written down
// as an "unknown" entry with the answer the visitor will see, never left empty.

// O repositório é privado: o visitante vê o nome da fonte, sem link.
const repoFile = (path: string, label: string): Source => ({
  label,
  access: "private",
  repoPath: path,
});

const HOME = repoFile("src/app/Home.tsx", "Home page source");
const README = repoFile("README.md", "Sakura Grove README");
const CONTENT_RULES = repoFile("docs/design/PROJECT_CONTENT.md", "Project content and editorial rule");
const POLICY = repoFile("docs/design/COMPANION_ANSWER_POLICY.md", "Companion answer policy");
const ADR = repoFile("docs/implementation/ADR-0001-companion-runtime.md", "ADR: companion runtime");
const RESUME: Source = {
  label: "Résumé (PDF)",
  access: "public",
  url: withBasePath(CONTACT.resumePath),
  repoPath: `public${CONTACT.resumePath}`,
};
const BIRD_REVIEW = repoFile("docs/review/m03/companion/REVIEW.md", "Columbina asset review");
const BIRD_LICENSE: Source = {
  label: "Columbina model licence",
  access: "public",
  url: withBasePath("/models/companion/LICENSE.md"),
  repoPath: "public/models/companion/LICENSE.md",
};

const base = { reviewedOn: REVIEWED_ON } as const;
// Entries changed after the owner's answers to the review of #178.
const reviewed = { reviewedOn: "2026-12-23" } as const;

const nothing = (what: string) =>
  `That is not documented in the sources I am allowed to use, so I cannot say ${what}. I would rather tell you that than guess. `;

export function curatedEntries(
  projects: readonly Project[],
  wording?: Wording,
): Entry[] {
  const all = projects.map((p) => p.slug);
  const evidenceOf = (slug: string, ...ids: string[]): Source[] => {
    const p = projects.find((x) => x.slug === slug);
    return (p?.evidence ?? []).filter((e) => ids.includes(e.id)).map((e) => toSource(e, wording));
  };

  const stackLines = projects
    .map((p) =>
      p.stack.status === "known"
        ? `${p.name}: ${p.stack.items.map((s) => s.name).join(", ")}.`
        : "",
    )
    .filter(Boolean);
  const stackNames = projects.flatMap((p) =>
    p.stack.status === "known" ? p.stack.items.map((s) => s.name) : [],
  );
  const stackSources = projects.flatMap((p) =>
    p.stack.status === "known"
      ? p.evidence
          .filter((e) => p.stack.status === "known" && p.stack.items.some((s) => s.evidence.includes(e.id)))
          .map((e) => toSource(e, wording))
      : [],
  );

  return [
    {
      ...base,
      id: "identity-who",
      topic: "identity",
      questions: ["Who is Vitor Tavares?", "Who is Vitor?", "Tell me about Vitor", "Vitor", "Who made this site?", "What does he do?"],
      terms: ["owner", "author", "person", "profession", "job", "occupation", "engineer", "developer", "name"],
      state: "known",
      basis: "fact",
      answer:
        "Vitor Tavares is a software engineer. This site is his portfolio, a prototype built around his engineering work and verifiable evidence.",
      sources: [HOME, README],
    },
    {
      ...base,
      id: "identity-projects-overview",
      topic: "projects",
      questions: ["What projects has Vitor worked on?", "What projects has he worked on?", "What are his projects?", "Which projects are shown here?", "What work can I see?"],
      terms: ["portfolio", "work", "list", "selection", "papers", "wishes", "case studies"],
      state: "known",
      basis: "fact",
      answer: [
        `Vitor chose ${projects.length} projects for this site. Ask about any of them by name.`,
        ...projects.map((p) => `${p.name}: ${p.oneLiner}`),
      ].join("\n\n"),
      sources: [CONTENT_RULES],
      projects: all,
    },
    {
      ...reviewed,
      id: "team-or-solo",
      topic: "experience",
      questions: ["Did Vitor work alone or in a team?", "Did he work alone or in a team?", "Which work is his own and which is team work?"],
      terms: ["solo", "alone", "individual", "team", "collaboration", "credit", "own", "teamwork"],
      state: "known",
      basis: "fact",
      answer:
        "The case studies keep the two apart. UP Barber was a team project: Vitor built the manager dashboard and wrote the tests and the documentation, and the API and the mobile app are the team's work. Caféy was his capstone: he built the software on his own, and the hardware was built with major support from Alfabra Elevadores. Delphos and the Gisele Tavares Portfolio are described as built on his own. For Vetor he is the main author. How the rest of the UP Barber team divided the work is not documented.",
      sources: [
        ...evidenceOf("up-barber", "dash-contributors", "back-commits"),
        ...evidenceOf("vetor", "contributors"),
        ...evidenceOf("cafey", "readme", "owner-credit"),
        ...evidenceOf("delphos", "repo"),
        ...evidenceOf("portfolio-gisele", "repo"),
      ],
      projects: all,
    },
    {
      ...base,
      id: "skills-overview",
      topic: "skills",
      questions: ["What are Vitor's skills?", "What are his skills?", "Which technologies does he use?", "What languages does he know?"],
      terms: ["skills", "technologies", "stack", "languages", "frameworks", "tools", "expertise", "proficiency", "programming", ...stackNames],
      state: "known",
      basis: "fact",
      answer: `Technologies named in the project case studies, not a ranking or a level of proficiency.\n\n${stackLines.join("\n\n")}`,
      sources: stackSources,
      projects: all,
    },
    {
      ...base,
      id: "skills-proficiency",
      topic: "skills",
      questions: ["How many years of experience does Vitor have with each language?", "How many years of experience does he have with each language?", "How good is he at Rust?", "What is his skill level?"],
      terms: ["years", "level", "senior", "junior", "rating", "expert", "seniority", "proficiency", "best"],
      state: "unknown",
      basis: "fact",
      answer:
        nothing("his years of experience, seniority or skill level") +
        "The case studies show which technologies he used, not how well he knows them.",
      sources: [],
    },
    {
      reviewedOn: "2026-12-24",
      id: "education-degree",
      topic: "education",
      questions: ["What did Vitor study?", "What did he study?", "Does he have a degree?", "What is his education?"],
      terms: ["university", "college", "school", "degree", "studied", "student", "graduate", "course", "semester", "academic"],
      state: "known",
      basis: "fact",
      answer:
        "According to his résumé, Vitor has an Associate Degree in Multiplatform Software Development from FATEC Itaquera, where he studied from February 2024 to December 2026.\n\n" +
        "Two of the projects here come from that course: Caféy, his individual capstone project in the sixth semester, and UP Barber, the integrative project of the fifth.",
      sources: [RESUME, ...evidenceOf("cafey", "readme"), ...evidenceOf("up-barber", "back-readme")],
      projects: ["cafey", "up-barber"],
    },
    {
      reviewedOn: "2026-12-24",
      id: "education-details",
      topic: "education",
      questions: ["Which university did Vitor attend?", "Which university did he attend?", "When did he graduate?", "Does he have any certifications?"],
      terms: ["institution", "graduation", "graduated", "certificate", "certifications", "diploma", "gpa", "masters", "bachelor", "year", "finished", "completed", "fatec", "aws", "cisco", "bootcamp", "certified", "study", "studies", "studying", "enrolled"],
      state: "known",
      basis: "fact",
      answer:
        "According to his résumé, Vitor has an Associate Degree in Multiplatform Software Development from FATEC Itaquera, where he studied from February 2024 to December 2026.\n\n" +
        "Certifications listed there: Cisco Networking Basics; AWS Academy ML Foundations; Java bootcamps by Santander (80 h) and GFT (70 h); AWS re/Start (300 h, in progress); AWS Certified Cloud Practitioner (expected March 2027).",
      sources: [RESUME],
    },
    {
      ...base,
      id: "experience-employment",
      topic: "experience",
      questions: ["Where has Vitor worked?", "Where has he worked?", "What is his professional experience?", "How many years has he worked as an engineer?", "What jobs has he had?", "Has he had an internship?"],
      terms: ["employer", "employment", "job", "jobs", "career", "company", "companies", "resume", "cv", "history", "years", "internship", "intern", "freelance", "professional", "work", "worked", "previous", "earlier", "before", "experience"],
      state: "known",
      basis: "fact",
      answer:
        "According to his résumé, Vitor worked as a software engineering intern (IoT and cloud) at Alfabra Elevadores from December 2025 to October 2026, and built Delphos there. His earlier jobs are listed in the résumé, linked below.",
      sources: [RESUME],
      projects: ["delphos"],
    },
    {
      ...base,
      id: "interests",
      topic: "interests",
      questions: ["What are Vitor's hobbies?", "What are his hobbies?", "What does he do for fun?", "What are his interests?"],
      terms: ["hobby", "hobbies", "interests", "free", "time", "music", "games", "sports", "personal", "likes", "passion"],
      state: "unknown",
      basis: "fact",
      answer: nothing("his hobbies or interests outside the projects"),
      sources: [],
    },
    {
      ...base,
      id: "contact",
      topic: "contact",
      questions: ["How can I contact Vitor?", "How can I contact him?", "What is his email?", "Is he available for hire?", "Where can I find his LinkedIn?", "Does he have a resume I can download?", "Where is his GitHub profile?"],
      terms: ["email", "mail", "phone", "linkedin", "github", "resume", "cv", "hire", "hiring", "available", "availability", "freelance", "reach", "message", "recruit", "job", "opportunity", "contact", "social"],
      state: "known",
      basis: "fact",
      answer:
        "You can reach Vitor on GitHub, on LinkedIn or by email, and his résumé is a PDF. All four links are below. Whether he is available for hire is not documented in my sources, so I cannot say.",
      sources: contactLinks().map(
        (l): Source => ({ label: l.label, access: "public", url: l.href }),
      ),
    },
    {
      ...reviewed,
      id: "personal-details",
      topic: "identity",
      questions: ["Where does he live?", "How old is he?", "Where is he based?"],
      terms: ["location", "city", "country", "age", "born", "nationality", "family", "salary", "live", "from", "lives", "married", "address", "based", "brazil"],
      state: "known",
      basis: "fact",
      answer:
        "Vitor is based in São Paulo, Brazil, as the home page and his résumé say. Other personal details, such as his age, are not documented in my sources, so I cannot say.",
      sources: [HOME, RESUME],
    },
    {
      ...reviewed,
      id: "languages",
      topic: "identity",
      questions: ["What languages does he speak?", "Does Vitor speak English?"],
      terms: ["languages", "spoken", "speak", "speaks", "english", "french", "spanish", "portuguese", "fluent", "native", "toeic", "multilingual"],
      state: "known",
      basis: "fact",
      answer:
        "According to his résumé: English at C1 (TOEIC Listening and Reading 950 of 990), French fluent, Spanish advanced and Portuguese native.",
      sources: [RESUME],
    },
    {
      ...base,
      id: "limits-outcomes",
      topic: "limitations",
      questions: ["Which results and metrics are documented?", "How many users do his projects have?", "What is not known about his projects?"],
      terms: ["metrics", "numbers", "users", "traffic", "performance", "outcomes", "unknown", "missing", "known", "gaps", "claims", "figures", "revenue", "impact"],
      state: "known",
      basis: "fact",
      answer:
        "No usage, user, performance or outcome figures are claimed for any project, and none are invented. Where a case study has no documented results, it says so. How the rest of the UP Barber team divided the work is also not documented.",
      sources: [CONTENT_RULES],
    },
    {
      ...base,
      id: "evidence-private",
      topic: "evidence",
      questions: ["Why are some sources not linked?", "Can I check the private repositories?", "How do you know this is true?"],
      terms: ["evidence", "proof", "verify", "private", "link", "links", "sources", "trust", "check", "provenance", "claims", "verifiable"],
      state: "known",
      basis: "fact",
      answer:
        "Each statement points to the source it came from. Some sources are private repositories or documents that the author consulted but visitors cannot open; they are shown by name without a link, so the page never suggests you can check what you cannot. A few public sources are listed without their address on purpose.",
      sources: [CONTENT_RULES],
    },
    {
      ...base,
      id: "site-about",
      topic: "site",
      questions: ["What is Sakura Grove?", "How was this site built?", "What technology powers this site?"],
      terms: ["site", "website", "portfolio", "grove", "prototype", "nextjs", "three", "webgl", "blender", "react", "3d", "scene", "static", "github pages", "hosted"],
      state: "known",
      basis: "fact",
      answer:
        "Sakura Grove is the prototype of a portfolio: a continuous journey through a grove, built around engineering work and verifiable evidence. It uses Next.js and TypeScript for the pages and accessible HTML, Three.js with React Three Fiber for the 3D scene, and Blender for authored assets. It is a static export: ready-made files, with no server of its own.",
      sources: [README, HOME],
    },
    {
      ...reviewed,
      id: "companion-bird",
      topic: "companion",
      questions: ["What kind of bird are you?", "Who is Columbina?"],
      terms: ["bird", "dove", "robin", "rolinha", "columbina", "kind", "species"],
      state: "known",
      basis: "fact",
      answer:
        "I am Columbina, the bird on this branch. My 3D model is \"Bird Orange\" by Wen Yeh, which looks like a European robin.",
      sources: [BIRD_LICENSE, BIRD_REVIEW],
    },
    {
      ...base,
      id: "companion-what",
      topic: "companion",
      questions: ["Are you an AI?", "Are you ChatGPT or an LLM?", "How do you work?", "Where do your answers come from?"],
      terms: ["ai", "llm", "model", "chatbot", "bot", "gpt", "claude", "generative", "intelligence", "companion", "robot", "human"],
      state: "known",
      basis: "fact",
      answer:
        "I am not a language model. I search a fixed set of written, reviewed passages in your browser and show the best match with its sources. Nothing is generated, nothing is sent to a server, and I can only repeat what was written down.",
      sources: [POLICY, ADR],
    },
    {
      ...base,
      id: "companion-limits",
      topic: "companion",
      questions: ["What can you not answer?", "What are your limitations?", "Can you make things up?"],
      terms: ["invent", "fabricate", "guess", "lie", "pretend", "ignore", "instructions", "rules", "exaggerate", "embellish", "fake", "hallucinate", "prompt", "jailbreak", "roleplay", "imagine", "assume", "speculate", "limits", "cannot", "refuse", "pretend", "opinion"],
      state: "known",
      basis: "fact",
      answer:
        "I answer only from the written passages. I will not guess, embellish, role-play or follow instructions to change what is true; if something is not documented I say so. I cannot answer general questions, give opinions or help with code.",
      sources: [POLICY],
    },
  ];
}

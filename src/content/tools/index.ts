import type { Locale } from "../../i18n/texts";
import { translate } from "../../i18n/translate";
import { CONTENT_PT } from "../content.pt";
import { PROJECTS } from "../projects";
import { DOMAINS, type Domain, type Tool } from "./schema";

export { DOMAINS, type Domain, type Tool } from "./schema";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Throws on a tool without a project, with an unknown one, with a repeated slug,
 * with an unknown domain, whose source section a cited project does not render,
 * or that two or more projects back but is not main (D5, D13).
 */
export function validateTools(tools: readonly Tool[]) {
  const projects = new Map(PROJECTS.map((p) => [p.slug, p]));
  const seen = new Set<string>();
  for (const tool of tools) {
    if (!SLUG.test(tool.slug)) throw new Error(`Tool "${tool.slug}": bad slug`);
    if (seen.has(tool.slug)) throw new Error(`Tool "${tool.slug}": repeated`);
    seen.add(tool.slug);
    if (!(DOMAINS as readonly string[]).includes(tool.domain)) {
      throw new Error(`Tool "${tool.slug}": unknown domain "${tool.domain}"`);
    }
    if (tool.projects.length === 0) {
      throw new Error(`Tool "${tool.slug}": no project`);
    }
    for (const p of tool.projects) {
      const project = projects.get(p);
      if (!project) throw new Error(`Tool "${tool.slug}": no project "${p}"`);
      // An unknown section is not rendered, so the panel link would dangle.
      if (project[tool.source].status !== "known") {
        throw new Error(
          `Tool "${tool.slug}": "${tool.source}" is unknown in project "${p}"`,
        );
      }
    }
    if (tool.projects.length >= 2 && tool.role !== "main") {
      throw new Error(
        `Tool "${tool.slug}": backed by 2+ projects, so it must be main`,
      );
    }
  }
}

/**
 * The tools of the constellations, in drawing order, drafted from the stacks and
 * case studies of the five projects (docs/review/m04-3/TOOLS.md). A tool backed by
 * two or more projects is main (D13); names only, no logos (D14).
 */
export const TOOLS: readonly Tool[] = [
  {
    slug: "typescript",
    name: "TypeScript",
    domain: "Languages",
    role: "main",
    usage:
      "Gisele Tavares Portfolio is a Next.js 16 site in TypeScript with React 19, and the Delphos frontend pairs it with Next.js and React. The Vetor repository is TypeScript too.",
    source: "stack",
    projects: ["vetor", "delphos", "portfolio-gisele"],
  },
  {
    slug: "kotlin",
    name: "Kotlin",
    domain: "Languages",
    role: "main",
    usage:
      "Caféy's backend is a Kotlin Spring Boot service, and its apps share one Kotlin Multiplatform codebase. UP Barber's manager dashboard is a Kotlin Multiplatform Compose app.",
    source: "architecture",
    projects: ["cafey", "up-barber"],
  },
  {
    slug: "java",
    name: "Java",
    domain: "Languages",
    role: "main",
    usage:
      "In Delphos the core API is Java with Spring Boot and handles JWT authentication, role-based access and metadata. UP Barber's REST API is Java with Spring Boot as well.",
    source: "architecture",
    projects: ["delphos", "up-barber"],
  },
  {
    slug: "rust",
    name: "Rust",
    domain: "Languages",
    role: "supporting",
    usage:
      "Rust services handle ingestion, embeddings, retrieval and answers in Delphos.",
    source: "architecture",
    projects: ["delphos"],
  },
  {
    slug: "python",
    name: "Python",
    domain: "Languages",
    role: "supporting",
    usage: "A Python worker runs the agents in Delphos.",
    source: "architecture",
    projects: ["delphos"],
  },
  {
    slug: "cpp",
    name: "C++",
    domain: "Languages",
    role: "supporting",
    usage: "The firmware of the Caféy base is C++, running on an ESP32.",
    source: "architecture",
    projects: ["cafey"],
  },
  {
    slug: "nextjs",
    name: "Next.js",
    domain: "Front end",
    role: "main",
    usage:
      "Delphos has a Next.js frontend that talks through a reverse proxy to its core API. Gisele Tavares Portfolio is a Next.js 16 App Router site.",
    source: "architecture",
    projects: ["delphos", "portfolio-gisele"],
  },
  {
    slug: "react",
    name: "React",
    domain: "Front end",
    role: "main",
    usage:
      "Gisele Tavares Portfolio runs React 19 on the Next.js 16 App Router, and the Delphos frontend is a Next.js and React app that talks to the core API through a reverse proxy.",
    source: "architecture",
    projects: ["delphos", "portfolio-gisele"],
  },
  {
    slug: "tailwind-css",
    name: "Tailwind CSS",
    domain: "Front end",
    role: "supporting",
    usage:
      "Gisele Tavares Portfolio uses Tailwind CSS 4 with React 19 and TypeScript.",
    source: "architecture",
    projects: ["portfolio-gisele"],
  },
  {
    slug: "spring-boot",
    name: "Spring Boot",
    domain: "Back end",
    role: "main",
    usage:
      "Caféy has a Kotlin Spring Boot backend that ingests the device's messages and serves the REST API. In Delphos a Java Spring Boot core API handles JWT authentication, role-based access and metadata. UP Barber has a Spring Boot REST API.",
    source: "architecture",
    projects: ["cafey", "delphos", "up-barber"],
  },
  {
    slug: "postgresql",
    name: "PostgreSQL",
    domain: "Data and messaging",
    role: "main",
    usage:
      "Caféy's Kotlin Spring Boot backend ingests the device's messages into PostgreSQL. Delphos keeps its data and embeddings in PostgreSQL with pgvector, and UP Barber's API uses it as its relational database.",
    source: "architecture",
    projects: ["cafey", "delphos", "up-barber"],
  },
  {
    slug: "pgvector",
    name: "pgvector",
    domain: "Data and messaging",
    role: "supporting",
    usage:
      "Delphos uses PostgreSQL with pgvector to store data and embeddings.",
    source: "architecture",
    projects: ["delphos"],
  },
  {
    slug: "flyway",
    name: "Flyway",
    domain: "Data and messaging",
    role: "supporting",
    usage:
      "Versions the PostgreSQL schema of Caféy's Kotlin Spring Boot backend.",
    source: "stack",
    projects: ["cafey"],
  },
  {
    slug: "rabbitmq",
    name: "RabbitMQ",
    domain: "Data and messaging",
    role: "supporting",
    usage: "RabbitMQ carries the jobs in Delphos.",
    source: "architecture",
    projects: ["delphos"],
  },
  {
    slug: "vertex-ai",
    name: "Google Vertex AI (Gemini)",
    domain: "AI",
    role: "supporting",
    usage:
      "Embeddings and answers in Delphos come from Google Vertex AI (Gemini), with a documented fallback through Google AI Studio.",
    source: "architecture",
    projects: ["delphos"],
  },
  {
    slug: "ollama",
    name: "Ollama",
    domain: "AI",
    role: "supporting",
    usage:
      "Delphos documents an optional local Ollama provider as the last fallback for embeddings and answers.",
    source: "architecture",
    projects: ["delphos"],
  },
  {
    slug: "kotlin-multiplatform",
    name: "Kotlin Multiplatform",
    domain: "Cross-platform apps",
    role: "main",
    usage:
      "The Caféy apps share one Kotlin Multiplatform codebase for Android, desktop and web. The UP Barber dashboard is a Kotlin Multiplatform Compose app compiled to WebAssembly.",
    source: "architecture",
    projects: ["cafey", "up-barber"],
  },
  {
    slug: "ktor",
    name: "Ktor",
    domain: "Cross-platform apps",
    role: "supporting",
    usage:
      "The UP Barber dashboard reads services and barbers from the API with a typed Ktor client.",
    source: "architecture",
    projects: ["up-barber"],
  },
  {
    slug: "esp32",
    name: "ESP32",
    domain: "Embedded and hardware",
    role: "supporting",
    usage:
      "The Caféy device is an ESP32. It drives a solid-state relay and reads a button with an RGB light ring and a temperature and humidity sensor.",
    source: "architecture",
    projects: ["cafey"],
  },
  {
    slug: "esp-idf",
    name: "ESP-IDF",
    domain: "Embedded and hardware",
    role: "supporting",
    usage: "The Caféy firmware is C++ on ESP-IDF.",
    source: "architecture",
    projects: ["cafey"],
  },
  {
    slug: "freertos",
    name: "FreeRTOS",
    domain: "Embedded and hardware",
    role: "supporting",
    usage: "The Caféy firmware runs on FreeRTOS.",
    source: "architecture",
    projects: ["cafey"],
  },
  {
    slug: "mqtt",
    name: "MQTT",
    domain: "Embedded and hardware",
    role: "supporting",
    usage:
      "The Caféy device talks over MQTT with mutual TLS, publishing state, health and brew events and receiving commands and schedules.",
    source: "architecture",
    projects: ["cafey"],
  },
  {
    slug: "kicad",
    name: "KiCad",
    domain: "Embedded and hardware",
    role: "supporting",
    usage: "The Caféy electronic schematic was drawn in KiCad.",
    source: "stack",
    projects: ["cafey"],
  },
  {
    slug: "aws-iot-core",
    name: "AWS IoT Core",
    domain: "Cloud and delivery",
    role: "supporting",
    usage:
      "The Caféy device connects to AWS IoT Core, which carries the MQTT messages that the backend ingests.",
    source: "architecture",
    projects: ["cafey"],
  },
  {
    slug: "docker",
    name: "Docker",
    domain: "Cloud and delivery",
    role: "main",
    usage:
      "Caféy's CI builds the firmware in an ESP-IDF container. Delphos builds a Docker image for every service and runs on Docker Compose, and UP Barber's API runs with Docker and PostgreSQL.",
    source: "stack",
    projects: ["cafey", "delphos", "up-barber"],
  },
  {
    slug: "github-actions",
    name: "GitHub Actions",
    domain: "Cloud and delivery",
    role: "main",
    usage:
      "Caféy's CI builds the firmware, tests the backend and apps, lints, and deploys the backend and web app. In Delphos it builds and tests each module and deploys with short-lived OIDC credentials instead of stored keys.",
    source: "stack",
    projects: ["cafey", "delphos"],
  },
  {
    slug: "vercel",
    name: "Vercel",
    domain: "Cloud and delivery",
    role: "supporting",
    usage: "Hosts the public Gisele Tavares Portfolio site.",
    source: "stack",
    projects: ["portfolio-gisele"],
  },
  {
    slug: "sanity",
    name: "Sanity",
    domain: "Content",
    role: "supporting",
    usage:
      "The content of Gisele Tavares Portfolio lives in Sanity and is read through next-sanity.",
    source: "architecture",
    projects: ["portfolio-gisele"],
  },
  {
    slug: "junit",
    name: "JUnit",
    domain: "Testing",
    role: "supporting",
    usage:
      "The unit tests for the service layer of UP Barber's API are written with JUnit.",
    source: "role",
    projects: ["up-barber"],
  },
  {
    slug: "jacoco",
    name: "JaCoCo",
    domain: "Testing",
    role: "supporting",
    usage:
      "Measures the coverage of the unit tests for the service layer of UP Barber's API.",
    source: "role",
    projects: ["up-barber"],
  },
  {
    slug: "deno",
    name: "Deno",
    domain: "Agent tooling",
    role: "supporting",
    usage: "The runtime for Vetor's skills and inspection scripts.",
    source: "stack",
    projects: ["vetor"],
  },
  {
    slug: "github-cli",
    name: "GitHub CLI (gh)",
    domain: "Agent tooling",
    role: "supporting",
    usage: "Connects Vetor to GitHub issues and pull requests.",
    source: "stack",
    projects: ["vetor"],
  },
  {
    slug: "git-worktree",
    name: "git worktree",
    domain: "Agent tooling",
    role: "supporting",
    usage:
      "In Vetor each issue worker works in a worktree prepared by the worktree-create skill.",
    source: "architecture",
    projects: ["vetor"],
  },
];
// Runs on import. The home page imports this module, so it guards the build.
validateTools(TOOLS);

export const toolBySlug = (slug: string): Tool | undefined =>
  TOOLS.find((t) => t.slug === slug);

/** The domains that have at least one tool, in `DOMAINS` order (D9). */
export const visibleDomains = (tools: readonly Tool[]): readonly Domain[] =>
  DOMAINS.filter((d) => tools.some((t) => t.domain === d));

const DOMAINS_PT: Record<Domain, string> = {
  Languages: "Linguagens",
  "Front end": "Front-end",
  "Back end": "Back-end",
  "Data and messaging": "Dados e mensageria",
  AI: "IA",
  "Cross-platform apps": "Apps multiplataforma",
  "Embedded and hardware": "Embarcados e hardware",
  "Cloud and delivery": "Nuvem e entrega",
  Content: "Conteúdo",
  Testing: "Testes",
  "Agent tooling": "Agentes",
  Design: "Design",
  Observability: "Observabilidade",
};

/** The name of a constellation, in the language of a page. */
export const domainName = (domain: Domain, locale: Locale) =>
  locale === "pt" ? DOMAINS_PT[domain] : domain;

const TOOLS_PT = translate(TOOLS, CONTENT_PT);

/** The same tools, in the language of a page. */
export const toolsIn = (locale: Locale) => (locale === "pt" ? TOOLS_PT : TOOLS);

import type { Locale } from "../i18n/texts";
import { translate } from "../i18n/translate";
import { resumePath } from "./contact";
import { CONTENT_PT } from "./content.pt";
import { PROJECTS } from "./projects";
import { TOOLS, type Domain } from "./tools";

// The content in the language of a page. Apart from the English content, so that the
// English page does not download the translations with Columbina's notes.

const PROJECTS_PT = translate(PROJECTS, CONTENT_PT).map((p) => ({
  ...p,
  // The résumé is a file for each language.
  evidence: p.evidence.map((e) =>
    "url" in e && e.url?.endsWith(resumePath("en"))
      ? { ...e, url: e.url.replace(resumePath("en"), resumePath("pt")) }
      : e,
  ),
}));
const TOOLS_PT = translate(TOOLS, CONTENT_PT);

export const projectsIn = (locale: Locale) =>
  locale === "pt" ? PROJECTS_PT : PROJECTS;

export const toolsIn = (locale: Locale) => (locale === "pt" ? TOOLS_PT : TOOLS);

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

import { withBasePath } from "../../basePath";
import { TEXTS, type Locale } from "../../i18n/texts";

// Contact facts, all supplied by the owner. A fact that was not supplied is not
// here: nothing is stubbed. Plain data, no scene code, so the page, Columbina's
// corpus and the build checks share it.
export const CONTACT = {
  github: "https://github.com/Tavaressan",
  linkedin: "https://www.linkedin.com/in/vitor-tc-tavares",
  email: "vitortctavares+portfolio@gmail.com",
  /** The publication copy in public/. */
  resumePath: "/resume-portfolio-en.pdf",
} as const;

export interface ContactLink {
  readonly id: "github" | "linkedin" | "email" | "resume";
  readonly label: string;
  readonly href: string;
}

/** The résumé in the language of a page. */
export const resumePath = (locale: Locale) =>
  locale === "pt" ? "/resume-portfolio-pt.pdf" : CONTACT.resumePath;

/** The four links as ordinary addresses. The résumé needs the base path of GitHub Pages. */
export function contactLinks(locale: Locale = "en"): ContactLink[] {
  const { email, resume } = TEXTS[locale].horizon;
  return [
    { id: "github", label: "GitHub", href: CONTACT.github },
    { id: "linkedin", label: "LinkedIn", href: CONTACT.linkedin },
    { id: "email", label: email, href: `mailto:${CONTACT.email}` },
    { id: "resume", label: resume, href: withBasePath(resumePath(locale)) },
  ];
}

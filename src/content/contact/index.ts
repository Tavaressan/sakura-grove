import { withBasePath } from "../../basePath";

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

/** The four links as ordinary addresses. The résumé needs the base path of GitHub Pages. */
export function contactLinks(): ContactLink[] {
  return [
    { id: "github", label: "GitHub", href: CONTACT.github },
    { id: "linkedin", label: "LinkedIn", href: CONTACT.linkedin },
    { id: "email", label: "Email", href: `mailto:${CONTACT.email}` },
    { id: "resume", label: "Résumé (PDF)", href: withBasePath(CONTACT.resumePath) },
  ];
}

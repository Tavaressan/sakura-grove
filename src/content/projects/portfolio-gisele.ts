import { fact, known, lead, missing, type Project } from "./schema";

const CHECKED = "2026-12-10";

export const portfolioGisele: Project = {
  id: "portfolio-gisele",
  slug: "portfolio-gisele",
  name: "Gisele Tavares Portfolio",
  oneLiner:
    "A photography portfolio site whose gallery is managed in a CMS, built with Next.js and Sanity.",
  summary: {
    role: "Solo work",
    technologies: "Next.js, TypeScript, Sanity",
    status: "Deployed and public",
  },
  primaryEvidence: "site",
  context: known(
    lead(
      "A photographer's showcase",
      fact(
        "A showcase website for an independent photographer, with institutional and legal pages and a portfolio of works and categories managed in a CMS.",
        "readme",
      ),
    ),
    lead(
      "From a Framer prototype",
      fact(
        "I rebuilt it from an existing Framer prototype, using one written design contract per page.",
        "design-docs",
      ),
    ),
  ),
  objective: known(
    lead(
      "Visits into contacts",
      fact(
        "I aimed to turn a visit into a direct contact by showing real work and social proof, without an aggressive sales pitch.",
        "design-docs",
      ),
    ),
  ),
  role: known(
    lead(
      "Designed and built alone",
      fact(
        "I designed and built the site on my own: the design contracts, scaffold, CMS schema, pages, accessibility and SEO.",
        "repo",
      ),
    ),
  ),
  architecture: known(
    lead(
      "Next.js 16 and Sanity",
      fact(
        "It is a Next.js 16 App Router site with React 19, TypeScript and Tailwind CSS 4. Content lives in Sanity and is read through `next-sanity`.",
        "readme",
      ),
    ),
    lead(
      "Studio inside the site",
      fact(
        "Sanity schemas define portfolio works, categories and legal pages, and the Sanity Studio is embedded in the site.",
        "repo",
      ),
    ),
    lead(
      "Fresh every 60 seconds",
      fact(
        "The portfolio is revalidated every 60 seconds, and images are served from the CMS's CDN.",
        "readme",
      ),
    ),
  ),
  stack: known(
    { name: "Next.js and React", evidence: ["readme"] },
    { name: "TypeScript", evidence: ["readme"] },
    { name: "Tailwind CSS", evidence: ["readme"] },
    { name: "Sanity CMS", evidence: ["readme"] },
    { name: "Vercel", evidence: ["design-docs", "site"] },
  ),
  decisions: known(
    lead(
      "The photos carry the weight",
      fact(
        "The visual direction is editorial and near-monochrome, with a single neutral typeface, so the photographs carry the visual weight. The design notes record this as deliberate.",
        "design-docs",
      ),
    ),
    lead(
      "Content in a CMS",
      fact(
        "Works and categories live in a CMS so they can be managed without code changes. I kept a blog out of the first release.",
        "readme",
        "design-docs",
      ),
    ),
  ),
  implementation: known(
    lead(
      "Idempotent seed scripts",
      fact(
        "Idempotent seed and verification scripts create and validate the CMS documents.",
        "readme",
        "repo",
      ),
    ),
    lead(
      "Accessibility and SEO",
      fact(
        "I added accessibility fixes, complete SEO metadata, a sitemap and robots rules, and support for the reduced-motion preference.",
        "repo",
      ),
    ),
    lead(
      "Interface details",
      fact(
        "Smooth scrolling, a custom cursor and loading skeletons for the portfolio section round out the interface.",
        "repo",
      ),
    ),
  ),
  results: known(
    lead(
      "Deployed and public",
      fact("The site is deployed and public.", "site"),
    ),
  ),
  limitations: missing("Not documented."),
  figures: [
    {
      src: "/projects/portfolio-gisele/home-desktop.avif",
      width: 1200,
      height: 750,
      alt: "The site's home page on a desktop: the name Gisele Tavares in large white letters over a close-up portrait, with the photography categories below.",
      caption: "The home page on a desktop.",
      evidence: ["site"],
    },
    {
      src: "/projects/portfolio-gisele/home-mobile.avif",
      width: 500,
      height: 1082,
      alt: "The site's home page on a phone: the same portrait in a tall frame, with the name and categories at the bottom.",
      caption: "The home page on a phone.",
      evidence: ["site"],
    },
  ],
  // O monograma do repositório (favicon_monography.png), favicon do site.
  logo: {
    src: "/projects/portfolio-gisele/monogram.avif",
    width: 152,
    height: 152,
    alt: "The Gisele Tavares monogram: the letters G and T in white on black.",
    evidence: ["repo", "site"],
    opaqueBackground: true,
  },
  highlights: [
    {
      icon: "globe",
      lead: "Deployed and public",
      text: "The site is live and anyone can visit it.",
      evidence: ["site"],
    },
    {
      icon: "database",
      lead: "A gallery managed in a CMS",
      text: "Works and categories live in Sanity, so they change without code.",
      evidence: ["readme"],
    },
    {
      icon: "accessibility",
      lead: "Accessibility and SEO",
      text: "Accessibility fixes, full SEO metadata, a sitemap and reduced-motion support.",
      evidence: ["repo"],
    },
    {
      icon: "layout-template",
      lead: "From a Framer prototype",
      text: "I rebuilt it from a Framer prototype, with one written design contract per page.",
      evidence: ["design-docs"],
    },
  ],
  evidence: [
    {
      id: "repo",
      kind: "private-repository",
      label: "Private repository",
      checkedOn: CHECKED,
    },
    {
      id: "readme",
      kind: "private-document",
      label: "README",
      checkedOn: CHECKED,
    },
    {
      id: "design-docs",
      kind: "private-document",
      label: "Design direction and page contracts",
      checkedOn: CHECKED,
    },
    {
      id: "site",
      kind: "live-demo",
      label: "Gisele Tavares website",
      url: "https://portfolio-gisele-liard.vercel.app/",
      checkedOn: CHECKED,
    },
  ],
};

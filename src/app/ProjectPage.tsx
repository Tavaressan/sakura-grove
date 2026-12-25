import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { withBasePath } from "@/basePath";
import { BackLink } from "@/components/BackLink";
import { CaseStudy } from "@/components/case-study/CaseStudy";
import { LanguageLink } from "@/components/LanguageLink";
import { projectsIn } from "@/content/localized";
import { projectPath } from "@/content/projects";
import { localePath, TEXTS, type Locale } from "@/i18n/texts";
import { languagesOf } from "./Shell";

const find = (locale: Locale, slug: string) =>
  projectsIn(locale).find((p) => p.slug === slug);

export function projectMetadata(locale: Locale, slug: string): Metadata {
  const project = find(locale, slug);
  return {
    title: project && `${project.name} · Vitor Tavares`,
    description: project?.oneLiner,
    alternates: languagesOf(projectPath(slug)),
  };
}

export function ProjectPage({
  locale,
  slug,
}: {
  locale: Locale;
  slug: string;
}) {
  const project = find(locale, slug);
  if (!project) notFound();
  const texts = TEXTS[locale].caseStudy;
  const href = (path: string) => withBasePath(localePath(locale, path));
  const projects = projectsIn(locale);
  // To the paper of this project: following the link focuses it, even without scripts.
  const next = projects[(projects.indexOf(project) + 1) % projects.length];
  const back = (
    <BackLink href={href(`/#paper-${project.slug}`)}>{texts.back}</BackLink>
  );

  return (
    <div className="editorial">
      <a className="skip-link" href="#main">
        {TEXTS[locale].skip}
      </a>
      <header className="editorial-bar">
        <a className="site-mark" href={href("/")}>
          Vitor Tavares
        </a>
        <LanguageLink locale={locale} path={projectPath(slug)} />
        {back}
      </header>
      <main id="main">
        <CaseStudy project={project} locale={locale} />
        <nav className="case-study-end" aria-label={texts.after}>
          {next !== project ? (
            <a href={href(projectPath(next.slug))}>{texts.next(next.name)}</a>
          ) : null}
          <a href={href("/#horizon")}>{texts.write}</a>
        </nav>
      </main>
      <footer className="editorial-bar">{back}</footer>
    </div>
  );
}

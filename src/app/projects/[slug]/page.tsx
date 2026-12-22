import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { withBasePath } from "@/basePath";
import { CaseStudy } from "@/components/case-study/CaseStudy";
import { getProject, PROJECTS, projectPath } from "@/content/projects";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export const generateStaticParams = () =>
  PROJECTS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProject((await params).slug);
  return {
    title: project && `${project.name} · Vitor Tavares`,
    description: project?.oneLiner,
  };
}

export default async function ProjectPage({ params }: Props) {
  const project = getProject((await params).slug);
  if (!project) notFound();
  // To the paper of this project: following the link focuses it, even without scripts.
  const next = PROJECTS[(PROJECTS.indexOf(project) + 1) % PROJECTS.length];
  const back = (
    <a className="back-link" href={withBasePath(`/#paper-${project.slug}`)}>
      Back to the grove
    </a>
  );

  return (
    <div className="editorial">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="editorial-bar">
        <a className="site-mark" href={withBasePath("/")}>
          Vitor Tavares
        </a>
        {back}
      </header>
      <main id="main">
        <CaseStudy project={project} />
        <nav className="case-study-end" aria-label="After this case study">
          {next !== project ? (
            <a href={withBasePath(projectPath(next.slug))}>
              Next project: {next.name}
            </a>
          ) : null}
          <a href={withBasePath("/#horizon")}>Write to me</a>
        </nav>
      </main>
      <footer className="editorial-bar">{back}</footer>
    </div>
  );
}

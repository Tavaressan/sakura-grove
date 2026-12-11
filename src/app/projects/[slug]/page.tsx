import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { withBasePath } from "@/basePath";
import { CaseStudy } from "@/components/case-study/CaseStudy";
import { getProject, PROJECTS } from "@/content/projects";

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
      </main>
      <footer className="editorial-bar">{back}</footer>
    </div>
  );
}

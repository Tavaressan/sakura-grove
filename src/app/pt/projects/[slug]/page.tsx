import { PROJECTS } from "@/content/projects";
import { ProjectPage, projectMetadata } from "@/app/ProjectPage";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export const generateStaticParams = () =>
  PROJECTS.map(({ slug }) => ({ slug }));

export const generateMetadata = async ({ params }: Props) =>
  projectMetadata("pt", (await params).slug);

export default async function Page({ params }: Props) {
  return <ProjectPage locale="pt" slug={(await params).slug} />;
}

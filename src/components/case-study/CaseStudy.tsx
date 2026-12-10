import {
  CASE_STUDY_SECTIONS,
  type Claim,
  type Evidence,
  type Project,
} from "@/content/projects";

// Server-renderable semantic HTML. No client code, no R3F: the case study is
// readable without WebGL or JavaScript. Styling and routes belong to #42.

function EvidenceLinks({
  ids,
  evidence,
  projectId,
}: {
  ids: readonly string[];
  evidence: ReadonlyMap<string, Evidence>;
  projectId: string;
}) {
  const known = ids.filter((id) => evidence.has(id));
  if (known.length === 0) return null;
  return (
    <span className="evidence-refs">
      {" "}
      (
      {known.map((id, i) => (
        <span key={id}>
          {i > 0 ? ", " : null}
          <a href={`#${projectId}-evidence-${id}`}>{evidence.get(id)?.label}</a>
        </span>
      ))}
      )
    </span>
  );
}

const isClaim = (item: object): item is Claim => "kind" in item;

export function CaseStudy({ project }: { project: Project }) {
  const evidence = new Map(project.evidence.map((e) => [e.id, e]));
  const primary = evidence.get(project.primaryEvidence);
  const titleId = `${project.id}-title`;

  const renderClaim = (c: Claim, i: number) => (
    <li key={i} data-claim={c.kind}>
      {c.kind === "interpretation" ? (
        <em className="claim-label">Interpretation: </em>
      ) : null}
      {c.text}
      <EvidenceLinks
        ids={c.evidence ?? []}
        evidence={evidence}
        projectId={project.id}
      />
    </li>
  );

  return (
    <article aria-labelledby={titleId} className="case-study">
      <header>
        <h1 id={titleId}>{project.name}</h1>
        <p>{project.oneLiner}</p>
        <p>
          {primary ? <a href={primary.url}>{primary.label}</a> : null}
        </p>
      </header>
      {CASE_STUDY_SECTIONS.map(({ key, heading }) => {
        const headingId = `${project.id}-${key}`;
        const section = project[key];
        return (
          <section key={key} aria-labelledby={headingId}>
            <h2 id={headingId}>{heading}</h2>
            {section.status === "unknown" ? (
              <p data-unknown>Not documented: {section.note}</p>
            ) : key === "stack" ? (
              <ul>
                {(project.stack.status === "known"
                  ? project.stack.items
                  : []
                ).map((s) => (
                  <li key={s.name}>
                    {s.name}
                    <EvidenceLinks
                      ids={s.evidence}
                      evidence={evidence}
                      projectId={project.id}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <ul>
                {section.items.filter(isClaim).map(renderClaim)}
              </ul>
            )}
          </section>
        );
      })}
      <section aria-labelledby={`${project.id}-evidence`}>
        <h2 id={`${project.id}-evidence`}>Evidence and links</h2>
        <ol>
          {project.evidence.map((e) => (
            <li key={e.id} id={`${project.id}-evidence-${e.id}`}>
              <a href={e.url}>{e.label}</a>
              {e.checkedOn ? ` (checked ${e.checkedOn})` : null}
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}

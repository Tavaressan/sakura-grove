import "./case-study.css";
import { withBasePath } from "@/basePath";
import { prose } from "@/components/prose";
import {
  CASE_STUDY_SECTIONS,
  type Claim,
  type Evidence,
  type Project,
} from "@/content/projects";

// Server-renderable semantic HTML. No client code, no R3F: the case study is
// readable without WebGL or JavaScript.

function EvidenceLinks({
  ids,
  evidence,
  projectId,
}: {
  ids: readonly string[];
  evidence: ReadonlyMap<string, Evidence>;
  projectId: string;
}) {
  // Only sources a visitor can open are referenced inline.
  const known = ids.filter((id) => evidence.get(id)?.url);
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
  const linkable = project.evidence.filter((e) => e.url);

  const renderClaim = (c: Claim, i: number) => (
    <li key={i} data-claim={c.kind}>
      {c.kind === "interpretation" ? (
        <em className="claim-label">Interpretation: </em>
      ) : null}
      {prose(c.text)}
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
        <p className="case-study-facts">
          {[project.summary.role, project.summary.technologies, project.summary.status].join(" · ")}
        </p>
        <p className="one-liner">{project.oneLiner}</p>
        <p>
          {primary?.url ? (
            <a href={primary.url}>{primary.label}</a>
          ) : (
            primary?.label
          )}
        </p>
      </header>
      {project.figures?.length || project.video ? (
        <div className="case-study-figures">
          {(project.figures ?? []).map((f) => (
            <figure
              key={f.src}
              style={
                {
                  "--ratio": f.width / f.height,
                  "--width": `${f.width}px`,
                } as React.CSSProperties
              }
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={withBasePath(f.src)}
                width={f.width}
                height={f.height}
                alt={f.alt}
                loading="lazy"
                decoding="async"
              />
              <figcaption>{f.caption}</figcaption>
            </figure>
          ))}
          {project.video ? (
            <figure
              style={
                {
                  "--ratio": project.video.width / project.video.height,
                  "--width": `${project.video.width}px`,
                } as React.CSSProperties
              }
            >
              {/* Nothing downloads until the visitor presses play. */}
              <video
                src={withBasePath(project.video.src)}
                poster={withBasePath(project.video.poster)}
                width={project.video.width}
                height={project.video.height}
                controls
                preload="none"
                playsInline
                aria-describedby={`${project.id}-video-description`}
              >
                <a href={withBasePath(project.video.src)}>Download the video</a>
              </video>
              <p id={`${project.id}-video-description`} className="visually-hidden">
                {project.video.description}
              </p>
              <figcaption>{project.video.caption}</figcaption>
            </figure>
          ) : null}
        </div>
      ) : null}
      {CASE_STUDY_SECTIONS.map(({ key, heading }) => {
        const headingId = `${project.id}-${key}`;
        const section = project[key];
        // A missing section is simply not shown.
        if (section.status === "unknown") return null;
        return (
          <section key={key} aria-labelledby={headingId}>
            <h2 id={headingId}>{heading}</h2>
            {key === "stack" ? (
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
              <ul>{section.items.filter(isClaim).map(renderClaim)}</ul>
            )}
          </section>
        );
      })}
      {linkable.length > 0 ? (
        <section aria-labelledby={`${project.id}-evidence`}>
          <h2 id={`${project.id}-evidence`}>Links</h2>
          <ul>
            {linkable.map((e) => (
              <li key={e.id} id={`${project.id}-evidence-${e.id}`}>
                <a href={e.url}>{e.label}</a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}

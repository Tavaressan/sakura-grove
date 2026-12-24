import { TEXTS, type Locale } from "@/i18n/texts";
import "./case-study.css";
import { withBasePath } from "@/basePath";
import { prose } from "@/components/prose";
import {
  CASE_STUDY_SECTIONS,
  isPrivateEvidence,
  type CaseStudySectionKey,
  type Claim,
  type Evidence,
  type Project,
} from "@/content/projects";
import { Carousel } from "./Carousel";
import { Icon, type IconName } from "./Icon";

// HTML semântico renderizado no servidor, sem R3F: o estudo de caso se lê sem
// WebGL e sem JavaScript. Só o carrossel hidrata, para as setas e os pontos.

const SECTION_ICONS: Record<CaseStudySectionKey, IconName> = {
  context: "map",
  objective: "target",
  role: "user",
  architecture: "network",
  stack: "layers",
  decisions: "split",
  implementation: "wrench",
  results: "circle-check",
  limitations: "circle-alert",
};

const primaryIcon = (e: Evidence): IconName =>
  isPrivateEvidence(e) ? "lock" : e.kind === "repository" ? "folder-git-2" : e.kind === "live-demo" ? "external-link" : "link";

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

export function CaseStudy({
  project,
  locale,
}: {
  project: Project;
  locale: Locale;
}) {
  const texts = TEXTS[locale].caseStudy;
  const evidence = new Map(project.evidence.map((e) => [e.id, e]));
  const primary = evidence.get(project.primaryEvidence);
  const titleId = `${project.id}-title`;
  const linkable = project.evidence.filter((e) => e.url);

  const renderClaim = (c: Claim, i: number) => (
    <li key={i} data-claim={c.kind}>
      {c.lead ? <strong className="claim-lead">{c.lead}. </strong> : null}
      {c.kind === "interpretation" ? (
        <em className="claim-label">{texts.interpretation}</em>
      ) : null}
      {prose(c.text)}
      <EvidenceLinks
        ids={c.evidence ?? []}
        evidence={evidence}
        projectId={project.id}
      />
    </li>
  );

  const { video, highlights = [], figures = [] } = project;
  const glanceId = `${project.id}-glance`;

  return (
    <article aria-labelledby={titleId} className="case-study">
      <header className="case-study-head">
        <div className="case-study-title">
          {project.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className={
                project.logo.opaqueBackground
                  ? "case-study-logo case-study-badge"
                  : "case-study-logo"
              }
              src={withBasePath(project.logo.src)}
              width={project.logo.width}
              height={project.logo.height}
              alt={project.logo.alt}
            />
          ) : null}
          <h1 id={titleId}>{project.name}</h1>
        </div>
        <p className="one-liner">{project.oneLiner}</p>
        <ul className="case-study-facts" aria-label={texts.summary}>
          <li>
            <Icon name="user" />
            <span className="visually-hidden">{texts.role}</span>
            {project.summary.role}
          </li>
          <li>
            <Icon name="code" />
            <span className="visually-hidden">{texts.technologies}</span>
            {project.summary.technologies}
          </li>
          <li>
            <Icon name="flag" />
            <span className="visually-hidden">{texts.status}</span>
            {project.summary.status}
          </li>
        </ul>
        {primary ? (
          primary.url ? (
            <a className="case-study-primary" href={primary.url}>
              <Icon name={primaryIcon(primary)} />
              {primary.label}
            </a>
          ) : (
            <p className="case-study-primary is-private">
              <Icon name={primaryIcon(primary)} />
              {primary.label}
            </p>
          )
        ) : null}
      </header>
      {video || highlights.length ? (
        // Sem vídeo, os destaques viram uma faixa de colunas sob o cabeçalho.
        <div className={video ? "case-study-showcase" : "case-study-showcase is-band"}>
          {video ? (
            <figure
              className="case-study-video"
              style={
                {
                  "--ratio": video.width / video.height,
                  "--height": `${video.height}px`,
                } as React.CSSProperties
              }
            >
              {/* Nothing downloads until the visitor presses play. */}
              <video
                src={withBasePath(video.src)}
                poster={withBasePath(video.poster)}
                width={video.width}
                height={video.height}
                controls
                preload="none"
                playsInline
                aria-describedby={`${project.id}-video-description`}
              >
                {video.captions ? (
                  <track
                    kind="captions"
                    src={withBasePath(video.captions)}
                    srcLang="en"
                    label="English"
                    default
                  />
                ) : null}
                <a href={withBasePath(video.src)}>{texts.downloadVideo}</a>
              </video>
              <p id={`${project.id}-video-description`} className="visually-hidden">
                {video.description}
              </p>
              <figcaption>{video.caption}</figcaption>
            </figure>
          ) : null}
          {highlights.length ? (
            <section className="case-study-glance" aria-labelledby={glanceId}>
              <h2 id={glanceId}>{texts.glance}</h2>
              <ul>
                {highlights.map((h) => (
                  <li key={h.lead}>
                    <span className="glance-icon">
                      <Icon name={h.icon} />
                    </span>
                    <span>
                      <strong>{h.lead}</strong>
                      {prose(h.text)}
                      <EvidenceLinks ids={h.evidence} evidence={evidence} projectId={project.id} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
      {/* Uma figura só fica sozinha: sem setas nem pontos. */}
      {figures.length > 1 ? (
        <Carousel figures={figures} label={texts.imagesOf(project.name)} />
      ) : figures.length === 1 ? (
        <figure
          className="case-study-figure"
          style={
            {
              "--ratio": figures[0].width / figures[0].height,
              "--width": `${figures[0].width}px`,
            } as React.CSSProperties
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={withBasePath(figures[0].src)}
            width={figures[0].width}
            height={figures[0].height}
            alt={figures[0].alt}
            loading="lazy"
            decoding="async"
          />
          <figcaption>{figures[0].caption}</figcaption>
        </figure>
      ) : null}
      {CASE_STUDY_SECTIONS.map(({ key }) => {
        const headingId = `${project.id}-${key}`;
        const section = project[key];
        // A missing section is simply not shown.
        if (section.status === "unknown") return null;
        return (
          <section key={key} aria-labelledby={headingId}>
            <h2 id={headingId}>
              <Icon name={SECTION_ICONS[key]} />
              {texts.sections[key]}
            </h2>
            {key === "stack" ? (
              <ul className="case-study-stack">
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
          <h2 id={`${project.id}-evidence`}>
            <Icon name="link" />
            {texts.links}
          </h2>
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

import { statSync } from "node:fs";
import { withBasePath } from "@/basePath";
import { BirdCredit, Companion } from "@/components/companion/Companion";
import {
  DESTINATIONS,
  DESTINATION_LABELS,
} from "@/components/experience/camera/waypoints";
import { SiteMenu } from "@/components/SiteMenu";
import { Constellations } from "@/components/experience/constellations/Constellations";
import { LoadingScreen } from "@/components/experience/runtime/LoadingScreen";
import { LOADING_SCRIPT } from "@/components/experience/runtime/loadingScript";
import { SceneStage } from "@/components/experience/runtime/SceneStage";
import { Wishes } from "@/components/experience/wishes/Wishes";
import { contactLinks } from "@/content/contact";
import { getProject, PROJECTS, projectPath } from "@/content/projects";
import { TOOLS, visibleDomains } from "@/content/tools";

// One paper per project. Only this much reaches the client: the case studies stay out
// of its bundle.
const PAPERS = PROJECTS.map((p) => p.slug);
const WISHES = PROJECTS.map(({ slug, name, oneLiner }) => ({
  slug,
  name,
  oneLiner,
  href: withBasePath(projectPath(slug)),
}));

// One constellation per domain, one star per tool. The list reads the same records,
// with the links to the section of each case study the usage comes from.
const CONSTELLATIONS = visibleDomains(TOOLS).map((domain) => ({
  domain,
  tools: TOOLS.filter((t) => t.domain === domain),
}));
const STARS = CONSTELLATIONS.map(({ domain, tools }) => ({
  domain,
  tools: tools.map(({ slug, role }) => ({ slug, role })),
}));
const TOOL_ENTRIES = CONSTELLATIONS.map(({ domain, tools }) => ({
  domain,
  tools: tools.map(({ slug, name, usage, source, projects }) => ({
    slug,
    name,
    usage,
    projects: projects.map((p) => ({
      name: getProject(p)?.name ?? p,
      href: withBasePath(`${projectPath(p)}#${p}-${source}`),
    })),
  })),
}));

// The host compresses the models, so the browser is not told their real size.
const MODEL_BYTES = [
  "environment/grove-environment.glb",
  "character/vitor-character.glb",
].reduce((sum, file) => sum + statSync(`public/models/${file}`).size, 0);

// The last four are sections of their own, and the arrival is the track itself.
const SECTIONS = [
  "arrival",
  "wishes",
  "companion",
  "constellations",
  "horizon",
];
const ANCHORS = DESTINATIONS.filter((d) => !SECTIONS.includes(d.id));

// Server Component: all essential identity and navigation is plain HTML.
// The 3D scene is a purely decorative layer mounted by a client boundary.
export default function Home() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: LOADING_SCRIPT }} />
      <LoadingScreen modelBytes={MODEL_BYTES} />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <a className="site-mark" href="#arrival">
          Vitor Tavares
        </a>
        <SiteMenu>
          <nav aria-label="Primary">
            <ul>
              <li>
                <a href="#arrival">Arrival</a>
              </li>
              <li className="scene-only">
                <a href="#grove">The grove</a>
              </li>
              <li className="scene-only">
                <a href="#profile">Profile view</a>
              </li>
              <li>
                <a href="#wishes">The wishes</a>
              </li>
              <li>
                <a href="#companion">Companion</a>
              </li>
              <li className="scene-only">
                <a href="#katawaredoki">Katawaredoki</a>
              </li>
              <li>
                <a href="#constellations">Constellations</a>
              </li>
              <li>
                <a href="#horizon">Contact</a>
              </li>
              <li>
                <a href="https://github.com/Tavaressan/sakura-grove">Source</a>
              </li>
            </ul>
          </nav>
        </SiteMenu>
      </header>
      <main id="main">
        {/* One tall native-scroll track: the stage is sticky inside it and the
            journey camera follows the scroll position. The anchors are plain
            in-page destinations placed at each waypoint's scroll position, so
            direct navigation needs no scripting. */}
        <div id="arrival" className="journey">
          <div className="hero" data-journey-stage aria-hidden="true">
            <SceneStage papers={PAPERS} constellations={STARS} />
          </div>
          <section className="hero-copy" aria-labelledby="hero-title">
            <p className="eyebrow">Portfolio · Sakura Grove</p>
            <h1 id="hero-title">Vitor Tavares</h1>
            <p className="lede">
              Software engineer. A continuous journey through a grove, built
              around engineering work and verifiable evidence.
            </p>
          </section>
          {ANCHORS.map((d) => (
            // A plain div (not a landmark) with an id: a focusable in-page
            // destination. The hidden heading names it for assistive tech and
            // becomes a visible chip when focus is shown (see globals.css).
            <div
              key={d.id}
              id={d.id}
              className="journey-anchor"
              tabIndex={-1}
              style={{ "--at": d.at } as React.CSSProperties}
            >
              <h2 className="visually-hidden">
                {DESTINATION_LABELS[d.id] ?? d.id}
              </h2>
            </div>
          ))}
        </div>
        {/* These lie over the end of the track (globals.css, companion.module.css). */}
        <Wishes title={DESTINATION_LABELS.wishes} wishes={WISHES} />
        <Companion title={DESTINATION_LABELS.companion} projects={WISHES} />
        <Constellations
          title={DESTINATION_LABELS.constellations}
          constellations={TOOL_ENTRIES}
        />
        <section
          id="horizon"
          className="horizon"
          aria-labelledby="horizon-title"
          tabIndex={-1}
        >
          <div className="horizon-screen">
            <div className="horizon-content">
              {/* The old anchor, so that the links to #about still land here. */}
              <span id="about" />
              <h2 id="horizon-title">{DESTINATION_LABELS.horizon}</h2>
              <ul className="contact-links" aria-label="Contact">
                {contactLinks().map((l) => (
                  <li key={l.id}>
                    <a href={l.href}>{l.label}</a>
                  </li>
                ))}
              </ul>
              <p>If something here caught your eye, write to me.</p>
              <p className="horizon-note">
                This is a prototype, still growing. The papers on the Tanabata
                branch open the case studies of my projects. Columbina, the bird
                on that branch, answers questions about my work.
              </p>
              <p className="horizon-note">
                <BirdCredit />{" "}
                <a href="https://github.com/Tavaressan/sakura-grove">Source</a>
              </p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

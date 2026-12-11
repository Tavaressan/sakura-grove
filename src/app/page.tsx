import { withBasePath } from "@/basePath";
import { BirdCredit, Companion } from "@/components/companion/Companion";
import {
  DESTINATIONS,
  DESTINATION_LABELS,
} from "@/components/experience/camera/waypoints";
import { SceneStage } from "@/components/experience/runtime/SceneStage";
import { Wishes } from "@/components/experience/wishes/Wishes";
import { PROJECTS, projectPath } from "@/content/projects";

// One paper per project. Only this much reaches the client: the case studies stay out
// of its bundle.
const PAPERS = PROJECTS.map((p) => p.slug);
const WISHES = PROJECTS.map(({ slug, name, oneLiner }) => ({
  slug,
  name,
  oneLiner,
  href: withBasePath(projectPath(slug)),
}));

// The wishes are a section of their own, and the arrival is the track itself.
const ANCHORS = DESTINATIONS.filter((d) => d.at > 0 && d.id !== "wishes");

// Server Component: all essential identity and navigation is plain HTML.
// The 3D scene is a purely decorative layer mounted by a client boundary.
export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <a className="site-mark" href="#arrival">
          Vitor Tavares
        </a>
        <nav aria-label="Primary">
          <ul>
            <li>
              <a href="#arrival">Arrival</a>
            </li>
            <li>
              <a href="#grove">The grove</a>
            </li>
            <li>
              <a href="#profile">Profile view</a>
            </li>
            <li>
              <a href="#wishes">The wishes</a>
            </li>
            <li>
              <a href="#companion">Companion</a>
            </li>
            <li>
              <a href="#about">About</a>
            </li>
            <li>
              <a href="https://github.com/Tavaressan/sakura-grove">Source</a>
            </li>
          </ul>
        </nav>
      </header>
      <main id="main">
        {/* One tall native-scroll track: the stage is sticky inside it and the
            journey camera follows the scroll position. The anchors are plain
            in-page destinations placed at each waypoint's scroll position, so
            direct navigation needs no scripting. */}
        <div id="arrival" className="journey">
          <div className="hero" data-journey-stage aria-hidden="true">
            <SceneStage papers={PAPERS} />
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
        {/* The last destination, over the last screen of the track (globals.css). */}
        <Wishes title={DESTINATION_LABELS.wishes} wishes={WISHES} />
        <Companion projects={WISHES} />
        <section id="about" className="about" aria-labelledby="about-title">
          <h2 id="about-title">About the prototype</h2>
          <p>
            This is milestone M03, in progress. The papers on the Tanabata
            branch open the case studies of selected projects.
          </p>
          <p>
            <BirdCredit />
          </p>
        </section>
      </main>
    </>
  );
}

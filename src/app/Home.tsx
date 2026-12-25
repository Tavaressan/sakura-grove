import { statSync } from "node:fs";
import { withBasePath } from "@/basePath";
import { BirdCredit, Companion } from "@/components/companion/Companion";
import { DESTINATIONS } from "@/components/experience/camera/waypoints";
import { ByVersion } from "@/components/ByVersion";
import { LanguageLink } from "@/components/LanguageLink";
import { MotionToggle } from "@/components/MotionToggle";
import { HeaderVisibility } from "@/components/HeaderVisibility";
import { SiteMenu } from "@/components/SiteMenu";
import { VersionSwitch } from "@/components/VersionSwitch";
import { SoundControl } from "@/components/sound/SoundControl";
import { SoundCredit } from "@/components/sound/SoundCredit";
import { Constellations } from "@/components/experience/constellations/Constellations";
import { LoadingScreen } from "@/components/experience/runtime/LoadingScreen";
import { LOADING_SCRIPT } from "@/components/experience/runtime/loadingScript";
import { SceneStage } from "@/components/experience/runtime/SceneStage";
import { JourneyStops } from "@/components/experience/scroll/JourneyStops";
import { JourneyCaptions } from "@/components/experience/scroll/JourneyCaptions";
import { NextStop } from "@/components/experience/scroll/NextStop";
import { Wishes } from "@/components/experience/wishes/Wishes";
import { contactLinks, resumePath } from "@/content/contact";
import {
  getProject,
  PROJECTS,
  projectPath,
  toTanzaku,
} from "@/content/projects";
import { domainName, projectsIn, toolsIn } from "@/content/localized";
import { TOOLS, visibleDomains } from "@/content/tools";
import { localePath, TEXTS, type Locale } from "@/i18n/texts";

// One paper per project, and what its back shows. Only this much reaches the client:
// the case studies stay out of its bundle.
const PAPERS = PROJECTS.map((p) => {
  const { back } = toTanzaku(p);
  return {
    slug: p.slug,
    back: "src" in back ? { ...back, src: withBasePath(back.src) } : back,
  };
});
// What a paper shows, where the project's name is too long for it.
const PAPER_LABELS: Record<string, string> = {
  "portfolio-gisele": "Gisele Tavares",
};
const wishesIn = (locale: Locale) =>
  projectsIn(locale).map(({ slug, name, oneLiner }) => ({
    slug,
    name,
    label: PAPER_LABELS[slug] ?? name,
    oneLiner,
    href: withBasePath(localePath(locale, projectPath(slug))),
  }));

// Over the quiet views, a line each, like a title card. From the résumé
// (public/resume-portfolio-en.pdf) and the case studies: Delphos' Rust services,
// the Java APIs of Delphos and UP Barber, Caféy's ESP32 firmware; and the summary,
// "requirements, REST APIs, automated tests and technical documentation".
const CAPTIONS = ["grove", "profile"] as const;

// At the Horizon, these two are buttons; the others, plain links.
const BUTTONS: readonly string[] = ["email", "resume"];
const contactsIn = (locale: Locale) =>
  contactLinks(locale).sort(
    (a, b) => Number(BUTTONS.includes(b.id)) - Number(BUTTONS.includes(a.id)),
  );

// One constellation per domain, one star per tool. The list reads the same records,
// with the links to the section of each case study the usage comes from.
const constellationsIn = (locale: Locale) =>
  visibleDomains(TOOLS).map((domain) => ({
    domain,
    label: domainName(domain, locale),
    tools: toolsIn(locale).filter((t) => t.domain === domain),
  }));
const starsIn = (locale: Locale) =>
  constellationsIn(locale).map(({ tools, ...domain }) => ({
    ...domain,
    tools: tools.map(({ slug, role, name }) => ({ slug, role, name })),
  }));
const toolEntriesIn = (locale: Locale) =>
  constellationsIn(locale).map(({ tools, ...domain }) => ({
    ...domain,
    tools: tools.map(({ slug, name, role, usage, source, projects }) => ({
      slug,
      name,
      main: role === "main",
      usage,
      projects: projects.map((p) => ({
        name: getProject(p)?.name ?? p,
        href: withBasePath(
          localePath(locale, `${projectPath(p)}#${p}-${source}`),
        ),
      })),
    })),
  }));

// The host compresses the models, so the browser is not told their real size.
const MODEL_BYTES = [
  "environment/grove-environment.glb",
  "environment/sakura.glb",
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
export function Home({ locale }: { locale: Locale }) {
  const { skip, menu, simple, stops, hero, captions, wishes, horizon } = TEXTS[locale];
  const papers = wishesIn(locale);
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: LOADING_SCRIPT }} />
      <LoadingScreen modelBytes={MODEL_BYTES} />
      <a className="skip-link" href="#main">
        {skip}
      </a>
      <HeaderVisibility />
      <header className="site-header">
        <a className="site-mark" href="#arrival">
          Vitor Tavares
        </a>
        <div className="header-tools">
          <LanguageLink locale={locale} path="/" />
          <SoundControl />
          <SiteMenu>
            <nav aria-label={menu.nav}>
              <ul>
                <li>
                  <a href="#arrival">
                    <ByVersion scene={menu.arrival} simple={simple.arrival} />
                  </a>
                </li>
                <li className="scene-only">
                  <a href="#grove">{menu.grove}</a>
                </li>
                <li className="scene-only">
                  <a href="#profile">{menu.profile}</a>
                </li>
                <li>
                  <a href="#wishes">
                    <ByVersion scene={menu.wishes} simple={simple.wishes} />
                  </a>
                </li>
                <li>
                  <a href="#companion">
                    <ByVersion scene={menu.companion} simple={simple.companion} />
                  </a>
                </li>
                <li className="scene-only">
                  <a href="#katawaredoki">{menu.katawaredoki}</a>
                </li>
                <li>
                  <a href="#constellations">
                    <ByVersion scene={menu.constellations} simple={simple.constellations} />
                  </a>
                </li>
                <li>
                  <a href="#horizon">{menu.contact}</a>
                </li>
              </ul>
              <VersionSwitch />
            </nav>
          </SiteMenu>
        </div>
      </header>
      <main id="main">
        {/* One tall native-scroll track: the stage is sticky inside it and the
            journey camera follows the scroll position. The anchors are plain
            in-page destinations placed at each waypoint's scroll position, so
            direct navigation needs no scripting. */}
        <div id="arrival" className="journey">
          <div className="hero" data-journey-stage aria-hidden="true">
            <SceneStage papers={PAPERS} constellations={starsIn(locale)} />
          </div>
          <section className="hero-copy" aria-labelledby="hero-title">
            <h1 id="hero-title">Vitor Tavares</h1>
            <p className="lede">{hero.lede}</p>
            <div className="hero-actions">
              <a className="button" href="#wishes">
                {hero.work}
              </a>
              <a href={withBasePath(resumePath(locale))}>{hero.resume}</a>
              <MotionToggle />
            </div>
          </section>
          {CAPTIONS.map((id) => (
            <p key={id} className="journey-caption" data-caption={id}>
              {captions[id]}
            </p>
          ))}
          <JourneyCaptions />
          <NextStop />
          <JourneyStops />
          {DESTINATIONS.map((d) => (
            <span
              key={d.id}
              className="journey-stop"
              style={{ "--at": d.at } as React.CSSProperties}
              aria-hidden="true"
            />
          ))}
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
              <h2 className="visually-hidden">{stops[d.id] ?? d.id}</h2>
            </div>
          ))}
        </div>
        {/* These lie over the end of the track (globals.css, companion.module.css). */}
        <Wishes title={wishes.title(PROJECTS.length)} wishes={papers} />
        <Companion locale={locale} title={stops.companion} projects={papers} />
        <Constellations
          title={<ByVersion scene={stops.constellations} simple={simple.constellations} />}
          constellations={toolEntriesIn(locale)}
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
              <h2 id="horizon-title">{horizon.title}</h2>
              <ul className="contact-links" aria-label={horizon.contact}>
                {contactsIn(locale).map((l) => (
                  <li key={l.id}>
                    <a
                      className={BUTTONS.includes(l.id) ? "button" : undefined}
                      href={l.href}
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="horizon-foot">
                <p className="horizon-credit">
                  <BirdCredit locale={locale} /> <SoundCredit locale={locale} />
                </p>
                <MotionToggle />
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}

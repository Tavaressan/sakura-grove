"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import { useTexts } from "@/i18n/LocaleProvider";
import { Invitation } from "../runtime/Invitation";
import { setPointedTool, setSelectedTool } from "../scene/selectedTool";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { CONSTELLATIONS_ID, toolStarId } from "./ids";
import { starsHaveLeft } from "./leaving";
import { nearestStar } from "./nearestStar";
import { FIGURES, starOf } from "./skyMap";

/** What the list shows of a tool: its record, with the links resolved. */
export type ToolEntry = {
  slug: string;
  name: string;
  /** A main tool: two or more projects used it. */
  main: boolean;
  usage: string;
  projects: readonly { name: string; href: string }[];
};

/** A constellation: a domain and its tools, in drawing order. */
export type ConstellationEntry = {
  domain: string;
  /** Its name in the language of the page. */
  label: string;
  tools: readonly ToolEntry[];
};

const panelId = (slug: string) => `tool-${slug}`;

// The condition of globals.css for the buttons to lie over the stars of the scene.
const overStars = () =>
  document.documentElement.matches(
    '[data-stars="lit"]:has(.scene-stage[data-ready="true"])',
  );

const haveLeft = () => starsHaveLeft(readJourneyProgress());

/** Whether the buttons lie over their stars now (scene/Stars.tsx sets the attribute). */
const starsShow = (section: RefObject<HTMLElement | null>) =>
  overStars() && section.current?.dataset.inView === "true" && !haveLeft();

/**
 * The tools: a plain list of the constellations and their tools, at the end of the
 * journey. While the stars shine in the scene, each tool's button lies over its star
 * (scene/Stars.tsx): pointing at it brightens the star and its constellation and shows their
 * names, which are hidden otherwise, and selecting it opens its panel. On the way to the horizon the buttons leave, and an open
 * panel closes. Without the stars, every panel shows.
 */
export function Constellations({
  title,
  constellations,
}: {
  title: ReactNode;
  constellations: readonly ConstellationEntry[];
}) {
  const { stars } = useTexts();
  const section = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  // Not `:hover`: a phone keeps it on the last star tapped, and its names would stay.
  const [pointed, setPointed] = useState<string | null>(null);
  const left = useSyncExternalStore(
    subscribeJourneyProgress,
    haveLeft,
    () => false,
  );
  if (left && selected) setSelected(null);

  // The focus may be on a star or in the panel, which are hidden now: it stays in the
  // section, so the next Tab goes on to the horizon.
  useLayoutEffect(() => {
    if (
      left &&
      overStars() &&
      section.current?.contains(document.activeElement)
    )
      section.current.focus({ preventScroll: true });
  }, [left]);
  useEffect(() => {
    setSelectedTool(selected);
    return () => setSelectedTool(null);
  }, [selected]);
  useEffect(() => {
    setPointedTool(pointed);
    return () => setPointedTool(null);
  }, [pointed]);
  // The panel is a dialog, but not a modal one: the focus goes into it when it
  // opens, and may leave it.
  useEffect(() => {
    if (selected)
      document
        .getElementById(panelId(selected))
        ?.focus({ preventScroll: true });
  }, [selected]);

  // A finger is wider than a star: a tap in the sky beside them picks the nearest. The
  // listener is on the scene, which such a tap reaches, and not on the document: Safari
  // on a phone only makes a click of a tap on an element that listens to it.
  useEffect(() => {
    const scene = document.querySelector<HTMLElement>(".scene-stage");
    let byFinger = false;
    const onPointerDown = (e: PointerEvent) => {
      byFinger = e.pointerType === "touch";
    };
    const onTap = (e: MouseEvent) => {
      if (!byFinger || !starsShow(section)) return;
      const buttons = section.current!.querySelectorAll(".tool-star");
      const places = Array.from(buttons, (button) => {
        const { left, top, width, height } = button.getBoundingClientRect();
        return { button, x: left + width / 2, y: top + height / 2 };
      });
      const star = nearestStar(places, e.clientX, e.clientY);
      if (star) setSelected(star.button.id.slice(toolStarId("").length));
    };
    scene?.addEventListener("pointerdown", onPointerDown);
    scene?.addEventListener("click", onTap);
    return () => {
      scene?.removeEventListener("pointerdown", onPointerDown);
      scene?.removeEventListener("click", onTap);
    };
  }, []);

  /** The star of a tool stops shining when the pointer or the focus leaves its button. */
  const unpoint = (slug: string) =>
    setPointed((now) => (now === slug ? null : now));
  const isLit = (slug: string) => slug === selected || slug === pointed;

  // Back to the star: the focus may be in the panel that is about to be hidden.
  const close = () => {
    if (!selected) return;
    document.getElementById(toolStarId(selected))?.focus();
    setSelected(null);
  };

  return (
    <section
      ref={section}
      id={CONSTELLATIONS_ID}
      className="constellations"
      aria-labelledby="constellations-title"
      data-left={left}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <div className="constellations-screen">
        <div className="constellations-intro">
          <h2 id="constellations-title">{title}</h2>
          <Invitation text={stars.invitation} />
        </div>
        <ul className="constellation-list">
          {constellations.map(({ domain, label, tools }) => (
            <li
              key={domain}
              className="constellation"
              data-lit={tools.some(({ slug }) => isLit(slug))}
            >
              <h3 className="constellation-name">{label}</h3>
              {/* The names written in the sky (scene/Stars.tsx): the headings and the
                  buttons already name them for assistive tech. */}
              <span
                className="sky-name sky-domain"
                data-sky-name={`domain:${domain}`}
                aria-hidden="true"
              >
                {label}
                <small>{FIGURES[domain]?.constellation}</small>
              </span>
              <ul>
                {tools.map(({ slug, name, main, usage, projects }) => (
                  <li
                    key={slug}
                    className="tool"
                    data-main={main}
                    data-selected={selected === slug}
                    data-lit={isLit(slug)}
                  >
                    <button
                      type="button"
                      id={toolStarId(slug)}
                      className="tool-star"
                      aria-expanded={selected === slug}
                      aria-controls={panelId(slug)}
                      onPointerEnter={() => setPointed(slug)}
                      onPointerLeave={() => unpoint(slug)}
                      onFocus={(e) => {
                        // Not the focus that a closed panel gives back to a mouse.
                        if (!e.currentTarget.matches(":focus-visible")) return;
                        setPointed(slug);
                        // Wherever the visitor is, bring the stars into view.
                        if (overStars()) section.current?.scrollIntoView();
                      }}
                      onBlur={() => unpoint(slug)}
                      onClick={() =>
                        setSelected(selected === slug ? null : slug)
                      }
                    >
                      {name}
                    </button>
                    <span
                      className="sky-name sky-tool"
                      data-sky-name={slug}
                      aria-hidden="true"
                    >
                      {name}
                    </span>
                    {/* Without the stars every panel shows, as plain content: only
                        the open one is a dialog. */}
                    <div
                      id={panelId(slug)}
                      className="tool-panel"
                      role={selected === slug ? "dialog" : undefined}
                      aria-labelledby={
                        selected === slug ? `${panelId(slug)}-name` : undefined
                      }
                      tabIndex={-1}
                    >
                      <p className="tool-domain" aria-hidden="true">
                        {label}
                      </p>
                      <p className="tool-place">
                        <span aria-hidden="true">★</span> {starOf(domain, slug)}
                      </p>
                      <h4 id={`${panelId(slug)}-name`}>{name}</h4>
                      <p>{usage}</p>
                      <p>
                        {stars.usedIn}{" "}
                        {projects.map(({ name, href }, i) => (
                          <span key={href}>
                            {i > 0 &&
                              (i === projects.length - 1 ? stars.and : ", ")}
                            <a href={href}>{name}</a>
                          </span>
                        ))}
                        .
                      </p>
                      {/* As outras ferramentas da constelação: no celular as estrelas delas ficam
                          perto demais para o dedo escolher bem. */}
                      {tools.length > 1 && (
                        <ul
                          className="tool-siblings"
                          aria-label={stars.alsoIn(label)}
                        >
                          {tools.map((t) => (
                            <li key={t.slug}>
                              <button
                                type="button"
                                aria-current={t.slug === slug || undefined}
                                onClick={() => setSelected(t.slug)}
                              >
                                {t.name}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <button
                        type="button"
                        className="tool-close"
                        aria-label={stars.close}
                        onClick={close}
                      >
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="m3.5 3.5 9 9m0-9-9 9" />
                        </svg>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

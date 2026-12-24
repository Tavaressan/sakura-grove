"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { Invitation } from "../runtime/Invitation";
import {
  pointedTool,
  setPointedTool,
  setSelectedTool,
} from "../scene/selectedTool";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { CONSTELLATIONS_ID, toolStarId } from "./ids";
import { starsHaveLeft } from "./leaving";
import { nearestStar } from "./nearestStar";

/** What the list shows of a tool: its record, with the links resolved. */
export type ToolEntry = {
  slug: string;
  name: string;
  /** A main tool: its name is written beside its star. */
  main: boolean;
  usage: string;
  projects: readonly { name: string; href: string }[];
};

/** A constellation: a domain and its tools, in drawing order. */
export type ConstellationEntry = {
  domain: string;
  tools: readonly ToolEntry[];
};

const INVITATION = {
  plain: "Each star is a tool I have used in my projects.",
  touch: "Each star is a tool. Tap one to see where I used it.",
  mouse: "Each star is a tool. Click one to see where I used it.",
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

/** The star of a tool stops shining when the pointer or the focus leaves its button. */
const unpoint = (slug: string) => {
  if (pointedTool() === slug) setPointedTool(null);
};

/**
 * The tools: a plain list of the constellations and their tools, at the end of the
 * journey. While the stars shine in the scene, each tool's button lies over its star
 * (scene/Stars.tsx): pointing at it brightens the star and its constellation, and
 * selecting it opens its panel. On the way to the horizon the buttons leave, and an open
 * panel closes. Without the stars, every panel shows.
 */
export function Constellations({
  title,
  constellations,
}: {
  title: string;
  constellations: readonly ConstellationEntry[];
}) {
  const section = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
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
  useEffect(() => () => setPointedTool(null), []);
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
      const stars = Array.from(buttons, (button) => {
        const { left, top, width, height } = button.getBoundingClientRect();
        return { button, x: left + width / 2, y: top + height / 2 };
      });
      const star = nearestStar(stars, e.clientX, e.clientY);
      if (star) setSelected(star.button.id.slice(toolStarId("").length));
    };
    scene?.addEventListener("pointerdown", onPointerDown);
    scene?.addEventListener("click", onTap);
    return () => {
      scene?.removeEventListener("pointerdown", onPointerDown);
      scene?.removeEventListener("click", onTap);
    };
  }, []);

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
          <Invitation text={INVITATION} />
        </div>
        <ul className="constellation-list">
          {constellations.map(({ domain, tools }) => (
            <li key={domain} className="constellation">
              <h3 className="constellation-name">{domain}</h3>
              {/* The names written in the sky (scene/Stars.tsx): the headings and the
                  buttons already name them for assistive tech. */}
              <span
                className="sky-name sky-domain"
                data-sky-name={`domain:${domain}`}
                aria-hidden="true"
              >
                {domain}
              </span>
              <ul>
                {tools.map(({ slug, name, main, usage, projects }) => (
                  <li
                    key={slug}
                    className="tool"
                    data-main={main}
                    data-selected={selected === slug}
                  >
                    <button
                      type="button"
                      id={toolStarId(slug)}
                      className="tool-star"
                      aria-expanded={selected === slug}
                      aria-controls={panelId(slug)}
                      onPointerEnter={() => setPointedTool(slug)}
                      onPointerLeave={() => unpoint(slug)}
                      onFocus={(e) => {
                        setPointedTool(slug);
                        // Wherever the visitor is, bring the stars into view.
                        if (
                          overStars() &&
                          e.currentTarget.matches(":focus-visible")
                        ) {
                          section.current?.scrollIntoView();
                        }
                      }}
                      onBlur={() => unpoint(slug)}
                      onClick={() =>
                        setSelected(selected === slug ? null : slug)
                      }
                    >
                      {name}
                    </button>
                    {main && (
                      <span
                        className="sky-name sky-tool"
                        data-sky-name={slug}
                        aria-hidden="true"
                      >
                        {name}
                      </span>
                    )}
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
                        {domain}
                      </p>
                      <h4 id={`${panelId(slug)}-name`}>{name}</h4>
                      <p>{usage}</p>
                      <p>
                        Used in{" "}
                        {projects.map(({ name, href }, i) => (
                          <span key={href}>
                            {i > 0 &&
                              (i === projects.length - 1 ? " and " : ", ")}
                            <a href={href}>{name}</a>
                          </span>
                        ))}
                        .
                      </p>
                      <button
                        type="button"
                        className="tool-close"
                        onClick={close}
                      >
                        Close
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

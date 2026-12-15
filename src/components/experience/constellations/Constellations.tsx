"use client";

import { useEffect, useRef, useState } from "react";
import {
  pointedTool,
  setPointedTool,
  setSelectedTool,
} from "../scene/selectedTool";
import { CONSTELLATIONS_ID, toolStarId } from "./ids";

/** What the list shows of a tool: its record, with the links resolved. */
export type ToolEntry = {
  slug: string;
  name: string;
  usage: string;
  projects: readonly { name: string; href: string }[];
};

/** A constellation: a domain and its tools, in drawing order. */
export type ConstellationEntry = {
  domain: string;
  tools: readonly ToolEntry[];
};

const panelId = (slug: string) => `tool-${slug}`;

// The condition of globals.css for the buttons to lie over the stars of the scene.
const overStars = () =>
  document.documentElement.matches(
    '[data-stars="lit"]:has(.scene-stage[data-ready="true"])',
  );

/** The star of a tool stops shining when the pointer or the focus leaves its button. */
const unpoint = (slug: string) => {
  if (pointedTool() === slug) setPointedTool(null);
};

/**
 * The tools: a plain list of the constellations and their tools, at the end of the
 * journey. While the stars shine in the scene, each tool's button lies over its star
 * (scene/Stars.tsx): pointing at it brightens the star and its constellation, and
 * selecting it opens its panel. Without them, every panel shows.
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

  useEffect(() => {
    setSelectedTool(selected);
    return () => setSelectedTool(null);
  }, [selected]);
  useEffect(() => () => setPointedTool(null), []);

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
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <div className="constellations-screen">
        <div className="constellations-intro">
          <h2 id="constellations-title">{title}</h2>
          <p>Each star is a tool I have used in my projects.</p>
        </div>
        <ul className="constellation-list">
          {constellations.map(({ domain, tools }) => (
            <li key={domain} className="constellation">
              <h3 className="constellation-name">{domain}</h3>
              <ul>
                {tools.map(({ slug, name, usage, projects }) => (
                  <li
                    key={slug}
                    className="tool"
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
                    <div id={panelId(slug)} className="tool-panel">
                      <p className="tool-domain" aria-hidden="true">
                        {domain}
                      </p>
                      <h4>{name}</h4>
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

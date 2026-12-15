"use client";

import { useEffect, useRef, useState } from "react";
import { setSelectedTool } from "../scene/selectedTool";

/** What the list shows of a tool: its record, with the links resolved. */
export type ToolEntry = {
  slug: string;
  name: string;
  usage: string;
  projects: readonly { name: string; href: string }[];
};

const starId = (slug: string) => `star-${slug}`;
const panelId = (slug: string) => `tool-${slug}`;

// The condition of globals.css for the buttons to lie over the stars of the scene.
const overStars = () =>
  document.documentElement.matches(
    '[data-stars="lit"]:has(.scene-stage[data-ready="true"])',
  );

/**
 * The tools: a plain list, at the end of the journey. While the stars shine in the
 * scene, each tool's button lies over its star (scene/Stars.tsx), and selecting it
 * opens its panel; without them, every panel shows.
 *
 * VETOR-PLACEHOLDER(#81) the minimal panel: name, usage and project links.
 */
export function Constellations({
  title,
  tools,
}: {
  title: string;
  tools: readonly ToolEntry[];
}) {
  const section = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    setSelectedTool(selected);
    return () => setSelectedTool(null);
  }, [selected]);

  return (
    <section
      ref={section}
      id="constellations"
      className="constellations"
      aria-labelledby="constellations-title"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !selected) return;
        // The focus may be in the panel that is about to be hidden.
        document.getElementById(starId(selected))?.focus();
        setSelected(null);
      }}
    >
      <div className="constellations-screen">
        <div className="constellations-intro">
          <h2 id="constellations-title">{title}</h2>
          <p>Each star is a tool I have used in my projects.</p>
        </div>
        <ul>
          {tools.map(({ slug, name, usage, projects }) => (
            <li key={slug} className="tool" data-selected={selected === slug}>
              <button
                type="button"
                id={starId(slug)}
                className="tool-star"
                aria-expanded={selected === slug}
                aria-controls={panelId(slug)}
                onFocus={(e) => {
                  // Wherever the visitor is, bring the stars into view.
                  if (overStars() && e.currentTarget.matches(":focus-visible")) {
                    section.current?.scrollIntoView();
                  }
                }}
                onClick={() => setSelected(selected === slug ? null : slug)}
              >
                {name}
              </button>
              <div id={panelId(slug)} className="tool-panel">
                <h3>{name}</h3>
                <p>{usage}</p>
                <p>
                  Used in{" "}
                  {projects.map(({ name, href }, i) => (
                    <span key={href}>
                      {i > 0 && (i === projects.length - 1 ? " and " : ", ")}
                      <a href={href}>{name}</a>
                    </span>
                  ))}
                  .
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

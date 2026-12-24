"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { WAYPOINTS } from "../camera/waypoints";
import { Invitation } from "../runtime/Invitation";
import { setRevealedPaper } from "../scene/revealedPaper";

/** All the home page knows about a project; the rest is in its case study. */
export type Wish = {
  slug: string;
  name: string;
  /** What its paper shows: the name, or a shorter one. */
  label: string;
  oneLiner: string;
  href: string;
};

const INVITATION = {
  plain: "Pick a paper to see how it was built.",
  touch: "Tap a paper to see how it was built.",
  mouse: "Click a paper to see how it was built.",
};

const progressOf = (id: string) => WAYPOINTS.find((w) => w.id === id);

/** Where in the journey the section starts, as the camera leaves the view before,
    where the papers are, and where it ends, at the bird (globals.css). */
const { at, hold } = progressOf("profile") ?? { at: 0, hold: 0 };
const PLACE = {
  "--from": at + hold,
  "--at": progressOf("wishes")?.at,
  "--to": progressOf("companion")?.at,
} as CSSProperties;

const paperId = (slug: string) => `paper-${slug}`;

// The condition of globals.css for the links to lie over the papers of the scene.
const overPapers = () =>
  document.documentElement.matches(
    '[data-papers="hung"]:has(.scene-stage[data-ready="true"])',
  );

/** Leaves the paper focused, and in the address, so that going back returns to it. */
function remember(slug: string) {
  document.getElementById(paperId(slug))?.focus({ preventScroll: true });
  window.history.replaceState(window.history.state, "", `#${paperId(slug)}`);
}

/**
 * The projects: a plain list of links. While the papers hang in the scene, each link
 * lies over its own (scene/Tanabata.tsx), and the rest of its text is a card, shown
 * when the paper is pointed at, focused or tapped.
 */
export function Wishes({
  title,
  wishes,
}: {
  title: string;
  wishes: readonly Wish[];
}) {
  const section = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState<string | null>(null);
  const opens = useRef(true);

  useEffect(() => {
    setRevealedPaper(revealed);
    return () => setRevealedPaper(null);
  }, [revealed]);

  // Back from a case study: the address names the paper that opened it.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id.startsWith(paperId(""))) return;
    const link = document.getElementById(id);
    link?.blur(); // the browser may have focused it before there was a listener
    link?.focus({ preventScroll: true });
    section.current?.scrollIntoView({ behavior: "instant" });
  }, []);

  // A finger cannot hover: the first tap on a paper reveals it, the next one opens it.
  const onPointerDown = (e: PointerEvent, slug: string) => {
    opens.current =
      e.pointerType === "mouse" || revealed === slug || !overPapers();
  };

  const onClick = (e: MouseEvent, slug: string) => {
    const byKeyboard = e.detail === 0;
    if (byKeyboard || opens.current) {
      remember(slug);
    } else {
      e.preventDefault();
      setRevealed(slug);
    }
  };

  return (
    <section
      ref={section}
      id="wishes"
      className="wishes"
      style={PLACE}
      aria-labelledby="wishes-title"
      tabIndex={-1}
      onBlur={(e) => {
        const next = e.relatedTarget;
        if (next && !e.currentTarget.contains(next)) setRevealed(null);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !revealed) return;
        // The focus may be in the card that is about to be hidden.
        document.getElementById(paperId(revealed))?.focus();
        setRevealed(null);
      }}
    >
      <div className="wishes-stage">
        <div className="wishes-intro">
          <h2 id="wishes-title">{title}</h2>
          <Invitation text={INVITATION} />
        </div>
        <ul>
          {wishes.map(({ slug, name, label, oneLiner, href }) => (
            <li
              key={slug}
              className="wish"
              data-revealed={revealed === slug}
              onFocus={(e) => {
                setRevealed(slug);
                // Wherever the visitor is, bring the papers into view.
                if (overPapers() && e.target.matches(":focus-visible")) {
                  section.current?.scrollIntoView();
                }
              }}
            >
              <a
                id={paperId(slug)}
                className="wish-paper"
                href={href}
                aria-describedby={`${paperId(slug)}-line`}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setRevealed(slug);
                }}
                onPointerDown={(e) => onPointerDown(e, slug)}
                onClick={(e) => onClick(e, slug)}
              >
                {label}
              </a>
              <div className="wish-card">
                <p className="wish-name" aria-hidden="true">
                  {name}
                </p>
                <p id={`${paperId(slug)}-line`}>{oneLiner}</p>
                <a
                  className="wish-open"
                  href={href}
                  aria-label={`Read the case study: ${name}`}
                  onClick={() => remember(slug)}
                >
                  Read the case study
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

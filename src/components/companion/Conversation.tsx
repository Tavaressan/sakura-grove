"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import { restsAt } from "@/components/experience/camera/arrival";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "@/components/experience/scroll/journeyProgress";
import { prose } from "@/components/prose";
import type { SearchResult, Suggestion } from "@/content/companion";
import styles from "./companion.module.css";
import { closesPanel } from "./leaving";

export type ProjectLink = { slug: string; name: string; href: string };

type Knowledge = typeof import("@/content/companion");

const PANEL = "companion-panel";

function Answer({
  result,
  projects,
}: {
  result: SearchResult;
  projects: readonly ProjectLink[];
}) {
  const known = result.kind === "answer";
  const paragraphs = (known ? result.answer : result.message)
    .split("\n\n")
    .map((text, i) => <p key={i}>{prose(text)}</p>);
  const about = projects.filter((p) => result.projects.includes(p.slug));
  const links = result.links.filter((l) => l.url);
  const closed = result.links.filter((l) => !l.url);

  return (
    <>
      {known && result.quoted ? (
        <>
          <p>From the {about[0]?.name} case study:</p>
          <blockquote>{paragraphs}</blockquote>
        </>
      ) : (
        paragraphs
      )}
      {about.length + links.length > 0 && (
        <ul className={styles.links} aria-label="Where to read more">
          {about.map((p) => (
            <li key={p.slug}>
              <a href={p.href}>{p.name} case study</a>
            </li>
          ))}
          {links.map((l) => (
            <li key={l.url}>
              <a href={l.url}>{l.label}</a>
            </li>
          ))}
        </ul>
      )}
      {closed.length > 0 && (
        <details>
          <summary>Sources without a link ({closed.length})</summary>
          <ul>
            {closed.map((l) => (
              <li key={l.label}>{l.label}</li>
            ))}
          </ul>
        </details>
      )}
      {known && (
        <p className={styles.note}>
          Reviewed on{" "}
          <time dateTime={result.reviewedOn}>{result.reviewedOn}</time>
        </p>
      )}
    </>
  );
}

/**
 * The card beside the bird, with the button, and the panel that takes its place: a
 * search over the written passages of src/content/companion, which are downloaded only
 * when it opens (ADR-0001). It is a popover, so the browser gives it Escape, the way
 * back for the focus, and closing on a press outside.
 */
export function Conversation({
  starters,
  projects,
  children,
}: {
  starters: readonly Suggestion[];
  projects: readonly ProjectLink[];
  /** The text of the card. */
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [knowledge, setKnowledge] = useState<Knowledge | null>(null);
  const [failed, setFailed] = useState(false);
  // Whether the camera rests at the bird: the card shows only then.
  const atBird = useSyncExternalStore(
    subscribeJourneyProgress,
    () => restsAt("companion", readJourneyProgress()),
    () => false,
  );
  // An object, so that asking the same thing again counts as new.
  const [asked, setAsked] = useState<{ question: string } | null>(null);

  const load = () => {
    if (knowledge) return;
    setFailed(false);
    import("@/content/companion").then(
      (loaded) => setKnowledge(loaded),
      () => setFailed(true),
    );
  };

  const ask = (question: string) => {
    setAsked({ question });
    load();
  };

  // To the question: it brings the answer into view and puts the phone's keyboard away.
  useEffect(() => {
    if (asked) heading.current?.focus();
  }, [asked]);

  // The link in the navigation goes to the bird, and opens the panel there. The way to the
  // next stop (NextStop.tsx), which handles its own press, only goes.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest('a[href="#companion"]');
      if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (!panel.current?.matches(":popover-open")) panel.current?.showPopover();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // The panel stays beside the bird: it goes when the camera leaves her, but not for the
  // soft keyboard (leaving.ts). Without the scene there is no journey, so it never does.
  useEffect(() => {
    const touch = window.matchMedia("(pointer: coarse)");
    let from = readJourneyProgress();
    return subscribeJourneyProgress((to) => {
      const typing = touch.matches && document.activeElement === field.current;
      const closes = closesPanel(from, to, typing);
      from = to;
      if (!closes) return;
      // Without the focus, which would go back to the button and bring the bird back.
      const active = document.activeElement;
      if (active instanceof HTMLElement && panel.current?.contains(active)) active.blur();
      panel.current?.hidePopover();
    });
  }, []);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    ask(String(new FormData(form).get("question")).trim());
    form.reset();
  };

  const result = asked && knowledge?.search(asked.question, knowledge.CORPUS);
  const offered =
    (result?.kind === "answer" ? result.related : result?.suggestions) ?? [];
  const questions = (offered.length > 0 ? offered : starters).filter(
    (s) => s.question !== asked?.question,
  );

  return (
    <>
      <div className={styles.screen} data-here={atBird}>
        <div className={styles.card}>
          {children}
          <button
            type="button"
            className={styles.control}
            popoverTarget={PANEL}
            aria-haspopup="dialog"
            onFocus={(e) => {
              // Wherever the visitor is, bring the bird into view.
              if (!e.currentTarget.matches(":focus-visible")) return;
              e.currentTarget.closest("section")?.scrollIntoView();
            }}
          >
            Ask Columbina
          </button>
        </div>
      </div>
      <div
        ref={panel}
        id={PANEL}
        className={styles.panel}
        popover="auto"
        role="dialog"
        aria-labelledby={`${PANEL}-title`}
        aria-describedby={`${PANEL}-about`}
        tabIndex={-1}
        onToggle={(e) => {
          // The sources in the answer also toggle.
          if (e.target !== e.currentTarget || e.newState !== "open") return;
          e.currentTarget.focus();
          load();
        }}
      >
        <div className={styles.header}>
          <h2 id={`${PANEL}-title`}>Ask Columbina</h2>
          <button type="button" popoverTarget={PANEL} popoverTargetAction="hide">
            Close
          </button>
        </div>
        <div className={styles.body}>
          <p id={`${PANEL}-about`} className={styles.note}>
            Not an AI: a search over written notes.
          </p>
          <noscript>
            <p>
              The search needs JavaScript. The case studies, where most of its
              answers come from, do not:
            </p>
            <ul>
              {projects.map((p) => (
                <li key={p.slug}>
                  <a href={p.href}>{p.name}</a>
                </li>
              ))}
            </ul>
          </noscript>
          <div className={styles.scripted}>
            {asked && (
              <h3 ref={heading} tabIndex={-1}>
                {asked.question}
              </h3>
            )}
            <div role="status" className={styles.answer}>
              {result ? (
                <Answer result={result} projects={projects} />
              ) : asked && failed ? (
                <p>
                  The notes could not be loaded. Check your connection.{" "}
                  <button type="button" onClick={() => ask(asked.question)}>
                    Try again
                  </button>
                </p>
              ) : asked ? (
                <p>Loading the notes&hellip;</p>
              ) : null}
            </div>
            {asked && <h3>You could also ask</h3>}
            <ul className={styles.questions}>
              {questions.map(({ id, question }) => (
                <li key={id}>
                  <button type="button" onClick={() => ask(question)}>
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <form className={styles.form} onSubmit={onSubmit}>
          <label htmlFor={`${PANEL}-question`}>Or ask in your own words</label>
          <input
            ref={field}
            id={`${PANEL}-question`}
            name="question"
            type="text"
            required
            pattern=".*\S.*"
            title="Write a question"
            maxLength={300}
            autoComplete="off"
            enterKeyHint="search"
          />
          <button type="submit">Ask</button>
        </form>
      </div>
    </>
  );
}

"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
} from "react";
import { nextStopAt, nextStopShows } from "../camera/arrival";
import { DESTINATIONS, DESTINATION_LABELS } from "../camera/waypoints";
import { readJourneyProgress, subscribeJourneyProgress } from "./journeyProgress";

/** Every text of this component. */
const TEXTS = {
  invitation: "Scroll to walk",
  next: (stop: string) => `Next: ${stop}`,
};

const OPENING_NEXT = DESTINATIONS[1].id;
const LAST = DESTINATIONS[DESTINATIONS.length - 1].id;
/** The first stop that a page without the scene also has. */
const FIRST_SECTION = "wishes";
/** About as long as a press takes the camera to the next stop: the link waits for it. */
const TRAVEL_MS = 700;

const reduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const next = () => nextStopAt(readJourneyProgress(), reduced());
const shows = () => nextStopShows(readJourneyProgress(), reduced());

/** The petal that falls into the invitation (globals.css). */
const Petal = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M3 13.6C1.4 7.6 5 2.4 11.4 2.1L11.7 4.3L13.9 4.6C13.6 11 8.8 14.8 3 13.6Z" />
  </svg>
);

/**
 * The way on, one at a time: at the opening, an invitation to scroll; at every other
 * stop but the last, a petal alone, which opens under the pointer or the focus to name
 * the next one. Pressed, it goes there. It is a link to
 * the stop, and the page never moves by itself. Without the scene there is no walk to
 * invite to: a plain link to the first section takes its place (globals.css).
 */
export function NextStop() {
  const link = useRef<HTMLAnchorElement>(null);
  const ahead = useSyncExternalStore(
    subscribeJourneyProgress,
    next,
    () => OPENING_NEXT,
  );
  const shown = useSyncExternalStore(subscribeJourneyProgress, shows, () => true);
  // The stop last pressed for, told to assistive tech: the focus stays on the link.
  const [going, setGoing] = useState("");
  const [travelling, setTravelling] = useState(false);
  useEffect(() => {
    if (!travelling) return;
    const timer = setTimeout(() => setTravelling(false), TRAVEL_MS);
    return () => clearTimeout(timer);
  }, [travelling]);

  // At the last stop the link goes: a focus left on it moves on to that section.
  useEffect(() => {
    if (!ahead && document.activeElement === link.current)
      document.getElementById(LAST)?.focus({ preventScroll: true });
  }, [ahead]);

  const stop = ahead ?? LAST;
  const label = DESTINATION_LABELS[stop];
  const opening = stop === OPENING_NEXT;

  // As the link would, but it keeps the focus, so that the next press goes one stop on.
  const go = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    document.getElementById(stop)?.scrollIntoView();
    setGoing(label);
    setTravelling(true);
  };

  return (
    <>
      <a
        ref={link}
        className="next-stop"
        href={`#${stop}`}
        data-shown={shown && !travelling}
        data-opening={opening}
        onClick={go}
      >
        <Petal />
        <span className="next-stop-label">
          <span>
            {opening ? (
              <>
                {TEXTS.invitation}
                <span className="visually-hidden">. {TEXTS.next(label)}</span>
              </>
            ) : (
              TEXTS.next(label)
            )}
          </span>
        </span>
      </a>
      <a className="next-stop" data-plain href={`#${FIRST_SECTION}`}>
        {TEXTS.next(DESTINATION_LABELS[FIRST_SECTION])}
      </a>
      <span className="visually-hidden" role="status">
        {going}
      </span>
    </>
  );
}

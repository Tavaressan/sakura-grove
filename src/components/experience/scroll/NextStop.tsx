"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { useTexts } from "@/i18n/LocaleProvider";
import {
  nextStopAt,
  nextStopShows,
  previousStopAt,
  previousStopShows,
} from "../camera/arrival";
import { DESTINATIONS } from "../camera/waypoints";
import { usePointerInUse, type PointerInUse } from "../runtime/pointer";
import { travel } from "./glide";
import {
  journeyRange,
  readJourneyProgress,
  subscribeJourneyProgress,
} from "./journeyProgress";

const OPENING_NEXT = DESTINATIONS[1].id;
const LAST = DESTINATIONS[DESTINATIONS.length - 1].id;

/** Quanto (ms) a câmera descansa numa parada até a seta dizer o nome da próxima. */
const NAMED_AFTER = 4000;

const reduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const next = () => nextStopAt(readJourneyProgress(), reduced());
const shows = () => nextStopShows(readJourneyProgress(), reduced());
const previous = () => previousStopAt(readJourneyProgress(), reduced());
const backShows = () => previousStopShows(readJourneyProgress(), reduced());

/** How to move, as the device does it: a finger that slides up, or a wheel that turns. */
const Gesture = ({ pointer }: { pointer: PointerInUse }) =>
  pointer === "touch" ? (
    <svg className="gesture" data-gesture="swipe" viewBox="0 0 24 36" aria-hidden="true">
      <path className="gesture-way" d="M8.5 7.5 12 4l3.5 3.5M12 4v13" />
      <path
        className="gesture-hand"
        d="M10.2 25.5v-9.2a1.8 1.8 0 0 1 3.6 0v6l4 .9c1.3.3 2.1 1.5 1.9 2.8l-.7 4.1c-.2 1.6-1.6 2.7-3.2 2.7h-3.1c-1 0-1.9-.5-2.5-1.3l-3.7-5.2c-.5-.7-.4-1.6.2-2.1.6-.6 1.5-.6 2.1-.1z"
      />
    </svg>
  ) : (
    <svg className="gesture" data-gesture="wheel" viewBox="0 0 24 36" aria-hidden="true">
      <rect className="gesture-hand" x="5" y="2" width="14" height="22" rx="7" />
      <path className="gesture-wheel" d="M12 7v4" />
      <path className="gesture-way" d="m8.5 29.5 3.5 3.5 3.5-3.5" />
    </svg>
  );

const Chevron = ({ up = false }: { up?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={up ? "m5.5 15 6.5-6.5 6.5 6.5" : "m5.5 9 6.5 6.5L18.5 9"} />
  </svg>
);

/**
 * The way on, one stop at a time: at the opening, an invitation that shows the gesture;
 * at every other stop, an arrow down to the next one and an arrow up to the one before,
 * which open under the pointer or the focus to name it. The first time at a stop, the one
 * down opens by itself after a while. They are links to the stops;
 * pressed, the camera walks there (glide.ts). Without the scene there is no walk to
 * invite to, and none of them (globals.css).
 */
export function NextStop() {
  const { nextStop, stops } = useTexts();
  const pointer = usePointerInUse();
  const link = useRef<HTMLAnchorElement>(null);
  const back = useRef<HTMLAnchorElement>(null);
  const ahead = useSyncExternalStore(
    subscribeJourneyProgress,
    next,
    () => OPENING_NEXT,
  );
  const behind = useSyncExternalStore(subscribeJourneyProgress, previous, () => null);
  const shown = useSyncExternalStore(subscribeJourneyProgress, shows, () => true);
  const backShown = useSyncExternalStore(
    subscribeJourneyProgress,
    backShows,
    () => false,
  );
  // The stop last pressed for, told to assistive tech: the focus stays on the link.
  const [going, setGoing] = useState("");
  const [travelling, setTravelling] = useState(false);

  // At the last stop the link goes: a focus left on it moves on to that section. And at
  // the first one the way back goes: its focus stays in the pair.
  useEffect(() => {
    if (!ahead && document.activeElement === link.current)
      document.getElementById(LAST)?.focus({ preventScroll: true });
    if (!behind && document.activeElement === back.current)
      link.current?.focus({ preventScroll: true });
  }, [ahead, behind]);

  const stop = ahead ?? LAST;
  const label = stops[stop];
  const opening = stop === OPENING_NEXT;

  // Na primeira passagem por uma parada, o nome da próxima se abre sozinho, até a câmera
  // sair. `room` é a largura (px) que ele ocupa, para a seta de voltar abrir espaço.
  const words = useRef<HTMLSpanElement>(null);
  const passed = useRef({ before: new Set<string>(), here: "" });
  const [named, setNamed] = useState<{ stop: string; room: number } | null>(null);
  const resting = shown && !travelling && !opening;
  useEffect(() => {
    if (!resting) return;
    const { before, here } = passed.current;
    if (here && here !== stop) before.add(here);
    passed.current.here = stop;
    if (before.has(stop)) return;
    const timer = setTimeout(
      () => setNamed({ stop, room: words.current?.scrollWidth ?? 0 }),
      NAMED_AFTER,
    );
    return () => {
      clearTimeout(timer);
      setNamed(null);
    };
  }, [resting, stop]);
  const isNamed = named?.stop === stop;
  const first = DESTINATIONS[0].id;
  const backLabel = stops[behind ?? first];

  // As the link would, but it keeps the focus, so that the next press goes one stop on.
  const go = (e: MouseEvent, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const place = DESTINATIONS.find((d) => d.id === id)?.at ?? 0;
    setGoing(stops[id]);
    setTravelling(true);
    travel(place * journeyRange(), () => setTravelling(false));
  };

  return (
    <>
      <a
        ref={back}
        className="next-stop previous-stop"
        href={`#${behind ?? first}`}
        data-shown={backShown && !travelling}
        data-last={!ahead}
        data-aside={isNamed}
        style={{ "--room": `${named?.room ?? 0}px` } as CSSProperties}
        onClick={(e) => go(e, behind ?? first)}
      >
        <Chevron up />
        <span className="next-stop-label">
          <span>{nextStop.back(backLabel)}</span>
        </span>
      </a>
      <a
        ref={link}
        className="next-stop"
        href={`#${stop}`}
        data-shown={shown && !travelling}
        data-opening={opening}
        data-named={isNamed}
        onClick={(e) => go(e, stop)}
      >
        {opening ? <Gesture pointer={pointer} /> : <Chevron />}
        <span className="next-stop-label">
          <span ref={words}>
            {opening ? (
              <>
                {nextStop.invitation[pointer]}
                <span className="visually-hidden">. {nextStop.next(label)}</span>
              </>
            ) : (
              nextStop.next(label)
            )}
          </span>
        </span>
      </a>
      <span className="visually-hidden" role="status">
        {going}
      </span>
    </>
  );
}

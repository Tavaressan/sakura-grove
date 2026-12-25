"use client";

import { useEffect } from "react";
import { JOURNEY_LENGTH, scrolled, WAYPOINTS } from "../camera/waypoints";
import { subscribeLoading, sceneShows } from "../runtime/loading";
import { follow, isTravelling, stopGliding, travel } from "./glide";
import { JOURNEY_TRACK_ID, journeyRange } from "./journeyProgress";
import { createStopGate, restingPlace } from "./stopGate";

/** Below this height (px) the texts scroll inside the screen: the stops would cut them. */
const MIN_HEIGHT = 480;
/** Silence (ms) after which the visitor has let go of the wheel. */
const LET_GO = 170;
/** How far (share of the screen) a finger drags the page to mean the next stop. */
const DRAG = 0.08;
/** Distance (svh) between the places where a finger may leave the page, along the way. */
const REST_EVERY = 10;
/** A line of a wheel that counts in lines (Firefox), in px. */
const LINE = 40;

/** An open panel: over it, the grove behind stays where it is. */
const PANEL = ":popover-open";
const FIELDS = "input, textarea, select, [contenteditable]";

const inside = (target: EventTarget | null, selector: string) =>
  target instanceof Element && target.closest(selector) !== null;

/** Whether the pointer is over something that scrolls by itself (a panel, a list). */
function scrollsInside(target: EventTarget | null) {
  for (
    let el = target instanceof Element ? target : null;
    el && el !== document.body;
    el = el.parentElement
  ) {
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    if (/auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
  }
  return false;
}

/** Pinched, the page is larger than the screen: a scroll moves the screen over it. */
const pinched = () => (window.visualViewport?.scale ?? 1) > 1.01;

/** How far (px) a key scrolls the page; 0 for the others. */
function keyStep(e: KeyboardEvent) {
  const page = window.innerHeight * 0.875;
  if (e.key === "ArrowDown") return LINE;
  if (e.key === "ArrowUp") return -LINE;
  if (e.key === "PageDown") return page;
  if (e.key === "PageUp") return -page;
  if (e.key === " ") return e.shiftKey ? -page : page;
  return 0;
}

/**
 * Snap points along the whole way, besides those of the stops. With the stops alone, the
 * browser takes a slow drag back to the nearest one, and a stretch is longer than a finger
 * reaches: it would never leave. With these the page stays where the finger left it.
 */
function layRests(track: HTMLElement) {
  const rests = document.createElement("div");
  rests.setAttribute("aria-hidden", "true");
  for (let at = REST_EVERY; at < JOURNEY_LENGTH - 100; at += REST_EVERY) {
    const rest = document.createElement("span");
    rest.className = "journey-stop journey-rest";
    rest.style.setProperty("--at", String(scrolled(at)));
    rests.append(rest);
  }
  track.append(rests);
  return () => rests.remove();
}

/**
 * Makes the journey stop at its views: one scroll goes to the next one at most, and
 * another goes on. The wheel, the trackpad and the keys pass through the gate
 * (stopGate.ts); a finger has the browser's snap points (globals.css), which
 * `data-stops` on the root turns on, and the page goes the rest of the way when the
 * finger left it halfway. Off without the scene and on short screens, where the page
 * scrolls as any other. Links, the scroll bar, Home and End are never held.
 */
export function JourneyStops() {
  useEffect(() => {
    const root = document.documentElement;
    const coarse = window.matchMedia("(pointer: coarse)");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const gate = createStopGate();
    let timer = 0;

    const stops = () => WAYPOINTS.map(({ at }) => at * journeyRange());
    const update = () => {
      const copy = document.querySelector<HTMLElement>(".hero-copy");
      const fits = !copy || copy.offsetHeight <= window.innerHeight + 1;
      const on = sceneShows() && window.innerHeight >= MIN_HEIGHT && fits;
      if (on) root.dataset.stops = "on";
      else delete root.dataset.stops;
    };
    const works = () =>
      root.dataset.stops === "on" &&
      root.dataset.scene !== "static" &&
      !root.dataset.loading &&
      !coarse.matches &&
      !pinched();

    const push = (delta: number, starts?: boolean) => {
      if (isTravelling()) stopGliding();
      const byKey = starts !== undefined;
      const places = stops();
      const y = window.scrollY;
      const to = gate.push({ time: performance.now(), delta, y, starts }, places);
      follow(to);
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        // Com menos movimento a página só anda pela mão de quem visita.
        if (still.matches) return;
        const place = restingPlace(places, to, Math.sign(delta), window.innerHeight, byKey ? 0 : undefined);
        if (place !== null) travel(place);
      }, LET_GO);
    };

    const onWheel = (e: WheelEvent) => {
      if (e.defaultPrevented || e.ctrlKey || !works() || scrollsInside(e.target)) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
      e.preventDefault();
      if (inside(e.target, PANEL)) return;
      const unit = e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? window.innerHeight : 1;
      push(e.deltaY * unit);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      // O foco pode levar a página a outro lugar.
      if (e.key === "Tab") stopGliding();
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !works()) return;
      const delta = keyStep(e);
      if (!delta || scrollsInside(e.target)) return;
      if (inside(e.target, FIELDS) || inside(e.target, PANEL)) return;
      // O espaço aperta o botão que tem o foco.
      if (e.key === " " && inside(e.target, "button, summary")) return;
      e.preventDefault();
      push(delta, !e.repeat);
    };
    // O dedo: o navegador para na próxima parada ou antes dela, e aqui a página segue até lá
    // assim que descansa.
    let touch: { from: number; down: boolean } | null = null;
    const arrive = () => {
      if (!touch || touch.down || still.matches) return;
      const y = window.scrollY;
      const direction = Math.sign(y - touch.from);
      touch = null;
      const place = restingPlace(stops(), y, direction, window.innerHeight, DRAG);
      if (direction && place !== null) travel(place);
    };
    const onTouchStart = (e: TouchEvent) => {
      const here = root.dataset.stops === "on" && coarse.matches && !pinched() && !scrollsInside(e.target);
      touch = here ? { from: window.scrollY, down: true } : null;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!touch || e.touches.length) return;
      touch.down = false;
      clearTimeout(timer);
      timer = window.setTimeout(arrive, LET_GO);
    };
    const onScroll = () => {
      if (!touch || touch.down) return;
      clearTimeout(timer);
      timer = window.setTimeout(arrive, LET_GO);
    };
    // Um dedo, a barra de rolagem ou um clique: quem visita assume.
    const onPointerDown = () => {
      clearTimeout(timer);
      stopGliding();
      gate.reset();
    };

    // Um link acionado pelo teclado: a caminhada desfaria a rolagem do navegador até ele.
    const onClick = (e: MouseEvent) => {
      if (!e.defaultPrevented && inside(e.target, "a")) stopGliding();
    };

    const track = document.getElementById(JOURNEY_TRACK_ID);
    const liftRests = track ? layRests(track) : null;
    update();
    const unsubscribe = subscribeLoading(update);
    window.addEventListener("resize", update, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("click", onClick);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      stopGliding();
      unsubscribe();
      liftRests?.();
      window.removeEventListener("resize", update);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("click", onClick);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("scroll", onScroll);
      delete root.dataset.stops;
    };
  }, []);

  return null;
}

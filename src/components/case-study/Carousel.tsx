"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { withBasePath } from "@/basePath";
import { useTexts } from "@/i18n/LocaleProvider";
import type { Figure } from "@/content/projects";
import { carouselState, snapPositions, stepTarget, type CarouselState } from "./carousel";
import { Icon } from "./Icon";

// Scroll-snap nativo; setas e pontos só depois da hidratação. Sem JS, a
// trilha continua uma faixa horizontal que rola com o dedo ou o teclado.

const noop = () => () => {};

// Posições de parada: a trilha é o offsetParent dos slides (position: relative).
const positionsOf = (el: HTMLElement) =>
  snapPositions(
    [...el.children].map((li) => ({
      start: (li as HTMLElement).offsetLeft,
      width: (li as HTMLElement).offsetWidth,
    })),
    el.clientWidth,
    el.scrollWidth - el.clientWidth,
  );

export function Carousel({ figures, label }: { figures: readonly Figure[]; label: string }) {
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const track = useRef<HTMLUListElement>(null);
  const [state, setState] = useState<CarouselState>({ index: 0, atStart: true, atEnd: false });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      setState(
        carouselState({
          positions: positionsOf(el),
          scrollLeft: el.scrollLeft,
          maxScroll: el.scrollWidth - el.clientWidth,
        }),
      );
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    schedule();
    el.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const go = useCallback((i: number) => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: positionsOf(el)[i] ?? 0, behavior: reduce ? "auto" : "smooth" });
  }, []);

  const { caseStudy: texts } = useTexts();

  const step = (dir: 1 | -1) => {
    const el = track.current;
    if (el) go(stepTarget(positionsOf(el), el.scrollLeft, dir));
  };

  return (
    <section className="carousel" aria-roledescription="carousel" aria-label={label}>
      <ul ref={track} className="carousel-track" tabIndex={0} aria-label={texts.images}>
        {figures.map((f, i) => (
          <li
            key={f.src}
            role="group"
            aria-roledescription="slide"
            aria-label={texts.slide(i + 1, figures.length)}
            style={
              { "--ratio": f.width / f.height, "--width": `${f.width}px` } as React.CSSProperties
            }
          >
            <figure>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={withBasePath(f.src)}
                width={f.width}
                height={f.height}
                alt={f.alt}
                loading="lazy"
                decoding="async"
              />
              <figcaption>{f.caption}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
      {hydrated ? (
        <div className="carousel-controls">
          <button
            type="button"
            aria-label={texts.previous}
            disabled={state.atStart}
            onClick={() => step(-1)}
          >
            <Icon name="chevron-left" />
          </button>
          <div className="carousel-dots">
            {figures.map((f, i) => (
              <button
                key={f.src}
                type="button"
                aria-label={texts.showImage(i + 1, figures.length)}
                aria-current={state.index === i ? "true" : undefined}
                onClick={() => go(i)}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label={texts.nextImage}
            disabled={state.atEnd}
            onClick={() => step(1)}
          >
            <Icon name="chevron-right" />
          </button>
        </div>
      ) : null}
    </section>
  );
}

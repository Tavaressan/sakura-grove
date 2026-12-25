"use client";

import { useLayoutEffect } from "react";
import { useTexts } from "@/i18n/LocaleProvider";
import { readLoading, setLoading, useLoading } from "./loading";
import styles from "./LoadingScreen.module.css";
import { chooseSimple } from "./version";

/** How long a visitor who has seen the scene waits before the screen shows. */
const GRACE_MS = 1_500;
/** The fade in LoadingScreen.module.css. */
const FADE_MS = 800;
/** Part of the progress that is the code of the scene; the models are the rest. */
const CODE_PERCENT = 10;

const PETALS = [0, 1, 2, 3, 4];
const PETAL =
  "M0 -4C-8 -14 -24 -26 -23 -41C-22 -50 -12 -55 -5 -52L0 -45L5 -52C12 -55 22 -50 23 -41C24 -26 8 -14 0 -4Z";
/** Angle and length of each stamen. */
const STAMENS = [
  [4, 25],
  [33, 20],
  [70, 26],
  [103, 19],
  [141, 25],
  [176, 21],
  [214, 26],
  [249, 20],
  [286, 24],
  [322, 21],
];

/** Covers the page while the scene loads, with a flower that fills in. */
export function LoadingScreen({
  modelBytes,
}: {
  /** Size of the models that the scene waits for. */
  modelBytes: number;
}) {
  const { loading } = useTexts();
  const { open, code, environment, sakura, character, ready, failed } = useLoading();

  // Takes over from the inline script.
  useLayoutEffect(() => {
    const { dataset } = document.documentElement;
    dataset.loadingOwned = "true";
    if (dataset.loading !== "wait") {
      setLoading({ open: dataset.loading !== undefined });
      return;
    }
    const timer = setTimeout(() => {
      // Só abre se ninguém decidiu antes: sem WebGL, o SceneStage já fechou a tela.
      const { open, ready } = readLoading();
      if (open === null) setLoading({ open: !ready });
    }, GRACE_MS);
    return () => clearTimeout(timer);
  }, []);

  useLayoutEffect(() => {
    if (open === null) return;
    const { dataset } = document.documentElement;
    if (!open) {
      delete dataset.loading;
      return;
    }
    if (ready) {
      dataset.loading = "leaving";
      const timer = setTimeout(() => setLoading({ open: false }), FADE_MS);
      return () => clearTimeout(timer);
    }
    dataset.loading = failed ? "failed" : "show";
    const page = document.querySelectorAll<HTMLElement>(
      "body > :is(.skip-link, .site-header, main)",
    );
    page.forEach((element) => (element.inert = true));
    return () => page.forEach((element) => (element.inert = false));
  }, [open, ready, failed]);

  const models = Math.min(1, (environment + sakura + character) / modelBytes);
  const percent = code ? CODE_PERCENT + (100 - CODE_PERCENT) * models : 0;

  return (
    <div className={styles.screen}>
      <svg
        className={styles.flower}
        viewBox="-60 -60 120 120"
        aria-hidden="true"
      >
        <defs>
          <radialGradient
            id="loading-petal"
            gradientUnits="userSpaceOnUse"
            cx="0"
            cy="0"
            r="54"
          >
            <stop offset="0.1" stopColor="#ec9db5" />
            <stop offset="0.5" stopColor="#f7cfda" />
            <stop offset="1" stopColor="#fdeef1" />
          </radialGradient>
        </defs>
        {PETALS.map((i) => (
          <g key={i} transform={`rotate(${i * 72})`}>
            <path className={styles.outline} d={PETAL} />
            <path
              className={styles.petal}
              d={PETAL}
              style={{ opacity: Math.min(1, Math.max(0, percent / 20 - i)) }}
            />
          </g>
        ))}
        {STAMENS.map(([angle, length]) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path d={`M0 0V-${length}`} stroke="#d9819c" strokeWidth="0.8" />
            <circle cy={-length} r="1.7" fill="#e6b84f" />
          </g>
        ))}
        <circle r="4" fill="#e07f9e" />
      </svg>
      <p className={styles.name}>Vitor Tavares</p>
      <div className={styles.loading}>
        <p role="status">
          {percent < 85 ? loading.preparing : loading.almost}
        </p>
        <progress
          className="visually-hidden"
          aria-label={loading.progress}
          max={100}
          value={Math.floor(percent)}
        />
        <p className={styles.percent} aria-hidden="true">
          {Math.floor(percent)}%
        </p>
        <button
          type="button"
          className={styles.action}
          data-loading-close
          onClick={chooseSimple}
        >
          {loading.skip}
        </button>
      </div>
      <div className={styles.failed}>
        <p role="alert">{loading.failed}</p>
        <a className={styles.action} href="">
          {loading.retry}
        </a>
        <button
          type="button"
          className={styles.action}
          data-loading-close
          onClick={chooseSimple}
        >
          {loading.skip}
        </button>
      </div>
    </div>
  );
}

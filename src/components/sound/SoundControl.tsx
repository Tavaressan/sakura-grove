"use client";

import {
  type ChangeEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { withBasePath } from "@/basePath";
import { MUSIC } from "./credits";
import type { SoundEngine } from "./engine";
import { loadOnce } from "./loadOnce";
import { DEFAULT_SOUND, type SoundSettings } from "./settings";
import { useTexts } from "@/i18n/LocaleProvider";
import { setSoundSettings, soundSettings, subscribeSound } from "./store";

const PANEL = "sound-panel";
const SAKAMOTO = "https://www.youtube.com/watch?v=1OZDaRhHHyM";

// The server does not know the visitor's volumes; the sound is off either way.
const defaults = () => DEFAULT_SOUND;

const VOLUMES = ["ambience", "effects", "music"] as const;

function Speaker({ on }: { on: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
      <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
      {on ? (
        <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
      ) : (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      )}
    </svg>
  );
}

/**
 * The sound: a button in the header opens a small panel to turn it on and set the
 * volumes. Off on every visit until the visitor turns it on; the volumes are kept
 * (settings.ts). The sound itself (engine.ts) loads on that first turn.
 */
export function SoundControl() {
  const { sound } = useTexts();
  const settings = useSyncExternalStore(
    subscribeSound,
    soundSettings,
    defaults,
  );
  const [open, setOpen] = useState(false);
  const engine = useRef<Promise<SoundEngine | null> | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    void engine.current?.then((e) => e?.set(settings));
  }, [settings]);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const update = (next: Partial<SoundSettings>) =>
    setSoundSettings({ ...settings, ...next });

  const toggleSound = () => {
    const on = !settings.on;
    if (on && !engine.current) {
      // Made here, in the click: some browsers start audio only from one.
      const ctx = new AudioContext();
      const music = new Audio(withBasePath(`/sound/${MUSIC.file}`));
      music.loop = true;
      // Started and stopped in the click, so that iOS lets the engine play it later.
      music.play().catch(() => {});
      music.pause();
      loadOnce(
        engine,
        () =>
          import("./engine").then(({ startSound }) =>
            startSound(ctx, music, soundSettings()),
          ),
        (error) => {
          console.error("[SoundControl] the sound did not load", error);
          void ctx.close();
          setSoundSettings({ ...soundSettings(), on: false });
        },
      );
    }
    update({ on });
  };

  const onVolume =
    (key: (typeof VOLUMES)[number][0]) => (e: ChangeEvent<HTMLInputElement>) =>
      update({ [key]: Number(e.target.value) / 100 });

  const toggleOpen = () => {
    // One panel at a time: the menu closes.
    document
      .querySelector<HTMLDetailsElement>(".site-menu")
      ?.removeAttribute("open");
    setOpen(!open);
  };

  return (
    <div
      ref={root}
      className="sound-control"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        className="sound-button"
        aria-expanded={open}
        aria-controls={PANEL}
        onClick={toggleOpen}
      >
        <span className="visually-hidden">{sound.name}</span>
        <Speaker on={settings.on} />
      </button>
      <div id={PANEL} className="sound-panel" hidden={!open}>
        <button
          type="button"
          className="sound-switch"
          aria-pressed={settings.on}
          onClick={toggleSound}
        >
          {sound.name}
          <span aria-hidden="true">{settings.on ? sound.on : sound.off}</span>
        </button>
        {VOLUMES.map((key) => (
          <label key={key} className="sound-volume">
            <span>{sound[key]}</span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(settings[key] * 100)}
              onChange={onVolume(key)}
            />
          </label>
        ))}
        <p className="sound-link">
          <a href={SAKAMOTO} target="_blank" rel="noopener">
            Merry Christmas Mr. Lawrence
          </a>{" "}
          {sound.sakamoto}
        </p>
      </div>
    </div>
  );
}

// What the visitor chose for the sound (SoundControl.tsx). The volumes are kept across
// visits; the sound itself is not: every visit starts with it off, so nothing ever
// plays before the visitor turns it on in that visit.

type Store = Pick<Storage, "getItem" | "setItem">;

export type SoundSettings = {
  on: boolean;
  /** 0 to 1, each. */
  ambience: number;
  effects: number;
  music: number;
};

export const SOUND_KEY = "groveSound";

export const DEFAULT_SOUND: SoundSettings = {
  on: false,
  ambience: 0.6,
  effects: 0.6,
  music: 0.5,
};

const VOLUMES = ["ambience", "effects", "music"] as const;

const volume = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : fallback;

export function readSound(storage: Store | null): SoundSettings {
  let saved: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(SOUND_KEY) ?? "{}");
    if (parsed && typeof parsed === "object")
      saved = parsed as Record<string, unknown>;
  } catch {}
  const settings = { ...DEFAULT_SOUND };
  for (const k of VOLUMES) settings[k] = volume(saved[k], DEFAULT_SOUND[k]);
  return settings;
}

export function writeSound(storage: Store | null, settings: SoundSettings) {
  const { ambience, effects, music } = settings;
  try {
    storage?.setItem(SOUND_KEY, JSON.stringify({ ambience, effects, music }));
  } catch {}
}

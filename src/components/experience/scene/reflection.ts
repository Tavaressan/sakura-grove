// The lake answers a tool a moment after its star (blueprint S2): the reflection
// follows what the star showed a short while ago. Plain logic, so it is tested
// without a scene; StarReflection.tsx draws it.
import type { QualityProfile } from "../runtime/quality";
import { isToolLit } from "./selectedTool";

/** Seconds a tool stays lit, or unlit, before its reflection follows. */
export const REFLECTION_DELAY = 0.35;
/** Seconds for the reflection to brighten fully once it follows. */
const BRIGHTEN_TIME = 0.6;

/** What a tool's reflection follows, and how bright it is (0..1). */
export type Echo = {
  /** Whether the tool was lit at the last step. */
  lit: boolean;
  /** Seconds it has been so. */
  held: number;
  /** Whether the reflection shows it lit. */
  shown: boolean;
  glow: number;
};

/** The reflection of a tool that has been dark for a long time. */
export const stillEcho = (): Echo => ({
  lit: false,
  held: Infinity,
  shown: false,
  glow: 0,
});

/**
 * Steps a tool's reflection by `seconds`: once the tool has been lit (selected,
 * pointed at or focused, scene/selectedTool.ts) or dark for the delay, the
 * reflection turns toward it. Returns its glow.
 */
export function followStar(echo: Echo, slug: string, seconds: number) {
  const lit = isToolLit(slug);
  if (lit !== echo.lit) {
    echo.lit = lit;
    echo.held = 0;
  } else echo.held += seconds;
  if (echo.held >= REFLECTION_DELAY) echo.shown = lit;
  const step = seconds / BRIGHTEN_TIME;
  const target = echo.shown ? 1 : 0;
  echo.glow += Math.min(Math.max(target - echo.glow, -step), step);
  return echo.glow;
}

/** Whether the reflection sways with the water: never on a phone or with reduced motion (S5, S4). */
export const wobbles = (quality: QualityProfile, reducedMotion: boolean) =>
  quality.reflection === "wobbling" && !reducedMotion;

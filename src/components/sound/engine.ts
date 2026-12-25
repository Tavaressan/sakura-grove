// The sound of the journey, made in the browser with Web Audio, and the music file.
// SoundControl.tsx imports this only when the visitor turns the sound on, so a visit
// that never does loads none of it.
import { snapToWaypoint } from "../experience/camera/interpolate";
import { toolStarId } from "../experience/constellations/ids";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../experience/scroll/journeyProgress";
import { type AmbienceLayers, ambienceLayers, starsCameOut } from "./mix";
import type { SoundSettings } from "./settings";
import { createChimes, STAR_NOTES } from "./starChimes";

export type Cue = "reveal" | "open" | "close";

export type SoundEngine = {
  set(settings: SoundSettings): void;
  dispose(): void;
};

// Loudness of each part at full volume. Measured on recordings (docs/review/m06-17).
const AMBIENCE_GAIN = 0.7;
const EFFECTS_GAIN = 0.7;
const MUSIC_GAIN = 0.9;
const LAYER_GAIN: AmbienceLayers = {
  wind: 0.5,
  leaves: 0.06,
  birds: 0.6,
  insects: 0.06,
  water: 0.4,
};
/** Seconds for the layers to follow the journey: a crossfade, never a cut. */
const CROSSFADE = 1.2;
/** How far ahead the birds, insects and drops are scheduled, in seconds. */
const LOOKAHEAD = 0.5;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function noiseBuffer(ctx: AudioContext, seconds: number) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/**
 * Starts the sound. The context and the music's element come from the visitor's click
 * (SoundControl.tsx): some browsers let only a click start them.
 */
export function startSound(
  ctx: AudioContext,
  music: HTMLAudioElement,
  initial: SoundSettings,
): SoundEngine {
  let settings = initial;
  const now = () => ctx.currentTime;
  const gain = (value: number, to: AudioNode) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };

  const master = gain(0, ctx.destination);
  const ambience = gain(0, master);
  const effects = gain(0, master);
  const musicBus = gain(0, master);
  const layer = {
    wind: gain(0, ambience),
    leaves: gain(0, ambience),
    birds: gain(0, ambience),
    insects: gain(0, ambience),
    water: gain(0, ambience),
  };
  let levels = ambienceLayers(0);

  // Wind, leaves and water: one looped noise, filtered three ways.
  const noise = noiseBuffer(ctx, 4);
  const looped = (offset: number) => {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    source.start(0, offset);
    return source;
  };
  const filter = (type: BiquadFilterType, frequency: number, q = 0.7) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    return f;
  };

  const windFilter = filter("lowpass", 450);
  const gust = gain(0.5, layer.wind);
  looped(0).connect(windFilter).connect(gust);

  const rustle = gain(0, layer.leaves);
  looped(1.3)
    .connect(filter("bandpass", 2600, 0.9))
    .connect(filter("lowpass", 7000))
    .connect(rustle);

  // The water laps: a low noise that swells and ebbs slowly.
  const lap = gain(0.6, layer.water);
  const lfo = ctx.createOscillator();
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.value = 0.35;
  lfoDepth.connect(lap.gain);
  lfo.frequency.value = 0.16;
  lfo.connect(lfoDepth);
  lfo.start();
  looped(2.6).connect(filter("lowpass", 520)).connect(lap);

  // A short tone with a pitch glide, a quick attack and an exponential fall.
  const tone = (
    to: AudioNode,
    at: number,
    from: number,
    toFreq: number,
    length: number,
    peak: number,
    pan = 0,
  ) => {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const panner = ctx.createStereoPanner();
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(toFreq, at + length);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(
      peak,
      at + Math.min(0.012, length / 4),
    );
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    panner.pan.value = pan;
    osc.connect(env).connect(panner).connect(to);
    osc.start(at);
    osc.stop(at + length + 0.02);
  };

  // A bird sings a phrase of two to five notes, now and then; fewer as its layer fades.
  const bird = (at: number) => {
    const base = rand(2600, 4200);
    const pan = rand(-0.7, 0.7);
    const notes = Math.floor(rand(2, 6));
    let t = at;
    for (let i = 0; i < notes; i++) {
      const length = rand(0.05, 0.13);
      const f = base * rand(0.85, 1.2);
      tone(layer.birds, t, f, f * rand(0.75, 1.35), length, rand(0.3, 1), pan);
      t += length + rand(0.03, 0.11);
    }
    return t - at;
  };

  // A cricket: trills of three or four pulses on one high pitch.
  const crickets = [
    { pitch: 4400, pan: -0.5 },
    { pitch: 4950, pan: 0.45 },
  ];
  const cricket = (at: number, { pitch, pan }: (typeof crickets)[number]) => {
    const pulses = Math.random() < 0.5 ? 3 : 4;
    for (let i = 0; i < pulses; i++)
      tone(layer.insects, at + i * 0.045, pitch, pitch * 0.98, 0.03, 1, pan);
    return pulses * 0.045;
  };

  // A drop on the water, low and soft.
  const drop = (at: number) => {
    const f = rand(700, 1300);
    tone(layer.water, at, f, f * 1.8, 0.07, rand(0.15, 0.35), rand(-0.6, 0.6));
    return 0.07;
  };

  // Each voice keeps the time of its next sound; the timer schedules a little ahead.
  const voices = [
    { next: 0, layer: "birds" as const, play: bird, gap: () => rand(0.8, 3.5) },
    ...crickets.map((c) => ({
      next: 0,
      layer: "insects" as const,
      play: (at: number) => cricket(at, c),
      gap: () => rand(0.35, 0.9),
    })),
    { next: 0, layer: "water" as const, play: drop, gap: () => rand(1.5, 4) },
  ];
  let nextGust = 0;
  const tick = () => {
    const horizon = now() + LOOKAHEAD;
    for (const v of voices) {
      if (v.next < now()) v.next = now() + rand(0, 0.3);
      while (v.next < horizon) {
        // A fading layer thins out as well as quietens: the birds recede.
        const length = Math.random() < levels[v.layer] ? v.play(v.next) : 0;
        v.next += length + v.gap();
      }
    }
    if (now() >= nextGust) {
      // Gusts: the wind swells and the leaves rustle with it.
      const strength = rand(0.25, 1);
      gust.gain.setTargetAtTime(0.35 + 0.65 * strength, now(), 1.4);
      windFilter.frequency.setTargetAtTime(300 + 500 * strength, now(), 1.4);
      rustle.gain.setTargetAtTime(strength * strength, now(), 0.6);
      nextGust = now() + rand(1.5, 4);
    }
  };

  // The time of day of the journey, snapped with reduced motion as the camera is.
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let last = -1;
  const follow = (raw: number) => {
    const progress = reduced.matches ? snapToWaypoint(raw) : raw;
    // The first reading only places the sound; a reveal needs the visitor to travel.
    if (last >= 0 && starsCameOut(last, progress)) cue("reveal");
    last = progress;
    levels = ambienceLayers(progress);
    for (const k of Object.keys(layer) as (keyof AmbienceLayers)[])
      layer[k].gain.setTargetAtTime(
        levels[k] * LAYER_GAIN[k],
        now(),
        CROSSFADE / 3,
      );
  };

  // The music goes through the same graph, so that its volume works on every browser
  // (iOS ignores the volume of an <audio>).
  ctx.createMediaElementSource(music).connect(musicBus);

  // Cues: a soft bell, two partials, on the effects bus.
  let lastCue = { cue: "", at: 0 };
  const bell = (at: number, f: number, peak: number, length = 0.6) => {
    tone(effects, at, f, f, length, peak);
    tone(effects, at, f * 2.76, f * 2.76, length / 3, peak / 4);
  };
  const mayCue = (name: string) => {
    // Off, a cue would wait in the suspended context and sound on the next turn.
    if (!settings.on || document.visibilityState !== "visible") return false;
    // The same cue twice within a moment is one cue.
    if (lastCue.cue === name && now() - lastCue.at < 0.12) return false;
    lastCue = { cue: name, at: now() };
    return true;
  };
  const cue = (name: Cue) => {
    if (!mayCue(name)) return;
    const t = now() + 0.01;
    if (name === "reveal")
      [784, 988, 1175, 1568].forEach((f, i) => bell(t + i * 0.14, f, 0.2, 1.4));
    if (name === "open") {
      bell(t, 880, 0.25);
      bell(t + 0.07, 1319, 0.2);
    }
    if (name === "close") {
      bell(t, 1319, 0.18);
      bell(t + 0.07, 880, 0.16);
    }
  };

  // O sino de uma estrela, do lado da tela em que ela está.
  const chime = createChimes(ctx, effects);
  const STAR = {
    focus: { peak: 0.1, octave: 1 },
    open: { peak: 0.3, octave: 1 },
    close: { peak: 0.1, octave: 0.5 },
  };
  const ring = (star: Element, what: keyof typeof STAR) => {
    const note = STAR_NOTES.get(star.id.replace(toolStarId(""), ""));
    if (!note || !mayCue(`${what} ${star.id}`)) return;
    const { left, width } = star.getBoundingClientRect();
    const pan = ((left + width / 2) / window.innerWidth) * 2 - 1;
    const { peak, octave } = STAR[what];
    chime(note * octave, now() + 0.01, peak, Math.min(1, Math.max(-1, pan)) * 0.6);
  };

  follow(readJourneyProgress());
  const stopFollowing = subscribeJourneyProgress(follow);

  // The other cues come from the page, so that no other part knows about sound: a
  // star's button focused from the keyboard (a pointer selects instead), a star's
  // panel opening or closing, a popover (Columbina's panel) opening or closing. Never
  // on a pointer move.
  const onFocus = (e: FocusEvent) => {
    const star = (e.target as Element).closest?.(".tool-star");
    if (star?.matches(":focus-visible")) ring(star, "focus");
  };
  const onToggle = (e: Event) => {
    if (!(e.target as Element).matches?.("[popover]")) return;
    cue((e as ToggleEvent).newState === "open" ? "open" : "close");
  };
  const watch = new MutationObserver((records) => {
    const stars = records
      .map((r) => r.target as Element)
      .filter((el) => el.classList.contains("tool-star"));
    // De uma estrela a outra, uma fecha e outra abre: só a que abre soa.
    const opened = stars.find((el) => el.getAttribute("aria-expanded") === "true");
    if (opened) ring(opened, "open");
    else if (stars.length) ring(stars[0], "close");
  });
  watch.observe(document.body, {
    subtree: true,
    attributeFilter: ["aria-expanded"],
  });
  document.addEventListener("focusin", onFocus);
  document.addEventListener("toggle", onToggle, true);

  // Silent in a hidden tab; back where it was on return.
  let timer: ReturnType<typeof setInterval> | undefined;
  let stopping: ReturnType<typeof setTimeout> | undefined;
  const running = () => settings.on && document.visibilityState === "visible";
  const apply = () => {
    const t = now();
    ambience.gain.setTargetAtTime(settings.ambience * AMBIENCE_GAIN, t, 0.05);
    effects.gain.setTargetAtTime(settings.effects * EFFECTS_GAIN, t, 0.05);
    musicBus.gain.setTargetAtTime(settings.music * MUSIC_GAIN, t, 0.05);
    clearTimeout(stopping);
    if (running()) {
      void ctx.resume();
      void music.play().catch(() => {});
      master.gain.setTargetAtTime(1, t, 0.3);
      timer ??= setInterval(tick, 200);
      tick();
    } else {
      master.gain.setTargetAtTime(0, t, 0.08);
      // After the fade: nothing runs while the sound is off.
      stopping = setTimeout(() => {
        clearInterval(timer);
        timer = undefined;
        music.pause();
        void ctx.suspend();
      }, 400);
    }
  };
  document.addEventListener("visibilitychange", apply);
  apply();

  return {
    set(next) {
      settings = next;
      apply();
    },
    dispose() {
      clearInterval(timer);
      clearTimeout(stopping);
      stopFollowing();
      watch.disconnect();
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("toggle", onToggle, true);
      document.removeEventListener("visibilitychange", apply);
      music.pause();
      void ctx.close();
    },
  };
}

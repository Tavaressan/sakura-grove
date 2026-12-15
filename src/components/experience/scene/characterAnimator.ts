import {
  AnimationMixer,
  type AnimationAction,
  type AnimationClip,
  type Object3D,
} from "three";

/** The clips of the character model, by name (assets/blender/character/animation.py). */
export type CharacterState = "Idle" | "Walk" | "LookAtSakura" | "LyingDown";

type Clip = {
  /** Seconds to blend into this state. */
  fade: number;
  /** The clip plays once up to this time (s) and then repeats the rest of it. */
  hold: number;
  /** Left by playing it backward to the start: a lying man has to stand up first. */
  rewind?: boolean;
};

// Walk moves in place: the feet do not slide when the character travels at 0.8 m/s.
const CLIPS: Record<CharacterState, Clip> = {
  Idle: { fade: 0.9, hold: 0 },
  Walk: { fade: 0.9, hold: 0 },
  LookAtSakura: { fade: 0.7, hold: 2.6 },
  LyingDown: { fade: 0.9, hold: 9, rewind: true },
};

const REWIND_SPEED = 1.3;
/** Back to the start of the held part, where only the breathing has to be undone. */
const REWIND_HOLD_SPEED = 3;
/** Longest step (s), so nothing jumps when the tab comes back or a frame is slow. */
const MAX_STEP = 0.05;
/** Reduced motion still blends between section poses, but never loops a clip. */
const STILL_FADE = 1.2;

type Track = Clip & { action: AnimationAction; weight: number; from: number };

const smoothstep = (t: number) => t * t * (3 - 2 * t);

/**
 * The single writer of the rig, hat bone included. It keeps the time and the weight of
 * every clip itself (the weights always add up to 1), so a transition can be
 * interrupted or reversed at any moment without a jump.
 */
export class CharacterAnimator {
  private readonly root: Object3D;
  private readonly mixer: AnimationMixer;
  private readonly tracks = new Map<CharacterState, Track>();
  private wanted: Track | undefined;
  private current: Track | undefined;
  private fadeTime = 0;
  private still = false;

  constructor(root: Object3D, clips: readonly AnimationClip[]) {
    this.root = root;
    this.mixer = new AnimationMixer(root);
    for (const state of Object.keys(CLIPS) as CharacterState[]) {
      const clip = clips.find((c) => c.name === state);
      if (!clip) continue;
      const action = this.mixer.clipAction(clip).play();
      action.setEffectiveWeight(0);
      this.tracks.set(state, { ...CLIPS[state], action, weight: 0, from: 0 });
    }
  }

  /** Goes to a state. A missing clip falls back to Idle, then to the rest pose. */
  play(state: CharacterState) {
    this.wanted = this.tracks.get(state) ?? this.tracks.get("Idle");
  }

  /**
   * Starts in a state as if it had been playing for a while, at the start of its held
   * part: a direct link waits for no clip. Only before the first state; later, `play`.
   */
  settle(state: CharacterState) {
    this.play(state);
    if (this.current || !this.wanted) return;
    this.enter(this.wanted);
    this.wanted.action.time = this.wanted.hold;
  }

  /** Reduced motion: hold one pose per state instead of animating. */
  setStill(still: boolean) {
    this.still = still;
  }

  /** Call once per frame with the seconds since the last one. */
  update(delta: number) {
    if (this.still) this.pose(Math.min(delta, MAX_STEP));
    else this.animate(Math.min(delta, MAX_STEP));
    for (const t of this.tracks.values()) t.action.setEffectiveWeight(t.weight);
    this.mixer.update(0); // the times are already set; this only writes the pose
  }

  /** Puts the rig back in its rest pose: the loaded model is cached and may be reused. */
  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
  }

  private pose(step: number) {
    // A walk stopped halfway is not a pose to rest in.
    const walk = this.tracks.get("Walk");
    const track = this.wanted === walk ? this.tracks.get("Idle") : this.wanted;
    if (!track) return;
    if (track !== this.current) this.enter(track);
    track.action.time = track.hold;
    if (track.weight === 1) return;
    this.fadeTime += step;
    const u = smoothstep(Math.min(1, this.fadeTime / STILL_FADE));
    for (const t of this.tracks.values())
      t.weight = t === track ? t.from + (1 - t.from) * u : t.from * (1 - u);
  }

  private animate(step: number) {
    const leaving = this.wanted !== this.current;
    const rewinding = leaving && Boolean(this.current?.rewind);

    for (const t of this.tracks.values()) {
      const { action, hold } = t;
      if (t.weight === 0) continue;
      // Left by rewinding: it fades out where it ended, instead of starting over.
      if (t.rewind && t !== this.current) continue;
      let speed = 1;
      if (rewinding && t === this.current)
        speed = action.time > hold ? -REWIND_HOLD_SPEED : -REWIND_SPEED;
      const { duration } = action.getClip();
      const time = Math.max(0, action.time + step * speed);
      action.time =
        time < duration ? time : hold + ((time - hold) % (duration - hold));
    }

    if (leaving && !(rewinding && this.current && this.current.action.time > 0))
      this.enter(this.wanted);

    const to = this.current;
    if (!to || to.weight === 1) return;
    this.fadeTime += step;
    const u = smoothstep(Math.min(1, this.fadeTime / to.fade));
    for (const t of this.tracks.values())
      t.weight = t === to ? t.from + (1 - t.from) * u : t.from * (1 - u);
  }

  private enter(track: Track | undefined) {
    if (!track) return;
    const first = !this.current;
    if (track.weight === 0) track.action.time = 0; // otherwise it is still visible: go on
    if (first) track.weight = 1; // nothing to blend from
    for (const t of this.tracks.values()) t.from = t.weight;
    this.current = track;
    this.fadeTime = 0;
  }
}

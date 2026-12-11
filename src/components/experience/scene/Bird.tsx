import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { AnimationMixer, LoopOnce, MathUtils, Quaternion, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { snapToWaypoint } from "../camera/interpolate";
import { WAYPOINTS } from "../camera/waypoints";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { BIRD_FACING_Y, BIRD_MODEL_URL, BIRD_POSITION } from "./layout";

const COMPANION_AT = WAYPOINTS.find((w) => w.id === "companion")?.at;

/** A little slower than it was authored: a glance, not a twitch. */
const SPEED = 0.75;
/** Longest step (s), so nothing jumps when the tab comes back or a frame is slow. */
const MAX_STEP = 0.1;
/** How far she turns her head to face the visitor (radians), and how fast. */
const GAZE = -0.42;
const GAZE_RATE = 2.2;

const UP = new Vector3(0, 1, 0);

/**
 * Columbina, the companion, at rest on the Tanabata branch. When the visitor comes to
 * her, she turns her head to them and looks around once; then she keeps still.
 */
export function Bird() {
  const { scene, animations } = useLoader(GLTFLoader, BIRD_MODEL_URL);
  const update = useRef<(seconds: number) => void>(null);

  useLayoutEffect(() => {
    const mixer = new AnimationMixer(scene);
    mixer.timeScale = SPEED;
    // The clip starts and ends in the rest pose, where stopping it also leads.
    const glance = animations.find((c) => c.name === "Glance");
    const action = glance && mixer.clipAction(glance).setLoop(LoopOnce, 1);

    // The neck, which the clip leaves alone, turns around the vertical.
    const neck = scene.getObjectByName("Neck_M");
    const rest = neck?.quaternion.clone();
    const axis = UP.clone();
    if (neck?.parent) {
      const turned = new Quaternion();
      for (let o = neck.parent; o !== scene && o.parent; o = o.parent) {
        turned.premultiply(o.quaternion);
      }
      axis.applyQuaternion(turned.invert());
    }
    let gaze = 0;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let here = false;
    const onProgress = (progress: number) => {
      const was = here;
      here = snapToWaypoint(progress) === COMPANION_AT;
      if (here && !was && !reduced.matches) action?.reset().play();
    };
    const onPreference = () => {
      if (reduced.matches) action?.stop();
    };
    onProgress(readJourneyProgress());
    const unsubscribe = subscribeJourneyProgress(onProgress);
    reduced.addEventListener("change", onPreference);

    update.current = (seconds) => {
      mixer.update(seconds);
      // With reduced motion she is already looking.
      gaze = reduced.matches
        ? GAZE
        : MathUtils.damp(gaze, here ? GAZE : 0, GAZE_RATE, seconds);
      if (neck && rest) neck.quaternion.setFromAxisAngle(axis, gaze).multiply(rest);
    };
    return () => {
      unsubscribe();
      reduced.removeEventListener("change", onPreference);
      update.current = null;
      // The loaded model is cached and may be reused: leave it in its rest pose.
      mixer.stopAllAction();
      mixer.uncacheRoot(scene);
      if (neck && rest) neck.quaternion.copy(rest);
    };
  }, [scene, animations]);

  useFrame((_, delta) => update.current?.(Math.min(delta, MAX_STEP)));

  return (
    <group position={[...BIRD_POSITION]} rotation={[0, BIRD_FACING_Y, 0]}>
      <primitive object={scene} dispose={null} />
    </group>
  );
}

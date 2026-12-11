import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { AnimationMixer, LoopOnce } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { snapToWaypoint } from "../camera/interpolate";
import { WAYPOINTS } from "../camera/waypoints";
import {
  readJourneyProgress,
  subscribeJourneyProgress,
} from "../scroll/journeyProgress";
import { BIRD_FACING_Y, BIRD_MODEL_URL, BIRD_POSITION } from "./layout";

const WISHES_AT = WAYPOINTS.find((w) => w.id === "wishes")?.at;

/** A little slower than it was authored: a glance, not a twitch. */
const SPEED = 0.75;
/** Longest step (s), so nothing jumps when the tab comes back or a frame is slow. */
const MAX_STEP = 0.1;

/**
 * The companion, at rest on the Tanabata branch. Each time the visitor arrives there
 * it looks around once, and then keeps still.
 */
export function Bird() {
  const { scene, animations } = useLoader(GLTFLoader, BIRD_MODEL_URL);
  const mixer = useRef<AnimationMixer>(null);

  useLayoutEffect(() => {
    const glance = animations.find((c) => c.name === "Glance");
    if (!glance) return;
    const current = new AnimationMixer(scene);
    current.timeScale = SPEED;
    // The clip starts and ends in the rest pose, where stopping it also leads.
    const action = current.clipAction(glance).setLoop(LoopOnce, 1);
    mixer.current = current;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let here = false;
    const onProgress = (progress: number) => {
      const was = here;
      here = snapToWaypoint(progress) === WISHES_AT;
      if (here && !was && !reduced.matches) action.reset().play();
    };
    const onPreference = () => {
      if (reduced.matches) action.stop();
    };
    onProgress(readJourneyProgress());
    const unsubscribe = subscribeJourneyProgress(onProgress);
    reduced.addEventListener("change", onPreference);
    return () => {
      unsubscribe();
      reduced.removeEventListener("change", onPreference);
      mixer.current = null;
      // The loaded model is cached and may be reused: leave it in its rest pose.
      current.stopAllAction();
      current.uncacheRoot(scene);
    };
  }, [scene, animations]);

  useFrame((_, delta) => {
    mixer.current?.update(Math.min(delta, MAX_STEP));
  });

  return (
    <group position={[...BIRD_POSITION]} rotation={[0, BIRD_FACING_Y, 0]}>
      <primitive object={scene} dispose={null} />
    </group>
  );
}

import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import type { Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { QualityProfile } from "../runtime/quality";
import { TANABATA_MODEL_URL } from "./layout";
import { thinInstances } from "./thinInstances";

// Wind: the most a paper swings on its cord and turns around it, in radians.
const SWING = 0.045;
const TURN = 0.12;

/** A paper node, and the turn it was given on the branch. */
type Paper = { node: Object3D; yaw: number };

/** The same time always gives the same pose. The breeze crosses the branch in order. */
function sway({ node, yaw }: Paper, index: number, time: number) {
  const gust = 0.65 + 0.35 * Math.sin(time * 0.31 - index * 0.5);
  node.rotation.set(
    SWING * 0.7 * gust * Math.sin(time * 1.3 - index * 1.1),
    yaw + TURN * gust * Math.sin(time * 0.7 + index * 2.3),
    SWING * gust * Math.sin(time * 1.05 - index * 0.6),
  );
}

/**
 * The branch of the Wishes: one blank paper per project, left to right, in the order
 * of `papers`. Each paper node carries its project in `userData.slug`.
 */
export function Tanabata({
  papers,
  quality,
}: {
  /** Project slugs. */
  papers: readonly string[];
  quality: QualityProfile;
}) {
  const { scene } = useLoader(GLTFLoader, TANABATA_MODEL_URL);
  const hung = useRef<Paper[]>([]);
  const still = useRef(false);

  useLayoutEffect(
    () => thinInstances(scene, quality.environment),
    [scene, quality],
  );

  useLayoutEffect(() => {
    const all = scene.children
      .filter((node) => node.name.startsWith("Tanzaku_"))
      .map((node) => ({ node, yaw: node.rotation.y }));
    all.forEach(({ node }, i) => {
      node.visible = i < papers.length;
      node.userData.slug = papers[i];
    });
    hung.current = all.slice(0, papers.length);
    // The model is cached: leave the papers turned as they were loaded.
    return () => all.forEach(({ node, yaw }) => node.rotation.set(0, yaw, 0));
  }, [scene, papers]);

  useLayoutEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => {
      still.current = mq.matches;
    };
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useFrame(({ clock }) => {
    hung.current.forEach((paper, i) => {
      if (still.current) paper.node.rotation.set(0, paper.yaw, 0);
      else sway(paper, i, clock.elapsedTime);
    });
  });

  return <primitive object={scene} dispose={null} />;
}

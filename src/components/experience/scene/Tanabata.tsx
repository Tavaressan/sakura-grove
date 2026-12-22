import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { MathUtils, Mesh, Vector3, type Camera, type Object3D } from "three";
import { hasArrived } from "../camera/arrival";
import { drawnJourney } from "../camera/drawnJourney";
import { motionPaused } from "../runtime/motion";
import type { QualityProfile } from "../runtime/quality";
import { TANABATA_MODEL_URL } from "./layout";
import { ModelLoader } from "./ModelLoader";
import { revealedPaper } from "./revealedPaper";
import { thinInstances } from "./thinInstances";

// Wind: the most a paper swings on its cord and turns around it, in radians.
const SWING = 0.045;
const TURN = 0.12;

// Focus: seconds a paper takes to turn its other side to the visitor.
const REVEAL_TIME = 0.9;

// The sheet at the end of the cord, in meters (WIDTH and HEIGHT in
// assets/blender/environment/build_tanabata.py).
const SHEET_WIDTH = 0.075;
const SHEET_HEIGHT = 0.27;

type Paper = {
  node: Object3D;
  /** The turn it was given on the branch. */
  yaw: number;
  /** Lower edge of the sheet, from the node. */
  bottom: number;
  /** From 0, hanging, to 1, revealed. */
  reveal: number;
  /** Where its link was last placed: it is only written again when it moves. */
  place: string;
};

/** The number in `Tanzaku_N`; NaN for any other node. */
const paperNumber = (node: Object3D) =>
  Number(node.name.replace("Tanzaku_", ""));

/** The same time always gives the same pose. The breeze crosses the branch in order. */
function sway({ node, yaw }: Paper, index: number, time: number) {
  const gust = 0.65 + 0.35 * Math.sin(time * 0.31 - index * 0.5);
  node.rotation.set(
    SWING * 0.7 * gust * Math.sin(time * 1.3 - index * 1.1),
    yaw + TURN * gust * Math.sin(time * 0.7 + index * 2.3),
    SWING * gust * Math.sin(time * 1.05 - index * 0.6),
  );
}

/** Over its current pose, calms a revealed paper and turns it around its cord. */
function turn(paper: Paper, seconds: number) {
  const { node } = paper;
  const goal = node.userData.slug === revealedPaper() ? 1 : 0;
  const step = seconds / REVEAL_TIME;
  paper.reveal += MathUtils.clamp(goal - paper.reveal, -step, step);
  const eased = MathUtils.smootherstep(paper.reveal, 0, 1);
  node.rotation.x *= 1 - eased;
  node.rotation.y = MathUtils.lerp(node.rotation.y, Math.PI, eased);
  node.rotation.z *= 1 - eased;
}

const upper = new Vector3();
const lower = new Vector3();

/**
 * Lays the link of a paper over its sheet, where it hangs still (globals.css).
 * Returns the lower edge in pixels, or 0 if the paper is out of the view.
 */
function placeLink(
  paper: Paper,
  camera: Camera,
  size: { width: number; height: number },
) {
  const { position, userData } = paper.node;
  lower.set(position.x, position.y + paper.bottom, position.z);
  upper.copy(lower).setY(lower.y + SHEET_HEIGHT);
  lower.project(camera);
  upper.project(camera);
  if (lower.z > 1) return 0; // behind the camera
  const top = ((1 - upper.y) / 2) * size.height;
  const bottom = ((1 - lower.y) / 2) * size.height;
  const left = ((1 + lower.x) / 2) * size.width;
  const height = bottom - top;
  const width = (height * SHEET_WIDTH) / SHEET_HEIGHT;
  // How much of its face it shows as it turns: the name narrows with it.
  const face = Math.abs(
    Math.cos(MathUtils.smootherstep(paper.reveal, 0, 1) * Math.PI),
  );
  const place = [left, top, width, height, face * 100].map(Math.round).join();
  if (place !== paper.place) {
    paper.place = place;
    const style = document.getElementById(`paper-${userData.slug}`)
      ?.parentElement?.style;
    style?.setProperty("--x", `${left}px`);
    style?.setProperty("--y", `${top}px`);
    style?.setProperty("--w", `${width}px`);
    style?.setProperty("--h", `${height}px`);
    style?.setProperty("--face", face.toFixed(2));
  }
  return left > 0 && left < size.width ? bottom : 0;
}

/**
 * The branch of the Wishes: one blank paper per project, left to right, in the order
 * of `papers`. Each paper node carries its project in `userData.slug`, and turns when
 * the page reveals it.
 */
export function Tanabata({
  papers,
  quality,
}: {
  /** Project slugs. */
  papers: readonly string[];
  quality: QualityProfile;
}) {
  const { scene } = useLoader(ModelLoader, TANABATA_MODEL_URL);
  const hung = useRef<Paper[]>([]);
  const lowest = useRef(0);

  useLayoutEffect(
    () => thinInstances(scene, quality.environment),
    [scene, quality],
  );

  useLayoutEffect(() => {
    const all = scene.children
      .filter((node) => node instanceof Mesh)
      .filter((node) => paperNumber(node) > 0)
      .sort((a, b) => paperNumber(a) - paperNumber(b))
      .map((node) => {
        node.geometry.computeBoundingBox();
        return {
          node,
          yaw: node.rotation.y,
          bottom: node.geometry.boundingBox.min.y,
          reveal: 0,
          place: "",
        };
      });
    all.forEach(({ node }, i) => {
      node.visible = i < papers.length;
      node.userData.slug = papers[i];
    });
    hung.current = all.slice(0, papers.length);
    // Their links may lie over them now.
    const root = document.documentElement;
    root.dataset.papers = "hung";
    return () => {
      delete root.dataset.papers;
      // The model is cached: leave the papers as they were loaded.
      all.forEach(({ node, yaw }) => {
        node.rotation.set(0, yaw, 0);
        node.visible = true;
        delete node.userData.slug;
      });
    };
  }, [scene, papers]);

  useFrame(({ clock, camera, size }, delta) => {
    camera.updateMatrixWorld(); // it may have just moved
    let bottom = 0;
    // The card waits for the camera to reach the papers, not only to see them.
    let inView = hasArrived("wishes", drawnJourney());
    const still = motionPaused();
    hung.current.forEach((paper, i) => {
      if (still) paper.node.rotation.set(0, paper.yaw, 0);
      else sway(paper, i, clock.elapsedTime);
      turn(paper, still ? REVEAL_TIME : delta);
      const edge = placeLink(paper, camera, size);
      inView &&= edge > 0;
      bottom = Math.max(bottom, edge);
    });
    bottom = inView ? Math.round(bottom) : 0;
    if (bottom === lowest.current) return;
    lowest.current = bottom;
    const wishes = document.getElementById("wishes");
    if (!wishes) return;
    wishes.dataset.inView = String(inView);
    if (inView) wishes.style.setProperty("--papers-bottom", `${bottom}px`);
  });

  return <primitive object={scene} dispose={null} />;
}

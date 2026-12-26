import { useFrame, useLoader } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import {
  MathUtils,
  Mesh,
  Quaternion,
  Vector3,
  type Camera,
  type Object3D,
} from "three";
import { hasArrived, passes, restsAt } from "../camera/arrival";
import { drawnJourney } from "../camera/drawnJourney";
import { cutTransitions } from "../runtime/cutTransitions";
import { motionPaused } from "../runtime/motion";
import type { QualityProfile } from "../runtime/quality";
import { dressBark } from "./backdrop/bark";
import { TANABATA_MODEL_URL } from "./layout";
import { ModelLoader } from "./ModelLoader";
import {
  printBacks,
  SHEET_HEIGHT,
  SHEET_WIDTH,
  type HungPaper,
} from "./paperBacks";
import { paperCue, revealedPaper } from "./revealedPaper";
import { thinInstances } from "./thinInstances";
import { paperSway, WIND } from "./wind";

// Wind: the most a paper swings on its cord and turns around it, in radians.
const SWING = 0.045;
const TURN = 0.12;

// Focus: seconds a paper takes to turn its other side to the visitor.
const REVEAL_TIME = 0.9;

type Paper = {
  node: Mesh;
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

const tilt = new Quaternion();
const twist = new Quaternion();
const downwind = new Vector3();
const UP = new Vector3(0, 1, 0);

/**
 * The same wind time always gives the same pose. The shared wind (wind.ts) leans the
 * paper downwind and swings it, the gust crossing the branch paper by paper.
 */
function sway(paper: Paper, index: number, time: number) {
  const { node, yaw } = paper;
  const { lean, turn } = paperSway(
    time,
    node.position.x,
    node.position.z,
    index,
  );
  // Turning around (−dz, 0, dx) moves the lower edge downwind.
  const d = WIND.windDir.value;
  tilt.setFromAxisAngle(downwind.set(-d.y, 0, d.x).normalize(), SWING * lean);
  twist.setFromAxisAngle(UP, yaw + TURN * turn);
  node.quaternion.multiplyQuaternions(tilt, twist);
}

/** Over its current pose, calms the paper to turn and turns it around its cord. */
function turn(paper: Paper, slug: string | null, seconds: number) {
  const { node } = paper;
  const goal = node.userData.slug === slug ? 1 : 0;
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
  shows: boolean,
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
  const place = [left, top, width, height].map(Math.round).join();
  if (shows && place !== paper.place) {
    paper.place = place;
    const style = document.getElementById(`paper-${userData.slug}`)
      ?.parentElement?.style;
    style?.setProperty("--x", `${left}px`);
    style?.setProperty("--y", `${top}px`);
    style?.setProperty("--w", `${width}px`);
    style?.setProperty("--h", `${height}px`);
  }
  return left > 0 && left < size.width ? bottom : 0;
}

/**
 * The branch of the Wishes: one paper per project, left to right, in the order of
 * `papers`. Each paper node carries its project in `userData.slug`, and turns when the
 * page reveals it, to its back, where its logo or name is printed once the camera first
 * reaches the papers (no request before).
 */
export function Tanabata({
  papers,
  quality,
}: {
  papers: readonly HungPaper[];
  quality: QualityProfile;
}) {
  const { scene } = useLoader(ModelLoader, TANABATA_MODEL_URL);
  const hung = useRef<Paper[]>([]);
  const lowest = useRef(0);
  const print = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    const thinned = thinInstances(scene, quality.environment);
    // The bark of the hero sakura: the branch is one of its limbs.
    const barked = dressBark(scene, "Tanabata_Wood", quality.bark, 1.7);
    return () => {
      barked();
      thinned();
    };
  }, [scene, quality]);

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
      node.userData.slug = papers[i]?.slug;
      // Its knot stays on the branch when the paper turns.
      const knot = scene.getObjectByName(`Knot_${i + 1}`);
      if (knot) knot.visible = i < papers.length;
    });
    hung.current = all.slice(0, papers.length);
    let unprint = () => {};
    print.current = () => {
      print.current = null;
      unprint = printBacks(
        hung.current.map(({ node, bottom }, i) => ({
          mesh: node,
          bottom,
          back: papers[i].back,
        })),
      );
    };
    // Their links may lie over them now.
    const root = document.documentElement;
    root.dataset.papers = "hung";
    cutTransitions();
    return () => {
      print.current = null;
      unprint();
      delete root.dataset.papers;
      // The model is cached: leave the papers as they were loaded.
      all.forEach(({ node, yaw }) => {
        node.rotation.set(0, yaw, 0);
        node.visible = true;
        const knot = scene.getObjectByName(
          node.name.replace("Tanzaku", "Knot"),
        );
        if (knot) knot.visible = true;
        delete node.userData.slug;
      });
    };
  }, [scene, papers]);

  useFrame(({ camera, size }, delta) => {
    camera.updateMatrixWorld(); // it may have just moved
    let bottom = 0;
    // The card waits for the camera to reach the papers, not only to see them, and goes
    // when it leaves: on the way up from the bird they are all on screen again, far off.
    const progress = drawnJourney();
    let inView = hasArrived("wishes", progress) && restsAt("wishes", progress);
    const still = motionPaused();
    // Longe dos papéis os links estão fora da tela: movê-los refaria os estilos da página a
    // cada quadro.
    const shows = passes("wishes", progress);
    // Nobody has touched a paper: the middle one turns by itself, once (revealedPaper.ts).
    const cued = paperCue.step(lowest.current > 0 && !still, delta);
    const middle = papers[papers.length >> 1]?.slug;
    const turned = revealedPaper() ?? (cued ? middle : null);
    hung.current.forEach((paper, i) => {
      if (still) paper.node.rotation.set(0, paper.yaw, 0);
      else sway(paper, i, WIND.windTime.value);
      turn(paper, turned, still ? REVEAL_TIME : delta);
      const edge = placeLink(paper, camera, size, shows);
      inView &&= edge > 0;
      bottom = Math.max(bottom, edge);
    });
    if (inView) print.current?.();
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

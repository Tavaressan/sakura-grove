import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { TOOLS, visibleDomains } from "../../../content/tools";
import {
  cameraFov,
  sampleJourney,
  type CameraPose,
} from "../camera/interpolate";
import { WAYPOINTS, waypointsFor } from "../camera/waypoints";
import { targetSizes } from "../constellations/skyLayout";
import { placeOnScreen, starPlaces, type OnScreen } from "./starPlaces";

const DOMAINS = visibleDomains(TOOLS).map((domain) => ({
  domain,
  tools: TOOLS.filter((t) => t.domain === domain).map(({ slug, role }) => ({
    slug,
    role,
  })),
}));

const NIGHT = WAYPOINTS.find((w) => w.id === "constellations")!;

// The screens of #174, with the bottom of the folded menu (76 px, measured in
// Chromium), and whether the pointer is a mouse.
const VIEWPORTS = [
  ["desktop", 1440, 900, true],
  ["desktop by touch", 1440, 900, false],
  ["phone", 390, 844, false],
  ["small phone", 360, 640, false],
] as const;

/** The camera as JourneyCamera poses it at #constellations. */
function nightCamera(width: number, height: number) {
  const aspect = width / height;
  const pose: CameraPose = {
    position: [0, 0, 0],
    target: [0, 0, 0],
    fov: 45,
    minHfov: 0,
  };
  sampleJourney(NIGHT.at, pose, waypointsFor(aspect));
  const camera = new PerspectiveCamera(cameraFov(pose, aspect), aspect);
  camera.position.set(...pose.position);
  camera.lookAt(new Vector3(...pose.target));
  camera.updateMatrixWorld();
  return camera;
}

for (const [name, width, height, mouse] of VIEWPORTS) {
  test(`a star's ring is centred on the drawn star, its button stays on the target (${name})`, () => {
    const sky = starPlaces(DOMAINS, width, height, 76, targetSizes(mouse))!;
    const camera = nightCamera(width, height);
    const out: OnScreen = { x: 0, y: 0, ringX: 0, ringY: 0, front: false };
    let off = 0;
    for (const star of sky.stars) {
      placeOnScreen(star.position, star.drawn, camera, width, height, out);
      assert.ok(out.front, star.slug);
      // The button, and so its tap target, where the layout puts the target.
      assert.ok(
        Math.abs(out.x - star.x) <= 0.5 && Math.abs(out.y - star.y) <= 0.5,
        `${star.slug} button`,
      );
      const p = star.drawn.clone().project(camera);
      const d = Math.hypot(
        out.x + out.ringX - ((1 + p.x) / 2) * width,
        out.y + out.ringY - ((1 - p.y) / 2) * height,
      );
      assert.ok(d <= 2, `${star.slug} ring ${d.toFixed(2)} px off`);
      off = Math.max(off, Math.hypot(star.sx - star.x, star.sy - star.y));
    }
    // The stars are drawn off their targets: the ring has to follow.
    assert.ok(off > 2);
  });
}

test("the ring is drawn around the star, off the button by the offset the scene sets", () => {
  const css = readFileSync(
    new URL("../../../app/globals.css", import.meta.url),
    "utf8",
  );
  const ring = css.match(/\.tool-star::before \{([^}]*)\}/)?.[1] ?? "";
  assert.match(ring, /translate: var\(--ring-x, 0px\) var\(--ring-y, 0px\)/);
  assert.match(ring, /border-radius: 50%/);
  // The button clips nothing, so the ring shows off it.
  const button = css.match(/\n {2}\.tool-star \{([^}]*)\}/)?.[1] ?? "";
  assert.doesNotMatch(button, /overflow: hidden/);
  for (const state of [
    /\.tool-star:hover::before \{[^}]*border-color/,
    /\.tool-star:focus-visible::before \{[^}]*outline: 2px solid var\(--sakura\)/,
    /\.tool\[data-selected="true"\] \.tool-star::before \{[^}]*border-color/,
  ])
    assert.match(css, state);
});

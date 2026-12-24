import assert from "node:assert/strict";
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
import { QUALITY_PROFILES } from "../runtime/quality";
import { SKY_FLOOR, skyRect, starPlaces } from "./starPlaces";

const DOMAINS = visibleDomains(TOOLS).map((domain) => ({
  domain,
  tools: TOOLS.filter((t) => t.domain === domain).map(({ slug, role }) => ({
    slug,
    role,
  })),
}));

const NIGHT = WAYPOINTS.find((w) => w.id === "constellations")!;

// The bottom of the fixed header, measured in Chromium (on the phones the folded menu's,
// 76 px, #196); whether the viewport has a mouse; and the target size it gets: one that
// hugs the star with a mouse, and on the phones the size their sky leaves (#196).
const VIEWPORTS = [
  ["desktop", 1440, 900, 64, true, 24],
  ["phone", 390, 844, 76, false, 32],
  ["small phone", 360, 640, 76, false, 24],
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

for (const [name, width, height, header, mouse, target] of VIEWPORTS) {
  test(`each star's button lies over it, clear of the menu and the others (${name})`, () => {
    const rect = skyRect(width, height, header);
    assert.ok(rect.top >= header, "under the menu");
    const sky = starPlaces(DOMAINS, width, height, header, targetSizes(mouse));
    assert.ok(sky, "no layout");
    assert.equal(sky.size, target);
    assert.equal(sky.stars.length, TOOLS.length);
    const camera = nightCamera(width, height);
    const half = sky.size / 2;
    for (const star of sky.stars) {
      const p = star.position.clone().project(camera);
      const x = ((1 + p.x) / 2) * width;
      const y = ((1 - p.y) / 2) * height;
      assert.ok(
        Math.abs(x - star.x) < 0.5 && Math.abs(y - star.y) < 0.5,
        star.slug,
      );
      assert.ok(
        y - half >= header && x - half >= 0 && x + half <= width,
        star.slug,
      );
      // Above the far hills and trees.
      const d = star.position.clone().sub(camera.position).normalize();
      assert.ok(
        Math.asin(d.y) >= (SKY_FLOOR * Math.PI) / 180 - 1e-6,
        star.slug,
      );
    }
    const { stars, size } = sky;
    for (let i = 0; i < stars.length; i++)
      for (let j = i + 1; j < stars.length; j++) {
        const a = stars[i];
        const b = stars[j];
        assert.ok(
          Math.abs(a.x - b.x) >= size || Math.abs(a.y - b.y) >= size,
          `${a.slug} ${b.slug}`,
        );
      }
  });
}

test("a phone keeps every tool star; it draws fewer decorative ones", () => {
  const { desktop, mobile } = QUALITY_PROFILES;
  assert.ok(mobile.decorativeStars > 0);
  assert.ok(mobile.decorativeStars < desktop.decorativeStars);
});

// The top of the trees as the camera of the narrower screens sees them at night, in
// degrees: how far to the side of the view, and how high (measured on the scene).
const TREE_TOPS = [
  [-30, 12.5],
  [-28, 13],
  [-26, 11.5],
  [-24, 8],
  [-22, 5.5],
  [-4, 4],
  [0, 8],
  [4, 6],
  [6, 13.5],
  [8, 14.5],
  [10, 16],
  [14, 17.5],
  [16, 18],
  [20, 18],
  [22, 21],
  [24, 23],
  [30, 23],
] as const;

function treeTop(side: number) {
  const i = TREE_TOPS.findIndex(([at]) => at >= side);
  assert.ok(i > 0, `${side} degrees is off the measured sky`);
  const [from, low] = TREE_TOPS[i - 1];
  const [to, high] = TREE_TOPS[i];
  return low + ((high - low) * (side - from)) / (to - from);
}

for (const [width, height] of [
  [1287, 927],
  [1024, 768],
  [1000, 900],
  [820, 1180],
  [768, 1024],
  [700, 600],
  [430, 932],
  [390, 844],
  [360, 640],
  [320, 568],
]) {
  test(`no star is behind a near tree at ${width}x${height}`, () => {
    const sky = starPlaces(DOMAINS, width, height, 76, targetSizes(false));
    assert.ok(sky, "no layout");
    const camera = nightCamera(width, height);
    const ahead = camera.getWorldDirection(new Vector3());
    const yaw = Math.atan2(ahead.x, -ahead.z);
    for (const { slug, drawn } of sky.stars) {
      const { x, y, z } = drawn.clone().sub(camera.position);
      const side = ((Math.atan2(x, -z) - yaw) * 180) / Math.PI;
      const up = (Math.atan2(y, Math.hypot(x, z)) * 180) / Math.PI;
      assert.ok(up > treeTop(side), `${slug}: ${up} at ${side}`);
    }
  });
}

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
  ["phone", 390, 844, 76, false, 40],
  ["small phone", 360, 640, 76, false, 28],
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
    const sky = starPlaces(
      DOMAINS,
      width,
      height,
      header,
      targetSizes(mouse),
    );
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

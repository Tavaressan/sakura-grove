// Issue #196: the numbers behind the existing tests that the chosen cameras (night-a on the desktop, D upright, the
// new dawn travels) break, as those tests compute them, at the three screens.
//   node --no-warnings --import ./scripts/companion/register.mjs docs/review/m06-22/oldtests.ts
import { PerspectiveCamera, Vector3 } from "three";
import {
  cameraFov,
  sampleJourney,
  type CameraPose,
} from "../../../src/components/experience/camera/interpolate";
import {
  WAYPOINTS,
  waypointsFor,
} from "../../../src/components/experience/camera/waypoints";
import { targetSizes } from "../../../src/components/experience/constellations/skyLayout";
import { PLACES } from "../../../src/components/experience/scene/characterPlace";
import { starPlaces } from "../../../src/components/experience/scene/starPlaces";
import { TOOLS, visibleDomains } from "../../../src/content/tools";

const DOMAINS = visibleDomains(TOOLS).map((domain) => ({
  domain,
  tools: TOOLS.filter((t) => t.domain === domain).map(({ slug, role }) => ({
    slug,
    role,
  })),
}));
const at = (id: string) => WAYPOINTS.find((w) => w.id === id)!.at;
function cameraAt(progress: number, width: number, height: number) {
  const aspect = width / height;
  const pose: CameraPose = {
    position: [0, 0, 0],
    target: [0, 0, 0],
    fov: 45,
    minHfov: 0,
  };
  sampleJourney(progress, pose, waypointsFor(aspect));
  const camera = new PerspectiveCamera(cameraFov(pose, aspect), aspect);
  camera.position.set(...pose.position);
  camera.lookAt(new Vector3(...pose.target));
  camera.updateMatrixWorld();
  return camera;
}
const { position, facingY } = PLACES.rise;
const HAT = new Vector3(
  position[0] + 0.56 * Math.cos(facingY) - 0.66 * Math.sin(facingY),
  position[1] + 0.012,
  position[2] - 0.56 * Math.sin(facingY) - 0.66 * Math.cos(facingY),
);
for (const [name, w, h, mouse] of [
  ["desktop", 1440, 900, true],
  ["phone", 390, 844, false],
  ["small phone", 360, 640, false],
] as const) {
  const night = cameraAt(at("constellations"), w, h);
  const p = HAT.clone().project(night);
  const sizes = Object.fromEntries(
    [175, 76].map((header) => [
      header,
      starPlaces(DOMAINS, w, h, header, targetSizes(mouse))?.size ?? null,
    ]),
  );
  process.stdout.write(
    JSON.stringify({
      screen: name,
      hatYOnScreen: +((1 - p.y) / 2).toFixed(3),
      hatXOnScreen: +((p.x + 1) / 2).toFixed(3),
      nightY: night.position.y,
      horizonY: cameraAt(1, w, h).position.y,
      starTargetPx: {
        "header 175 (the test's)": sizes[175],
        "header 76 (the page's)": sizes[76],
      },
    }) + "\n",
  );
}

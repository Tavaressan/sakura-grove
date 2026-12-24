import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { CHARACTER_FACING_Y, CHARACTER_POSITION } from "../scene/layout";
import { cameraFov, sampleJourney, type CameraPose } from "./interpolate";
import { waypointsFor } from "./waypoints";

// #198: no profile, a câmera chega perto como no herói do portfólio anterior: cabeça, ombros e a
// mão na flor, ele no terço esquerdo e o galho à direita (docs/review/m06-24, câmera C1).

const VIEWPORTS = [
  ["desktop", 1440, 900],
  ["phone", 390, 844],
  ["small phone", 360, 640],
] as const;

/** Um ponto nos eixos dele: à frente, à direita, acima do chão. */
function beside(ahead: number, right: number, up: number) {
  const sin = Math.sin(CHARACTER_FACING_Y);
  const cos = Math.cos(CHARACTER_FACING_Y);
  return new Vector3(
    CHARACTER_POSITION[0] + ahead * sin - right * cos,
    CHARACTER_POSITION[1] + up,
    CHARACTER_POSITION[2] + ahead * cos + right * sin,
  );
}

/** Os olhos dele (estimados) e a flor que ele toca (a do galho baixo, em build_grove.py). */
const EYES = beside(0.08, 0, 1.66);
const FLOWER = new Vector3(1.63, 1.639, -0.698);

function profileCamera(width: number, height: number) {
  const aspect = width / height;
  const waypoints = waypointsFor(aspect);
  const profile = waypoints.find((w) => w.id === "profile");
  assert.ok(profile);
  const pose: CameraPose = {
    position: [0, 0, 0],
    target: [0, 0, 0],
    fov: 45,
    minHfov: 0,
  };
  sampleJourney(profile.at, pose, waypoints);
  const camera = new PerspectiveCamera(cameraFov(pose, aspect), aspect);
  camera.position.set(...pose.position);
  camera.lookAt(new Vector3(...pose.target));
  camera.updateMatrixWorld();
  return camera;
}

const onScreen = (point: Vector3, camera: PerspectiveCamera) => {
  const p = point.clone().project(camera);
  return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
};

test("the profile camera rests within 1.7 m of his eyes", () => {
  for (const [name, width, height] of VIEWPORTS) {
    const d = profileCamera(width, height).position.distanceTo(EYES);
    assert.ok(d <= 1.7, `${name}: ${d.toFixed(2)} m`);
  }
});

test("his eyes are in the left half and the flower to their right, both in frame", () => {
  for (const [name, width, height] of VIEWPORTS) {
    const camera = profileCamera(width, height);
    const eyes = onScreen(EYES, camera);
    const flower = onScreen(FLOWER, camera);
    assert.ok(
      eyes.x > 0.05 && eyes.x < 0.5,
      `${name}: eyes at x ${eyes.x.toFixed(2)}`,
    );
    assert.ok(
      flower.x > eyes.x && flower.x < 0.95,
      `${name}: flower at x ${flower.x.toFixed(2)}`,
    );
    for (const [what, p] of [
      ["eyes", eyes],
      ["flower", flower],
    ] as const)
      assert.ok(
        p.y > 0.15 && p.y < 0.7,
        `${name}: ${what} at y ${p.y.toFixed(2)}`,
      );
  }
});

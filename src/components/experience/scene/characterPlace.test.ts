import assert from "node:assert/strict";
import { test } from "node:test";
import { Frustum, Matrix4, PerspectiveCamera, Sphere, Vector3 } from "three";
import {
  cameraFov,
  sampleJourney,
  snapToWaypoint,
  type CameraPose,
} from "../camera/interpolate";
import { WAYPOINTS, waypointsFor } from "../camera/waypoints";
import { characterPlace, characterState, PLACES } from "./characterPlace";

const waypoint = (id: string) => {
  const w = WAYPOINTS.find((w) => w.id === id);
  assert.ok(w, `waypoint "${id}"`);
  return w;
};

const PROFILE = waypoint("profile");
const WISHES = waypoint("wishes");
const COMPANION = waypoint("companion");
const DUSK = waypoint("katawaredoki");
const NIGHT = waypoint("constellations");
const NIGHT_SKY = waypoint("night-sky");
const HORIZON = waypoint("horizon");

const VIEWPORTS = [
  ["desktop", 1440, 900],
  ["phone", 390, 844],
  ["small phone", 360, 640],
] as const;

/** The top of the introduction's card at #constellations, a share of the height. */
const CARD_TOP: Record<(typeof VIEWPORTS)[number][0], number> = {
  desktop: 0.832,
  phone: 0.821,
  "small phone": 0.764,
};

/** A point in a place's own axes (x: his left, z: ahead), in the world. */
function inPlace(place: keyof typeof PLACES, x: number, y: number, z: number) {
  const { position, facingY } = PLACES[place];
  const sin = Math.sin(facingY);
  const cos = Math.cos(facingY);
  return new Vector3(
    position[0] + x * cos + z * sin,
    position[1] + y,
    position[2] - x * sin + z * cos,
  );
}

// All of him, standing or lying back with the hat beside him (LyingDown moves the body
// backward from the root, about his height), and some room.
const body = (place: keyof typeof PLACES) =>
  new Sphere(inPlace(place, 0, 0.8, -0.7), 1.9);

/** The hat on the grass at the end of LyingDown: HAT_DOWN in animation.py. */
const HAT = inPlace("rise", 0.56, 0.012, -0.66);
/** Open water by the southern bank of the lake (build_grove.py). */
const LAKE_SOUTH = new Vector3(-5, -0.4, -13);
/** The low bank at the far end of the lake, with the gap in the trees over it. */
const FAR_BANK = new Vector3(5, 0, -70);
/** The level crown of the rise, where he can lie (LYING in build_grove.py). */
const LYING = { x: 10.6, y: 2.2, z: -6.6, radius: 1.7 };

/** The camera as JourneyCamera poses it at a progress. */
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

function frustumOf(camera: PerspectiveCamera) {
  return new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
  );
}

/** Screen position (0..1 from the top left) of a point, if it is in front of the camera. */
function onScreen(point: Vector3, camera: PerspectiveCamera) {
  const p = point.clone().project(camera);
  return { x: (p.x + 1) / 2, y: (1 - p.y) / 2, ahead: p.z < 1 && p.z > -1 };
}

const inFrame = (point: Vector3, camera: PerspectiveCamera) => {
  const s = onScreen(point, camera);
  return s.ahead && s.x > 0 && s.x < 1 && s.y > 0 && s.y < 1;
};

test("by the sakura up to the wishes, on the rise from them on", () => {
  for (const w of WAYPOINTS) {
    const want = w.at >= WISHES.at ? "rise" : "path";
    assert.equal(characterPlace(w.at), want, w.id);
    assert.equal(characterPlace(w.at + w.hold), want, w.id);
  }
  assert.equal(characterPlace(WISHES.at - 1e-6), "path");
  assert.equal(characterPlace(-1), "path");
  assert.equal(characterPlace(2), "rise");
});

test("the clip of each view", () => {
  const want: Record<string, string> = {
    arrival: "Idle",
    grove: "Idle",
    profile: "LookAtSakura",
    wishes: "Idle",
    companion: "Idle",
    katawaredoki: "LyingDown",
    constellations: "LyingDown",
    "night-sky": "LyingDown",
    horizon: "Idle",
  };
  for (const w of WAYPOINTS)
    assert.equal(characterState(w.at), want[w.id], w.id);
});

test("he reaches for the blossom by the sakura and lies down on the rise only", () => {
  for (let i = 0; i <= 2000; i++) {
    const p = i / 2000;
    const state = characterState(p);
    if (state === "LookAtSakura")
      assert.equal(characterPlace(p), "path", `${p}`);
    if (state === "LyingDown") assert.equal(characterPlace(p), "rise", `${p}`);
  }
});

test("he lies on the level crown of the rise", () => {
  for (const [x, z] of [
    [0, 0],
    [0, -1.8],
  ]) {
    const p = inPlace("rise", x, 0, z);
    const d = Math.hypot(p.x - LYING.x, p.z - LYING.z);
    assert.ok(d <= LYING.radius, `${d} m from the middle`);
  }
  assert.equal(PLACES.rise.position[1], LYING.y);
});

for (const [name, width, height] of VIEWPORTS) {
  test(`he moves only where neither place is in frame (${name})`, () => {
    // The drawn camera lags the scroll and may pass the move in a large step: neither
    // place shows from the last quarter of the way to the wishes until it leaves them.
    const travel = WISHES.at - (PROFILE.at + PROFILE.hold);
    const from = WISHES.at - travel / 4;
    const to = WISHES.at + WISHES.hold;
    for (let i = 0; i <= 200; i++) {
      const p = from + ((to - from) * i) / 200;
      const frustum = frustumOf(cameraAt(p, width, height));
      for (const place of ["path", "rise"] as const)
        assert.ok(!frustum.intersectsSphere(body(place)), `${place} at ${p}`);
    }
    // And the move is there, and only there.
    let last = characterPlace(0);
    for (let i = 1; i <= 4000; i++) {
      const p = i / 4000;
      const now = characterPlace(p);
      if (now !== last) assert.ok(p > from && p <= to, `moved at ${p}`);
      last = now;
    }
  });

  test(`reduced motion: he is out of frame at the view where he moves (${name})`, () => {
    const frustum = frustumOf(
      cameraAt(snapToWaypoint(WISHES.at), width, height),
    );
    for (const place of ["path", "rise"] as const)
      assert.ok(!frustum.intersectsSphere(body(place)), place);
    assert.equal(COMPANION.at > WISHES.at, true);
  });

  test(`he is in frame on the rise at #katawaredoki (${name})`, () => {
    const camera = cameraAt(DUSK.at, width, height);
    for (const point of [inPlace("rise", 0, 0.3, -0.9), HAT])
      assert.ok(inFrame(point, camera), `${point.toArray()}`);
  });

  // À noite a vista é do céu verdadeiro do sul, e o umê fica exatamente ao sul dele: não há
  // lugar de onde ele e as constelações caibam juntos sem que a copa as cubra. A câmera passa
  // por ele no caminho e o deixa; o lago fica.
  test(`the lake keeps the foot of the night view, and he is out of it (${name})`, () => {
    const camera = cameraAt(NIGHT.at, width, height);
    const lake = onScreen(LAKE_SOUTH, camera);
    assert.ok(lake.ahead && lake.x > 0 && lake.x < 1 && lake.y > 0.5, "lake");
    assert.ok(!inFrame(HAT, camera), "hat");
    // Sem um pedaço dele cortado na borda: deitado, dos pés à cabeça, está fora.
    for (let z = -1.8; z <= 0.2; z += 0.2)
      for (const x of [-0.4, 0, 0.4])
        assert.ok(!inFrame(inPlace("rise", x, 0.3, z), camera), "him");
  });

  // The dawn (#165, which reverses D16): he stands facing the camera, close.
  test(`he stands facing the camera at the horizon, large in the frame (${name})`, () => {
    const camera = cameraAt(HORIZON.at, width, height);
    // His eyes, his waist and his feet, standing (Idle).
    const head = onScreen(inPlace("rise", 0, 1.65, 0), camera);
    const waist = onScreen(inPlace("rise", 0, 1, 0), camera);
    const feet = onScreen(inPlace("rise", 0, 0, 0), camera);
    for (const [part, s] of [
      ["head", head],
      ["waist", waist],
    ] as const)
      assert.ok(s.ahead && s.x > 0 && s.x < 1 && s.y > 0 && s.y < 1, part);
    // In front of him: he faces the camera.
    const ahead = inPlace("rise", 0, 0, 1).sub(inPlace("rise", 0, 0, 0));
    const toCamera = camera.position.clone().sub(inPlace("rise", 0, 0, 0));
    toCamera.y = 0;
    assert.ok(ahead.dot(toCamera.normalize()) > 0.85, "facing the camera");
    // The camera looks east, away from the lake: the far bank is behind it.
    assert.ok(!inFrame(FAR_BANK, camera), "far bank");
    if (width > height) {
      // From the thighs up, in the right third, clear of the text (globals.css).
      assert.ok(waist.y - head.y > 0.3, `${waist.y - head.y} of the height`);
      assert.ok(head.x > 0.6 && waist.x > 0.6, `x ${head.x}`);
      assert.ok(head.x * width > 48 + 30 * 16 + 64);
    } else {
      // All of him, under the menu and over the text at the foot of the screen.
      assert.ok(feet.ahead && feet.y < 0.8, `feet at ${feet.y}`);
      assert.ok(head.y > 0.08, `head at ${head.y}`);
      assert.ok(feet.y - head.y > 0.5, `${feet.y - head.y} of the height`);
      assert.ok(head.x > 0.3 && head.x < 0.7, `x ${head.x}`);
    }
  });
}

test("the camera comes down in front of him at the horizon, a little under his eyes", () => {
  for (const [, width, height] of VIEWPORTS) {
    const sky = cameraAt(NIGHT_SKY.at, width, height).position;
    const camera = cameraAt(HORIZON.at, width, height).position;
    assert.ok(camera.y < sky.y - 1, "lower than under the turning sky");
    const eyes = PLACES.rise.position[1] + 1.65;
    assert.ok(camera.y < eyes && camera.y > eyes - 0.6, `${camera.y} m high`);
    const [x, , z] = PLACES.rise.position;
    const d = Math.hypot(camera.x - x, camera.z - z);
    assert.ok(d > 2.2 && d < 3.2, `${d} m from him`);
  }
});

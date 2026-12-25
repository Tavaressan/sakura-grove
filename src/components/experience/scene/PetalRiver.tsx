import { useFrame, useLoader } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  Quaternion,
  ShaderMaterial,
  Vector2,
  Vector3,
  type Object3D,
} from "three";
import { drawnJourney } from "../camera/drawnJourney";
import { motionPaused } from "../runtime/motion";
import type { QualityProfile } from "../runtime/quality";
import { petalGeometry } from "./backdrop/petals";
import { seeded } from "./backdrop/relief";
import { drawnTimeOfDay, GALAXY, lightMilkyWay } from "./dusk";
import { UME_MODEL_URL, UME_PLACE } from "./layout";
import { ModelLoader } from "./ModelLoader";
import { flightShows, flyOn, riverLight } from "./petalFlight";
import { GOLDEN_HOUR } from "./timeOfDay";
import { WIND } from "./wind";

/** Half the length (m) of a petal in the air: larger than a real one, to be seen from afar. */
const PETAL = 0.034;
/** How far (m) they are once they flow with the galaxy: over the trees, under the stars. */
const FAR = 60;

// Tudo é função do voo, do relógio do vento e da semente: com os dois parados, param.
const VERTEX = /* glsl */ `
  attribute vec3 home;
  attribute vec4 seed;
  uniform float flight, windTime, far, petal, shows, pixel, opens;
  uniform vec3 eye, axis, galaxyCenter, galaxyPole;
  varying float vShade, vAlpha;
  mat3 aroundAxis(vec3 a, float r) {
    float s = sin(r), c = cos(r), k = 1.0 - c;
    return mat3(
      c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,
      a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,
      a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k);
  }
  void main() {
    // One after the other they let go; each has over half the flight for its own way.
    float u = clamp((flight - seed.x * 0.36) / 0.6, 0.0, 1.0);
    float rise = smoothstep(0.0, 0.62, u);
    float join = smoothstep(0.22, 0.7, u);
    float along = smoothstep(0.3, 1.0, u);

    // The spiral: two arms around the crown and up. Where a petal is in them depends only on
    // how far it has come, so those that left one after the other draw the line of the arm.
    float arm = step(0.5, fract(seed.y * 9.7)) * 3.14159;
    float around = arm + u * 8.5 + windTime * 0.16 + (seed.w - 0.5) * 0.7;
    // It opens to the side the camera goes by, which passes among the outer ones;
    // less on an upright screen, too narrow for it.
    float wide = mix(2.5, mix(3.1, 3.9, opens), rise) + (seed.z - 0.5) * mix(0.9, 1.6, opens);
    vec3 spiral = axis + vec3(mix(1.2, 2.4, opens) * rise, -1.1 + 5.7 * rise + (seed.y - 0.5) * 0.9, -5.2 * rise);
    spiral += vec3(cos(around), 0.0, sin(around)) * wide;
    spiral = mix(home, spiral, smoothstep(0.0, 0.3, u));

    // The river: in along the plane of the galaxy, from the horizon by the ume, still winding.
    vec3 galaxySide = cross(galaxyPole, galaxyCenter);
    float winding = mix(0.17, 0.03, along);
    float l = mix(-0.5, mix(-0.62, -1.95, fract(seed.x * 7.3 + seed.w)), along) + cos(around) * winding;
    float b = (fract(seed.y * 5.3) + seed.z - 1.0) * mix(0.05, 0.24, along) + sin(around) * winding;
    vec3 river = cos(b) * (cos(l) * galaxyCenter + sin(l) * galaxySide) + sin(b) * galaxyPole;

    vec3 way = spiral - eye;
    vec3 dir = normalize(mix(normalize(way), river, join));
    float dist = mix(length(way), far, join * join);
    vec3 at = eye + dir * dist;

    // Each thins out at the end of its way, where the Milky Way comes in.
    vAlpha = smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.72, 1.0, u)) * shows
      * smoothstep(0.6, 1.6, dist);

    // Never under a couple of pixels, or a far one would flicker.
    float size = petal * (0.7 + 0.6 * seed.z);
    size = max(size, dist * pixel * mix(1.9, 1.3, along));
    mat3 spin = aroundAxis(normalize(seed.xyz - 0.5 + 0.001), u * 5.0 + windTime * (0.3 + 0.4 * seed.w) + seed.x * 6.28);
    vShade = 0.55 + 0.45 * abs((spin * normal).y);
    gl_Position = projectionMatrix * viewMatrix * vec4(at + spin * (position * size), 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform float night;
  varying float vShade, vAlpha;
  void main() {
    // Matte, the color of the flowers they left: cream in the last light, gray-blue at night.
    vec3 petal = mix(vec3(0.80, 0.62, 0.50), vec3(0.112, 0.116, 0.145), night) * vShade;
    gl_FragColor = vec4(petal, vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Where the flowers of the ume are in the scene (its model, UME_PLACE applied). */
function flowers(ume: Object3D): Vector3[] {
  const place = new Matrix4().compose(
    new Vector3(...UME_PLACE.position),
    new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), UME_PLACE.yaw),
    new Vector3().setScalar(UME_PLACE.scale),
  );
  const at = new Matrix4();
  const found: Vector3[] = [];
  for (const kind of [1, 2, 3, 4]) {
    const mesh = ume.getObjectByName(`Ume_Blossoms_${kind}`);
    if (!(mesh instanceof InstancedMesh)) continue;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, at);
      found.push(new Vector3().setFromMatrixPosition(at).applyMatrix4(place));
    }
  }
  return found;
}

function riverMesh(homes: readonly Vector3[], count: number) {
  const geometry = new InstancedBufferGeometry();
  const petal = petalGeometry();
  geometry.setAttribute("position", petal.getAttribute("position"));
  geometry.setAttribute("normal", petal.getAttribute("normal"));
  geometry.setIndex(petal.getIndex());
  const next = seeded(8128);
  const home = new Float32Array(count * 3);
  const seed = new Float32Array(count * 4);
  const axis = new Vector3();
  for (let i = 0; i < count; i++) {
    const flower = homes[Math.floor(next() * homes.length)];
    flower.toArray(home, i * 3);
    axis.addScaledVector(flower, 1 / count);
    for (let k = 0; k < 4; k++) seed[i * 4 + k] = next();
  }
  geometry.setAttribute("home", new InstancedBufferAttribute(home, 3));
  geometry.setAttribute("seed", new InstancedBufferAttribute(seed, 4));
  geometry.instanceCount = count;
  const material = new ShaderMaterial({
    uniforms: {
      windTime: WIND.windTime,
      flight: { value: 0 },
      shows: { value: 0 },
      night: { value: 0 },
      far: { value: FAR },
      petal: { value: PETAL },
      pixel: { value: 0.001 },
      opens: { value: 1 },
      eye: { value: new Vector3() },
      axis: { value: axis },
      galaxyCenter: { value: GALAXY.center },
      galaxyPole: { value: GALAXY.pole },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.name = "Petal_River";
  mesh.frustumCulled = false; // the shader places them
  mesh.visible = false;
  return mesh;
}

const screen = new Vector2();

/**
 * Once the camera has left him for the constellations, a wind takes petals from the ume: they climb around it in a slow spiral and drift into the sky along the plane of
 * the galaxy, and the Milky Way comes in where they thin out. It follows the
 * scroll, both ways, at the pace of a wind (petalFlight.ts). None while motion is paused.
 */
export function PetalRiver({ quality }: { quality: QualityProfile }) {
  const { scene } = useLoader(ModelLoader, UME_MODEL_URL);
  const mesh = useMemo(() => riverMesh(flowers(scene), quality.river), [scene, quality]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
      lightMilkyWay(0);
    },
    [mesh],
  );
  const drawn = useRef<typeof mesh>(null);
  const flight = useRef<number | null>(null);
  useFrame(({ gl, camera }, delta) => {
    const river = drawn.current;
    if (!river || !(camera instanceof PerspectiveCamera)) return;
    const progress = drawnJourney();
    const paused = motionPaused();
    // Paused, or arriving here by a link from outside: no flight, as if it had been.
    flight.current = flyOn(flight.current ?? 1, progress, paused ? 10 : delta);
    const shows = paused ? 0 : flightShows(progress);
    river.visible = shows > 0 && flight.current > 0 && flight.current < 1;
    lightMilkyWay(river.visible ? shows * riverLight(flight.current) : 0);
    if (!river.visible) return;
    const u = river.material.uniforms;
    u.flight.value = flight.current;
    u.shows.value = shows;
    u.night.value = Math.min(1, Math.max(0, (drawnTimeOfDay() - GOLDEN_HOUR) / (1 - GOLDEN_HOUR)));
    u.eye.value.copy(camera.position);
    u.opens.value = Math.min(1, Math.max(0, (camera.aspect - 0.6) / 0.7));
    gl.getDrawingBufferSize(screen);
    u.pixel.value =
      ((2 * Math.tan((camera.fov * Math.PI) / 360)) / screen.y) * gl.getPixelRatio();
  });
  return <primitive ref={drawn} object={mesh} />;
}

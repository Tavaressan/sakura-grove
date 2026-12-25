import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import {
  DepthTexture,
  HalfFloatType,
  Matrix4,
  NoBlending,
  AdditiveBlending,
  PerspectiveCamera,
  ShaderMaterial,
  SRGBColorSpace,
  UnsignedByteType,
  UnsignedIntType,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type IUniform,
  type Scene,
  type WebGLRenderer,
} from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { drawnFocus, drawnJourney } from "../../camera/drawnJourney";
import { sceneShows } from "../../runtime/loading";
import { motionPaused } from "../../runtime/motion";
import type { QualityProfile } from "../../runtime/quality";
import { drawnDawn, drawnSun, drawnTimeOfDay } from "../dusk";
import { createGovernor } from "./governor";
import { apertureAt, glowAt, gradeAt, type Grade } from "./look";
import { BRIGHT, DOWN, FINAL, SHAFTS, SOFT, UP, VERTEX } from "./shaders";

/** Sizes of the glow, each half the one before: the last is the widest halo. */
const SIZES = 6;
/** How much of each size goes to the one above it: a wide halo, never a fog. */
const SPREAD = 0.82;
/** Radius of what is fully out of focus, as a share of the screen's height. */
const BOKEH = 0.0085;
/** The share of a frame the shutter stays open, at 60 frames per second. */
const SHUTTER = 0.55;
/** A camera that goes farther than this (m) in a frame jumped: nothing trails. */
const JUMP = 1.5;
/** Colors of the shafts at the sunset and at the dawn, with their strength. */
const SUNSET = new Vector3(1.0, 0.62, 0.32).multiplyScalar(0.3);
const SUNRISE = new Vector3(1.0, 0.74, 0.52).multiplyScalar(0.2);
const GRAIN = 0.014;
/** What each level of the governor draws (governor.ts): all, no lens, fewer pixels. */
const LEVELS = [
  { lens: 1, share: 1 },
  { lens: 0, share: 1 },
  { lens: 0, share: 0.75 },
] as const;

const pass = (fragmentShader: string, uniforms: Record<string, IUniform>, adds = false) =>
  new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    blending: adds ? AdditiveBlending : NoBlending,
  });

const light = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });

/** The pictures and the passes of one canvas. */
function createStudio(lens: boolean) {
  const picture = new WebGLRenderTarget(1, 1, {
    samples: 4,
    type: UnsignedByteType,
    colorSpace: SRGBColorSpace,
    depthTexture: lens ? new DepthTexture(1, 1, UnsignedIntType) : null,
  });
  // Sem isto o three grava a cena em luz linear, sem o mapeamento de tons, e as misturas de
  // transparência mudariam. Assim o alvo recebe o que a tela receberia, ao pixel.
  (picture as WebGLRenderTarget & { isXRRenderTarget: boolean }).isXRRenderTarget = true;
  // E o valor é lido como foi gravado: um formato sRGB o decodificaria.
  picture.texture.internalFormat = "RGBA8";

  const glow = Array.from({ length: SIZES }, light);
  const shafts = [light(), light()];
  const soft = lens
    ? new WebGLRenderTarget(1, 1, { type: UnsignedByteType, depthBuffer: false })
    : null;

  const source = (texture: IUniform["value"] = null) => ({ value: texture });
  const texel = () => ({ value: new Vector2() });
  const optics = {
    depth: { value: picture.depthTexture },
    range: { value: new Vector2() },
    focus: { value: 1 },
    aperture: { value: 0 },
  };
  const passes = {
    bright: pass(BRIGHT, {
      source: source(picture.texture),
      texel: texel(),
      threshold: { value: 1 },
    }),
    down: pass(DOWN, { source: source(), texel: texel() }),
    up: pass(UP, { source: source(), texel: texel(), share: { value: SPREAD } }, true),
    shafts: pass(SHAFTS, {
      source: source(),
      sun: { value: new Vector2() },
      aspect: { value: 1 },
      reach: { value: 1 },
      first: { value: true },
    }),
    soft: pass(SOFT, {
      source: source(picture.texture),
      radius: { value: new Vector2() },
      ...optics,
    }),
    final: pass(FINAL, {
      source: source(picture.texture),
      glow: source(glow[0].texture),
      glowing: { value: 0 },
      shafts: source(shafts[1].texture),
      shafting: { value: new Vector3() },
      shade: { value: new Vector3() },
      light: { value: new Vector3() },
      contrast: { value: 0 },
      saturation: { value: 1 },
      vignette: { value: 0 },
      aspect: { value: 1 },
      grain: { value: GRAIN },
      seed: { value: 0 },
      soft: source(soft?.texture),
      toBefore: { value: new Matrix4() },
      shutter: { value: 0 },
      ...optics,
    }),
  };
  if (lens) passes.final.defines.USE_LENS = "";
  const quad = new FullScreenQuad();

  return {
    picture,
    glow,
    shafts,
    soft,
    passes,
    optics,
    draw(gl: WebGLRenderer, material: ShaderMaterial, to: WebGLRenderTarget | null) {
      quad.material = material;
      gl.setRenderTarget(to);
      quad.render(gl);
    },
    setSize(width: number, height: number, share: number) {
      const w = Math.max(1, Math.round(width * share));
      const h = Math.max(1, Math.round(height * share));
      if (picture.width === w && picture.height === h) return;
      picture.setSize(w, h);
      const at = (d: number) => [Math.max(1, Math.ceil(w / d)), Math.max(1, Math.ceil(h / d))] as const;
      glow.forEach((t, i) => t.setSize(...at(2 ** (i + 1))));
      shafts.forEach((t) => t.setSize(...at(4)));
      soft?.setSize(...at(2));
    },
    dispose() {
      // A geometria do FullScreenQuad é do módulo, dividida entre todos: fica.
      picture.depthTexture?.dispose();
      for (const t of [picture, ...glow, ...shafts, soft]) t?.dispose();
      Object.values(passes).forEach((p) => p.dispose());
    },
  };
}
type Studio = ReturnType<typeof createStudio>;

const screen = new Vector2();
const sun = new Vector3();
const seen = new Matrix4();
const grade: Grade = {
  shade: [0, 0, 0],
  light: [0, 0, 0],
  contrast: 0,
  saturation: 1,
  vignette: 0,
};

function drawGlow(gl: WebGLRenderer, { glow, passes, picture, draw }: Studio, threshold: number) {
  const { bright, down, up } = passes;
  bright.uniforms.threshold.value = threshold;
  bright.uniforms.texel.value.set(1 / picture.width, 1 / picture.height);
  draw(gl, bright, glow[0]);
  for (let i = 1; i < glow.length; i++) {
    down.uniforms.source.value = glow[i - 1].texture;
    down.uniforms.texel.value.set(1 / glow[i].width / 2, 1 / glow[i].height / 2);
    draw(gl, down, glow[i]);
  }
  const { autoClear } = gl;
  gl.autoClear = false; // each size is added to the one it goes to
  for (let i = glow.length - 1; i > 0; i--) {
    up.uniforms.source.value = glow[i].texture;
    up.uniforms.texel.value.set(1 / glow[i].width / 2, 1 / glow[i].height / 2);
    draw(gl, up, glow[i - 1]);
  }
  gl.autoClear = autoClear;
}

/** The shafts, while the sun is up and near the frame; how strong they are (0..1). */
function drawShafts(gl: WebGLRenderer, studio: Studio, camera: PerspectiveCamera) {
  const { x, y, z, disc } = drawnSun();
  if (disc <= 0) return 0;
  sun.set(x, y, z).multiplyScalar(100).add(camera.position).project(camera);
  if (sun.z > 1) return 0; // behind the camera
  // They fade as the sun leaves the frame.
  const off = Math.max(Math.abs(sun.x), Math.abs(sun.y));
  const strength = disc * Math.min(1, Math.max(0, (1.35 - off) / 0.35));
  if (strength <= 0) return 0;
  const { shafts: material } = studio.passes;
  const u = material.uniforms;
  u.sun.value.set(sun.x * 0.5 + 0.5, sun.y * 0.5 + 0.5);
  u.aspect.value = camera.aspect;
  u.source.value = studio.picture.texture;
  u.reach.value = 0.92;
  u.first.value = true;
  studio.draw(gl, material, studio.shafts[0]);
  u.source.value = studio.shafts[0].texture;
  u.reach.value = 0.92 / 8;
  u.first.value = false;
  studio.draw(gl, material, studio.shafts[1]);
  return strength;
}

type Before = { seen: Matrix4; position: Vector3; drawn: boolean };

/** How long (share of the frame) things trail as the camera moves, and from where. */
function openShutter(studio: Studio, camera: PerspectiveCamera, before: Before, delta: number) {
  const { toBefore, shutter } = studio.passes.final.uniforms;
  camera.updateMatrixWorld(); // it was placed in this frame, before its matrices
  seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const jumped = before.position.distanceTo(camera.position) > JUMP;
  const still = before.seen.equals(seen);
  // As at 60 frames per second, however long this one took.
  shutter.value =
    !before.drawn || jumped || still ? 0 : SHUTTER * Math.min(1, 1 / 60 / Math.max(delta, 1e-3));
  toBefore.value.copy(before.seen);
  before.seen.copy(seen);
  toBefore.value.multiply(seen.invert());
  before.position.copy(camera.position);
  before.drawn = true;
}

/** One frame: the scene, the passes the moment asks for, and the screen. */
function expose(
  gl: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  studio: Studio,
  { share, lens, before, delta }: { share: number; lens: number; before: Before; delta: number },
) {
  gl.getDrawingBufferSize(screen);
  studio.setSize(screen.x, screen.y, share);
  const { optics, passes, soft, picture } = studio;
  const u = passes.final.uniforms;
  if (soft) {
    optics.range.value.set(camera.near, camera.far);
    optics.focus.value = drawnFocus();
    optics.aperture.value = apertureAt(drawnJourney()) * lens;
    openShutter(studio, camera, before, delta);
    u.shutter.value *= lens;
    // Copiar a profundidade das amostras custa: só quando algo a lê.
    picture.resolveDepthBuffer = optics.aperture.value > 0 || u.shutter.value > 0;
  }
  gl.setRenderTarget(studio.picture);
  gl.clear();
  gl.render(scene, camera);

  const time = drawnTimeOfDay();
  const dawn = drawnDawn();
  const glow = glowAt(time, dawn);
  drawGlow(gl, studio, glow.threshold);
  const shafts = drawShafts(gl, studio, camera);

  if (soft && optics.aperture.value > 0) {
    passes.soft.uniforms.radius.value.set((BOKEH * picture.height) / picture.width, BOKEH);
    studio.draw(gl, passes.soft, soft);
  }

  gradeAt(time, dawn, grade);
  u.glowing.value = glow.strength;
  u.shafting.value.copy(SUNSET).lerp(SUNRISE, dawn).multiplyScalar(shafts);
  u.shade.value.fromArray(grade.shade);
  u.light.value.fromArray(grade.light);
  u.contrast.value = grade.contrast;
  u.saturation.value = grade.saturation;
  u.vignette.value = grade.vignette;
  u.aspect.value = camera.aspect;
  // Paused, the grain holds too: a held view always draws the same frame.
  if (!motionPaused()) u.seed.value = (u.seed.value + 7.13) % 997;
  studio.draw(gl, passes.final, null);
}

/**
 * Draws the scene through a lens and onto film: the glow of what is bright, the shafts of
 * a low sun, the soft distance of the close views, the trail of a moving camera, and the
 * colors of the hour. It takes the render over from the canvas (a positive priority), after
 * every other frame callback. What each device gets is in runtime/quality.ts.
 */
export function PostEffects({ quality }: { quality: QualityProfile }) {
  const { lens } = quality;
  const studio = useRef<Studio | null>(null);
  const before = useRef<Before>({ seen: new Matrix4(), position: new Vector3(), drawn: false });
  const govern = useRef(createGovernor(LEVELS.length));
  const opening = useRef(1);
  useEffect(
    () => () => {
      studio.current?.dispose();
      studio.current = null;
    },
    [lens],
  );

  useFrame(({ gl, scene, camera }, delta) => {
    if (!(camera instanceof PerspectiveCamera)) return gl.render(scene, camera);
    studio.current ??= createStudio(lens);
    // Not while the models arrive, whose frames are slow by themselves, nor in a held view,
    // which keeps the frame it has.
    const measured = sceneShows() && !motionPaused();
    const level = LEVELS[govern.current(measured ? delta : 0)];
    // The lens closes over half a second, rather than going out between two frames.
    opening.current += (level.lens - opening.current) * Math.min(1, delta * 5);
    if (Math.abs(level.lens - opening.current) < 0.01) opening.current = level.lens;
    expose(gl, scene, camera, studio.current, {
      share: level.share,
      lens: opening.current,
      before: before.current,
      delta,
    });
  }, 1);

  return null;
}

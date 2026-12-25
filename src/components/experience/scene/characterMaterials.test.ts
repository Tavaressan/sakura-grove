import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { MeshStandardMaterial, ShaderChunk, ShaderLib } from "three";
import { CLOTH, withFabric } from "./fabric";
import { FACE, withFace } from "./face";
import { FILL, withFill } from "./fillLight";
import { HEM, withHem } from "./hem";
import { withRim } from "./rimLight";

type Gltf = {
  nodes: { name: string }[];
  animations: { name: string }[];
  materials: { name: string }[];
  skins: { joints: number[] }[];
};

/** The JSON chunk of the served model: its length is at byte 12, its text at byte 20. */
function servedCharacter(): Gltf {
  const glb = readFileSync("public/models/character/vitor-character.glb");
  return JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
}

/** The shader a material compiles, after its hooks. */
function compiled(name: string) {
  const material = new MeshStandardMaterial();
  material.name = name;
  withRim(material);
  withFill(material);
  withFabric(material);
  withHem(material);
  withFace(material);
  const { vertexShader, fragmentShader } = ShaderLib.standard;
  const shader = { vertexShader, fragmentShader, uniforms: {} };
  material.onBeforeCompile(shader as never, null as never);
  return { shader, key: material.customProgramCacheKey() };
}

test("the served model keeps its rig and clips, and names the materials the scene looks for", () => {
  const { animations, materials, nodes, skins } = servedCharacter();
  assert.equal(skins[0].joints.length, 64);
  // What the scene reads by name each frame (Character.tsx).
  for (const bone of ["Hips", "LeftEye", "RightEye", "LeftLid", "RightLid", "LeftMouth", "LeftLowerArm", "RightLowerArm", "HatMesh"])
    assert.ok(nodes.some((n) => n.name === bone), bone);
  assert.deepEqual(animations.map((a) => a.name).sort(), [
    "Idle",
    "LookAtSakura",
    "LyingDown",
    "Walk",
  ]);
  const names = materials.map((m) => m.name);
  for (const part of ["skin", "eye", "hair", "satin", "jacket", "straw", "band"])
    assert.ok(names.includes(`character-${part}`), part);
});

test("the hooks find their place in three's shader, and only woven parts get a weave", () => {
  for (const chunk of [
    "lights_fragment_begin",
    "color_fragment",
    "begin_vertex",
  ])
    assert.ok(chunk in ShaderChunk, chunk);
  const jacket = compiled("character-jacket");
  const straw = compiled("character-straw");
  const skin = compiled("character-skin");
  for (const { shader } of [jacket, straw, skin]) {
    assert.match(shader.fragmentShader, /RE_Direct\(fill,/);
    assert.match(shader.fragmentShader, /rimStrength;/);
    assert.equal((shader.uniforms as typeof FILL).fillColor, FILL.fillColor);
  }
  for (const { shader } of [jacket, straw]) {
    assert.match(shader.vertexShader, /vRest = position;/);
    assert.match(shader.fragmentShader, /\*= weave\(/);
  }
  assert.doesNotMatch(skin.shader.fragmentShader, /weave/);
  assert.equal(new Set([jacket.key, straw.key, skin.key]).size, 3);
  // Under the chin the dawn's outline stays off; under the straw brim it shows.
  const under = (part: typeof skin) =>
    (part.shader.uniforms as { rimUnder: { value: number } }).rimUnder.value;
  assert.match(skin.shader.fragmentShader, /mix\(1\.0, rimUnder, down\)/);
  assert.deepEqual([under(skin), under(straw)], [0, 1]);
});

test("the skin and the eyes are painted, under the shade of the brim, and only the jacket has a hem", () => {
  const skin = compiled("character-skin").shader;
  const eye = compiled("character-eye").shader;
  const hair = compiled("character-hair").shader;
  const jacket = compiled("character-jacket").shader;
  const straw = compiled("character-straw").shader;
  assert.match(skin.fragmentShader, /painted = paintSkin\(/);
  assert.match(eye.fragmentShader, /painted = paintEye\(/);
  for (const shader of [skin, eye, hair]) {
    assert.match(shader.fragmentShader, /#define RE_Direct RE_Direct_Face/);
    assert.match(shader.fragmentShader, /broad = true;\s+RE_Direct\(fill,/);
    assert.equal((shader.uniforms as typeof FACE).toHat, FACE.toHat);
  }
  // It costs GPU time, so only what is on his head pays for it.
  for (const shader of [straw, jacket])
    assert.doesNotMatch(shader.fragmentShader, /RE_Direct_Face/);
  assert.equal((jacket.uniforms as typeof CLOTH).elbows, CLOTH.elbows);
  assert.match(jacket.vertexShader, /transformed\.xz \+= hemLean/);
  assert.equal((jacket.uniforms as typeof HEM).hemLean, HEM.hemLean);
  assert.doesNotMatch(skin.vertexShader, /hemLean/);
});

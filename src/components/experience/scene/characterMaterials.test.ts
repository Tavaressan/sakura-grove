import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { MeshStandardMaterial, ShaderChunk, ShaderLib } from "three";
import { withFabric } from "./fabric";
import { FILL, withFill } from "./fillLight";
import { withRim } from "./rimLight";

type Gltf = {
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
  const { vertexShader, fragmentShader } = ShaderLib.standard;
  const shader = { vertexShader, fragmentShader, uniforms: {} };
  material.onBeforeCompile(shader as never, null as never);
  return { shader, key: material.customProgramCacheKey() };
}

test("the served model keeps its rig and clips, and names the materials the scene looks for", () => {
  const { animations, materials, skins } = servedCharacter();
  assert.equal(skins[0].joints.length, 55);
  assert.deepEqual(animations.map((a) => a.name).sort(), [
    "Idle",
    "LookAtSakura",
    "LyingDown",
    "Walk",
  ]);
  const names = materials.map((m) => m.name);
  for (const part of ["eye", "satin", "jacket", "straw", "band"])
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

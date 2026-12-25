import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { UME_PLACE } from "./layout";
import { treeLimbs } from "./treeWind";

type Extras = { limbs: number[]; held?: number };

/** O que o modelo servido diz dos galhos (`wind_limbs` em build_sakura.py). */
function extrasOf(model: string, node: string): Extras {
  const file = readFileSync(`public/models/environment/${model}.glb`);
  const json = JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12))) as {
    nodes: { name: string; extras?: Extras }[];
  };
  const extras = json.nodes.find(({ name }) => name === node)?.extras;
  assert.ok(extras, `${node} has its limbs`);
  return extras;
}

const HERE = { position: [0, 0, 0], scale: 1, yaw: 0 } as const;
const TREES = [
  { name: "sakura", ...extrasOf("sakura", "Sakura_Hero_Wood"), place: HERE },
  { name: "ume", ...extrasOf("ume", "Ume_Wood"), place: UME_PLACE },
];
const limbOf = (model: number[], i: number) => {
  const [x, y, z, toX, toY, toZ, , parent, share] = model.slice(i * 9, i * 9 + 9);
  return {
    root: [x / 1000, y / 1000, z / 1000] as const,
    tip: [(x + toX) / 1000, (y + toY) / 1000, (z + toZ) / 1000] as const,
    parent,
    share: share / 1000,
  };
};

/** Quanto anda o ponto `p`, a uma fração `s` do galho `i`: a conta do shader. */
function push(t: Float32Array, i: number, s: number, [x, y, z]: readonly [number, number, number]) {
  const at = (k: number) => t[i * 16 + k];
  const [a, b, c] = [4, 5, 6].map((k) => at(k) + s * at(k + 4));
  return [
    at(0) + s * (at(3) + s * at(12)) + b * z - c * y,
    at(1) + s * (at(7) + s * at(13)) + c * x - a * z,
    at(2) + s * (at(11) + s * at(14)) + a * y - b * x,
  ];
}

test("every limb leaves one that comes before it, and only the trunk leaves none", () => {
  for (const { name, limbs } of TREES) {
    assert.equal(limbs.length % 9, 0);
    for (let i = 0; i < limbs.length / 9; i++) {
      const { parent, share } = limbOf(limbs, i);
      assert.ok(i === 0 ? parent === -1 : parent >= 0 && parent < i, `${name} ${i}`);
      assert.ok(share >= 0 && share <= 1, `${name} ${i}`);
    }
  }
});

test("no limb comes off the one it leaves, and the trunk stays still", () => {
  for (const { name, limbs, place } of TREES) {
    const { count, texels, pose } = treeLimbs(limbs, place);
    for (let time = 0; time < 60; time += 1.7) {
      pose(time, 1);
      for (let i = 1; i < count; i++) {
        const { root, parent, share } = limbOf(limbs, i);
        const own = push(texels, i, 0, root);
        const its = push(texels, parent, share, root);
        assert.ok(Math.hypot(...own.map((v, k) => v - its[k])) < 1e-5, `${name} ${i} at ${time}`);
      }
      assert.deepEqual([...texels.subarray(0, 16)], Array(16).fill(0), `${name}'s trunk`);
    }
  }
});

test("the strongest gust moves the tips, but never far", () => {
  for (const { name, limbs, place } of TREES) {
    const { count, texels, pose } = treeLimbs(limbs, place);
    let most = 0;
    for (let time = 0; time < 120; time += 0.9) {
      pose(time, 1);
      for (let i = 1; i < count; i++)
        most = Math.max(most, Math.hypot(...push(texels, i, 1, limbOf(limbs, i).tip)) * place.scale);
    }
    assert.ok(most > 0.05 && most < 0.25, `${name}: ${most} m`);
  }
});

test("without wind every limb is at rest", () => {
  for (const { limbs, place } of TREES) {
    const { texels, pose } = treeLimbs(limbs, place);
    pose(40, 1);
    assert.ok(texels.some((v) => v !== 0));
    pose(40, 0);
    assert.ok(texels.every((v) => v === 0));
  }
});

test("the limb held still at its tip is the one of the flower he touches", () => {
  const { limbs, held } = TREES[0];
  assert.ok(held);
  const { tip } = limbOf(limbs, held);
  // BLOSSOM_FACE em build_grove.py.
  assert.ok(Math.hypot(tip[0] - 1.63, tip[1] - 1.64, tip[2] + 0.71) < 0.02, `${tip}`);
});

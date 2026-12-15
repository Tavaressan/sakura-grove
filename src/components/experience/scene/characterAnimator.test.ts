import assert from "node:assert/strict";
import { test } from "node:test";
import { AnimationClip, NumberKeyframeTrack, Object3D } from "three";
import { CharacterAnimator } from "./characterAnimator";

// A stand-in rig: one bone whose x is the clip time, over the length of each clip.
function rig() {
  const root = new Object3D();
  const bone = new Object3D();
  bone.name = "Bone";
  root.add(bone);
  const clip = (name: string, duration: number) =>
    new AnimationClip(name, duration, [
      new NumberKeyframeTrack("Bone.position[x]", [0, duration], [0, duration]),
    ]);
  const animator = new CharacterAnimator(root, [
    clip("Idle", 10),
    clip("LyingDown", 14),
  ]);
  return { animator, bone };
}

test("a direct link finds him lying down already, the hat on the grass", () => {
  const { animator, bone } = rig();
  animator.settle("LyingDown");
  animator.update(1 / 60);
  // In the held part of LyingDown (9 s on), not at its start.
  assert.ok(
    bone.position.x >= 9 && bone.position.x < 9.1,
    `${bone.position.x}`,
  );
});

test("settling only sets where he starts", () => {
  const { animator, bone } = rig();
  animator.play("Idle");
  animator.update(1 / 60);
  animator.settle("LyingDown");
  animator.update(1 / 60);
  assert.ok(bone.position.x < 1, `${bone.position.x}`);
});

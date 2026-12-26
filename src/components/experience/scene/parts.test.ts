import assert from "node:assert/strict";
import { test } from "node:test";
import { BoxGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, Vector3 } from "three";
import { inParts } from "./parts";

const COUNT = 200;
function field() {
  const geometry = new BoxGeometry(0.1, 0.1, 0.1);
  geometry.setAttribute("rank", new InstancedBufferAttribute(Float32Array.from({ length: COUNT }, (_, i) => i), 1));
  const mesh = new InstancedMesh(geometry, new MeshBasicMaterial(), COUNT);
  for (let i = 0; i < COUNT; i++)
    mesh.setMatrixAt(i, new Matrix4().makeTranslation((i * 37) % 50, i % 7, (i * 13) % 20));
  return mesh;
}

test("every instance is in one part, with its own attributes", () => {
  const mesh = field();
  const at = new Matrix4();
  const wanted = new Matrix4();
  const found = new Set<number>();
  for (const part of inParts(mesh, 8, 0)) {
    const rank = part.geometry.getAttribute("rank");
    for (let i = 0; i < part.count; i++) {
      const from = rank.getX(i);
      part.getMatrixAt(i, at);
      mesh.getMatrixAt(from, wanted);
      assert.deepEqual(at.elements, wanted.elements);
      found.add(from);
    }
  }
  assert.equal(found.size, COUNT);
});

test("the sphere of a part holds its instances and the wind", () => {
  const at = new Matrix4();
  const place = new Vector3();
  for (const part of inParts(field(), 8, 0.5))
    for (let i = 0; i < part.count; i++) {
      part.getMatrixAt(i, at);
      const reach = place.setFromMatrixPosition(at).distanceTo(part.boundingSphere!.center);
      assert.ok(reach + 0.5 <= part.boundingSphere!.radius);
    }
});

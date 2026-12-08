import { useEffect, useMemo } from "react";
import {
  BufferGeometry,
  Float32BufferAttribute,
  MeshStandardMaterial,
} from "three";
import { PATH_END, PATH_START, pathCenterX } from "./layout";

const PATH_WIDTH = 1.7;

const GROUND_MATERIAL = new MeshStandardMaterial({ color: "#526b48" });
// The path lies 1 cm above the ground; polygonOffset pulls it toward the camera
// in the depth buffer so it never z-fights with the plane at distance.
const PATH_MATERIAL = new MeshStandardMaterial({
  color: "#b89a72",
  polygonOffset: true,
  polygonOffsetFactor: -2,
  polygonOffsetUnits: -2,
});

/** A single flat ribbon following the path centerline (one draw call, no overlaps). */
function buildPathRibbon(segments: number): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];
  const half = PATH_WIDTH / 2;
  const step = 0.01; // the path runs toward -Z
  for (let i = 0; i <= segments; i++) {
    const z = PATH_START[2] + ((PATH_END[2] - PATH_START[2]) * i) / segments;
    const x = pathCenterX(z);
    // Unit tangent (dx, -step) and its right-hand perpendicular (step, dx).
    const dx = pathCenterX(z - step) - x;
    const len = Math.hypot(dx, step);
    const sx = step / len;
    const sz = dx / len;
    positions.push(x - sx * half, 0.01, z - sz * half); // left
    positions.push(x + sx * half, 0.01, z + sz * half); // right
    normals.push(0, 1, 0, 0, 1, 0);
    if (i < segments) {
      const l = i * 2;
      index.push(l, l + 1, l + 2, l + 1, l + 3, l + 2); // both triangles face +Y
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return geometry;
}

/** Flat ground plus the path as one ribbon mesh. */
export function Ground({ segments }: { segments: number }) {
  const ribbon = useMemo(() => buildPathRibbon(segments), [segments]);
  useEffect(() => () => ribbon.dispose(), [ribbon]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={GROUND_MATERIAL}>
        <circleGeometry args={[40, 64]} />
      </mesh>
      <mesh geometry={ribbon} material={PATH_MATERIAL} />
    </group>
  );
}

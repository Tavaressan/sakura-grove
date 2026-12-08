import { PATH_END, PATH_START, pathCenterX } from "./layout";

const PATH_WIDTH = 1.7;
const SEGMENTS = 24;

/** Flat ground plus a path built from short slabs along the centerline. */
export function Ground() {
  const zs = Array.from(
    { length: SEGMENTS },
    (_, i) => PATH_START[2] + ((PATH_END[2] - PATH_START[2]) * i) / (SEGMENTS - 1),
  );
  const segLen = Math.abs(PATH_END[2] - PATH_START[2]) / (SEGMENTS - 1) + 0.15;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#526b48" />
      </mesh>
      {zs.slice(0, -1).map((z, i) => {
        const x0 = pathCenterX(z);
        const x1 = pathCenterX(zs[i + 1]);
        return (
          <mesh
            key={i}
            position={[(x0 + x1) / 2, 0.01, (z + zs[i + 1]) / 2]}
            rotation={[-Math.PI / 2, 0, Math.atan2(x1 - x0, zs[i + 1] - z)]}
          >
            <planeGeometry args={[PATH_WIDTH, segLen]} />
            <meshStandardMaterial color="#b89a72" />
          </mesh>
        );
      })}
    </group>
  );
}

import { MeshStandardMaterial } from "three";
import { SAKURA_POSITION } from "./layout";

const BARK = new MeshStandardMaterial({ color: "#3a2c2a" });
const blossom = (color: string) =>
  new MeshStandardMaterial({
    color,
    emissive: "#f0c4cf",
    emissiveIntensity: 0.15,
  });
const BLOSSOMS = [blossom("#e8a9ba"), blossom("#f0c4cf")];

// Blossom clusters as [x, y, z, radius] relative to the tree base.
// Each also carries a slight squash [sx, sy, sz] so the canopy reads organic.
const CLUSTERS: [number, number, number, number, [number, number, number]][] = [
  [0, 4.4, 0, 1.9, [1.1, 0.85, 1]],
  [-1.6, 3.8, 0.4, 1.3, [1.15, 0.8, 1]],
  [1.7, 3.9, -0.3, 1.4, [1, 0.85, 1.1]],
  [0.3, 5.5, -0.4, 1.2, [1.05, 0.8, 1]],
  [-0.9, 4.9, 0.9, 1.0, [1, 0.9, 1.1]],
  [1.2, 4.8, 0.8, 1.0, [1.1, 0.85, 1]],
];

/** Placeholder sakura: dark trunk plus pink blossom blobs; the visual anchor. */
export function Sakura({ segments }: { segments: number }) {
  return (
    <group position={[...SAKURA_POSITION]}>
      <mesh position={[0, 1.6, 0]} rotation={[0, 0, 0.08]} material={BARK}>
        <cylinderGeometry args={[0.28, 0.5, 3.2, segments]} />
      </mesh>
      <mesh position={[-0.7, 3.2, 0]} rotation={[0, 0, 0.9]} material={BARK}>
        <cylinderGeometry args={[0.1, 0.18, 1.8, segments]} />
      </mesh>
      <mesh position={[0.7, 3.3, 0]} rotation={[0, 0, -0.9]} material={BARK}>
        <cylinderGeometry args={[0.1, 0.18, 1.8, segments]} />
      </mesh>
      {CLUSTERS.map(([x, y, z, r, sq], i) => (
        <mesh
          key={i}
          position={[x, y, z]}
          scale={sq}
          material={BLOSSOMS[i % 2]}
        >
          <sphereGeometry args={[r, segments, Math.round(segments * 0.75)]} />
        </mesh>
      ))}
    </group>
  );
}

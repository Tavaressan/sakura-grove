import { SAKURA_POSITION } from "./layout";

// Blossom clusters as [x, y, z, radius] relative to the tree base.
const CLUSTERS: [number, number, number, number][] = [
  [0, 4.4, 0, 1.9],
  [-1.6, 3.8, 0.4, 1.3],
  [1.7, 3.9, -0.3, 1.4],
  [0.3, 5.5, -0.4, 1.2],
  [-0.9, 4.9, 0.9, 1.0],
  [1.2, 4.8, 0.8, 1.0],
];

/** Placeholder sakura: dark trunk plus pink blossom blobs; the visual anchor. */
export function Sakura() {
  return (
    <group position={[...SAKURA_POSITION]}>
      <mesh position={[0, 1.6, 0]} rotation={[0, 0, 0.08]}>
        <cylinderGeometry args={[0.28, 0.5, 3.2, 7]} />
        <meshStandardMaterial color="#3a2c2a" />
      </mesh>
      <mesh position={[-0.7, 3.2, 0]} rotation={[0, 0, 0.9]}>
        <cylinderGeometry args={[0.1, 0.18, 1.8, 6]} />
        <meshStandardMaterial color="#3a2c2a" />
      </mesh>
      <mesh position={[0.7, 3.3, 0]} rotation={[0, 0, -0.9]}>
        <cylinderGeometry args={[0.1, 0.18, 1.8, 6]} />
        <meshStandardMaterial color="#3a2c2a" />
      </mesh>
      {CLUSTERS.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial
            color={i % 2 ? "#f0c4cf" : "#e8a9ba"}
            emissive="#f0c4cf"
            emissiveIntensity={0.15}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}

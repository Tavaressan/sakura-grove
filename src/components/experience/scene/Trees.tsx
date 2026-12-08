import { pathCenterX } from "./layout";

type Tree = {
  x: number;
  z: number;
  h: number;
  r: number;
  kind: "cone" | "round" | "tall";
};

// Hand-placed (deterministic) so the silhouette read stays stable between edits.
// Left foreground is intentionally empty: hero copy sits there.
const TREES: Tree[] = [
  { x: -6.5, z: -3, h: 7, r: 1.6, kind: "cone" },
  { x: -4.2, z: -7, h: 9, r: 1.4, kind: "tall" },
  { x: -8, z: -9, h: 6, r: 2.2, kind: "round" },
  { x: -3, z: -12, h: 8, r: 1.8, kind: "cone" },
  { x: -6, z: -15, h: 10, r: 1.5, kind: "tall" },
  { x: 7.5, z: -1, h: 6, r: 2, kind: "round" },
  { x: 6, z: -6, h: 8, r: 1.5, kind: "cone" },
  { x: 8.5, z: -10, h: 9, r: 1.3, kind: "tall" },
  { x: 4.5, z: -12, h: 6.5, r: 2.2, kind: "round" },
  { x: 3, z: -17, h: 9, r: 1.6, kind: "cone" },
  { x: 10, z: -5, h: 7, r: 1.8, kind: "cone" },
  { x: -10, z: -14, h: 8, r: 2, kind: "round" },
];

// [x, z, radius]
const BUSHES: [number, number, number][] = [
  [-2.6, 2.5, 0.5],
  [-3.4, -1, 0.7],
  [4.8, 3, 0.55],
  [5.6, -3, 0.8],
  [-1.8, -6, 0.6],
  [2.8, -8, 0.7],
];

function TreeMesh({ x, z, h, r, kind }: Tree) {
  const trunkH = h * 0.35;
  const crownY = trunkH + (h - trunkH) / 2;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, trunkH / 2, 0]}>
        <cylinderGeometry args={[0.18, 0.28, trunkH, 6]} />
        <meshStandardMaterial color="#3b2f26" />
      </mesh>
      {kind === "cone" && (
        <mesh position={[0, crownY, 0]}>
          <coneGeometry args={[r, h - trunkH, 7]} />
          <meshStandardMaterial color="#2c4a34" flatShading />
        </mesh>
      )}
      {kind === "tall" && (
        <mesh position={[0, crownY, 0]} scale={[1, 2.4, 1]}>
          <icosahedronGeometry args={[r * 0.8, 0]} />
          <meshStandardMaterial color="#2f5238" flatShading />
        </mesh>
      )}
      {kind === "round" && (
        <mesh position={[0, trunkH + r * 0.8, 0]}>
          <icosahedronGeometry args={[r, 0]} />
          <meshStandardMaterial color="#3d5f3a" flatShading />
        </mesh>
      )}
    </group>
  );
}

export function Trees() {
  return (
    <group>
      {TREES.map((t, i) => (
        <TreeMesh key={i} {...t} />
      ))}
      {BUSHES.map(([x, z, s], i) => (
        <mesh key={i} position={[x, s * 0.5, z]} scale={[1.4, 1, 1.1]}>
          <icosahedronGeometry args={[s, 0]} />
          <meshStandardMaterial color="#4a6b40" flatShading />
        </mesh>
      ))}
      {/* Grass tufts hugging the path edge: cheap depth cue in the mid-ground. */}
      {[6, 3, 0, -4, -8].map((z, i) => (
        <mesh
          key={`t${i}`}
          position={[pathCenterX(z) + (i % 2 ? 1.3 : -1.3), 0.15, z]}
        >
          <coneGeometry args={[0.25, 0.3, 5]} />
          <meshStandardMaterial color="#6f8a55" flatShading />
        </mesh>
      ))}
    </group>
  );
}

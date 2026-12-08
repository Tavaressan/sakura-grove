import { MeshStandardMaterial } from "three";
import { pathCenterX } from "./layout";

// Materials are shared module constants: one program/uniform set per colour
// instead of one material per mesh.
const soft = (color: string) => new MeshStandardMaterial({ color });
const TRUNK = new MeshStandardMaterial({ color: "#3b2f26" });
const CONE = soft("#2c4a34");
const TALL = soft("#2f5238");
const ROUND = soft("#3d5f3a");
const BUSH = soft("#4a6b40");
const TUFT = soft("#6f8a55");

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

function TreeMesh({ x, z, h, r, kind, segments }: Tree & { segments: number }) {
  const trunkH = h * 0.35;
  const crownY = trunkH + (h - trunkH) / 2;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, trunkH / 2, 0]} material={TRUNK}>
        <cylinderGeometry
          args={[0.18, 0.28, trunkH, Math.round(segments / 2)]}
        />
      </mesh>
      {kind === "cone" && (
        <mesh position={[0, crownY, 0]} material={CONE}>
          <coneGeometry args={[r, h - trunkH, segments, 1]} />
        </mesh>
      )}
      {kind === "tall" && (
        <mesh position={[0, crownY, 0]} scale={[1, 2.4, 1]} material={TALL}>
          <sphereGeometry args={[r * 0.8, segments, segments]} />
        </mesh>
      )}
      {kind === "round" && (
        <mesh
          position={[0, trunkH + r * 0.8, 0]}
          scale={[1.08, 0.9, 1]}
          material={ROUND}
        >
          <sphereGeometry args={[r, segments, segments]} />
        </mesh>
      )}
    </group>
  );
}

const TUFT_ZS = [6, 3, 0, -4, -8];

/** `stride` keeps every Nth tree/bush/tuft (mobile profile); 1 keeps all. */
export function Trees({
  stride,
  segments,
}: {
  stride: number;
  segments: number;
}) {
  const every = <T,>(list: readonly T[]) =>
    list.filter((_, i) => i % stride === 0);
  return (
    <group>
      {every(TREES).map((t, i) => (
        <TreeMesh key={i} {...t} segments={segments} />
      ))}
      {every(BUSHES).map(([x, z, s], i) => (
        <mesh
          key={i}
          position={[x, s * 0.5, z]}
          scale={[1.4, 1, 1.1]}
          material={BUSH}
        >
          <sphereGeometry args={[s, segments, Math.round(segments * 0.75)]} />
        </mesh>
      ))}
      {/* Grass tufts hugging the path edge: cheap depth cue in the mid-ground. */}
      {every(TUFT_ZS).map((z, i) => (
        <mesh
          key={`t${i}`}
          position={[pathCenterX(z) + (i % 2 ? 1.3 : -1.3), 0.15, z]}
          material={TUFT}
        >
          <sphereGeometry args={[0.2, Math.round(segments / 2), 6]} />
        </mesh>
      ))}
    </group>
  );
}

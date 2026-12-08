import { CHARACTER_FACING_Y, CHARACTER_POSITION } from "./layout";

/**
 * Frontal placeholder built from primitives, following the outfit in the design
 * direction (light hat with dark band, brown blazer, white shirt, dark tie,
 * beige trousers, black shoes). The final character replaces this; not rigged.
 * Rounded primitives (capsules/spheres) keep it soft; `segments` scales cost.
 */
export function CharacterPlaceholder({ segments }: { segments: number }) {
  const cap = Math.max(4, Math.round(segments / 3));
  return (
    <group
      position={[...CHARACTER_POSITION]}
      rotation={[0, CHARACTER_FACING_Y, 0]}
    >
      {[-0.1, 0.1].map((x) => (
        <mesh
          key={x}
          position={[x, 0.04, 0.05]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[1.1, 1, 0.8]}
        >
          <capsuleGeometry args={[0.05, 0.18, cap, segments]} />
          <meshStandardMaterial color="#14120f" />
        </mesh>
      ))}
      <mesh position={[0, 0.5, 0]} scale={[1.6, 1, 1]}>
        <capsuleGeometry args={[0.1, 0.65, cap, segments]} />
        <meshStandardMaterial color="#c8b48f" />
      </mesh>
      <mesh position={[0, 1.2, 0]} scale={[1.75, 1, 1]}>
        <capsuleGeometry args={[0.13, 0.34, cap, segments]} />
        <meshStandardMaterial color="#6b4a32" />
      </mesh>
      <mesh position={[0, 1.24, 0.125]} scale={[2, 1, 0.3]}>
        <capsuleGeometry args={[0.03, 0.44, cap, segments]} />
        <meshStandardMaterial color="#f1ede4" />
      </mesh>
      <mesh position={[0, 1.2, 0.135]} scale={[0.9, 1, 0.3]}>
        <capsuleGeometry args={[0.025, 0.33, cap, segments]} />
        <meshStandardMaterial color="#1f1b19" />
      </mesh>
      {[-0.28, 0.28].map((x) => (
        <mesh key={x} position={[x, 1.15, 0]} scale={[1, 1, 1.15]}>
          <capsuleGeometry args={[0.06, 0.5, cap, segments]} />
          <meshStandardMaterial color="#6b4a32" />
        </mesh>
      ))}
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.12, segments, Math.round(segments * 0.75)]} />
        <meshStandardMaterial color="#d9a67f" />
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.015, segments]} />
        <meshStandardMaterial color="#d8cfb4" />
      </mesh>
      <mesh position={[0, 1.76, 0]}>
        <cylinderGeometry args={[0.12, 0.13, 0.11, segments]} />
        <meshStandardMaterial color="#d8cfb4" />
      </mesh>
      <mesh position={[0, 1.725, 0]}>
        <cylinderGeometry args={[0.132, 0.132, 0.03, segments]} />
        <meshStandardMaterial color="#2a2522" />
      </mesh>
    </group>
  );
}

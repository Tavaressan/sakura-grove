import { CHARACTER_FACING_Y, CHARACTER_POSITION } from "./layout";

/**
 * Frontal placeholder built from primitives, following the outfit in the design
 * direction (light hat with dark band, brown blazer, white shirt, dark tie,
 * beige trousers, black shoes). The final character replaces this; not rigged.
 */
export function CharacterPlaceholder() {
  return (
    <group
      position={[...CHARACTER_POSITION]}
      rotation={[0, CHARACTER_FACING_Y, 0]}
    >
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.04, 0.05]}>
          <boxGeometry args={[0.12, 0.08, 0.28]} />
          <meshStandardMaterial color="#14120f" />
        </mesh>
      ))}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[0.32, 0.85, 0.2]} />
        <meshStandardMaterial color="#c8b48f" />
      </mesh>
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.46, 0.6, 0.26]} />
        <meshStandardMaterial color="#6b4a32" />
      </mesh>
      <mesh position={[0, 1.24, 0.135]}>
        <boxGeometry args={[0.12, 0.5, 0.01]} />
        <meshStandardMaterial color="#f1ede4" />
      </mesh>
      <mesh position={[0, 1.2, 0.145]}>
        <boxGeometry args={[0.05, 0.38, 0.01]} />
        <meshStandardMaterial color="#1f1b19" />
      </mesh>
      {[-0.28, 0.28].map((x) => (
        <mesh key={x} position={[x, 1.15, 0]}>
          <boxGeometry args={[0.1, 0.62, 0.14]} />
          <meshStandardMaterial color="#6b4a32" />
        </mesh>
      ))}
      <mesh position={[0, 1.6, 0]}>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshStandardMaterial color="#d9a67f" />
      </mesh>
      <mesh position={[0, 1.7, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.015, 16]} />
        <meshStandardMaterial color="#d8cfb4" />
      </mesh>
      <mesh position={[0, 1.76, 0]}>
        <cylinderGeometry args={[0.12, 0.13, 0.11, 14]} />
        <meshStandardMaterial color="#d8cfb4" />
      </mesh>
      <mesh position={[0, 1.725, 0]}>
        <cylinderGeometry args={[0.132, 0.132, 0.03, 14]} />
        <meshStandardMaterial color="#2a2522" />
      </mesh>
    </group>
  );
}

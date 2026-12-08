// Placeholder scene for the bootstrap. The blockout (terrain, trees, sakura,
// character) and the journey camera arrive in the following M01 issues.
export function SakuraGroveScene() {
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[4, 6, 3]} intensity={1.2} color="#d8a66a" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#526b48" />
      </mesh>
      <mesh position={[0, 0.75, 0]}>
        <boxGeometry args={[0.6, 1.5, 0.4]} />
        <meshStandardMaterial color="#292723" />
      </mesh>
    </>
  );
}

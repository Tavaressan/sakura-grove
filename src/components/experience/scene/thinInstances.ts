import { InstancedMesh, Mesh, type Object3D } from "three";

/**
 * Draws only a share (0..1) of the instances of each listed node; 0 hides it. The
 * loaded model is cached and shared, so call what it returns to put it back.
 */
export function thinInstances(
  scene: Object3D,
  shares: Readonly<Record<string, number>>,
): () => void {
  const undo: (() => void)[] = [];
  scene.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const share = shares[node.name];
    if (share === 0) {
      node.visible = false;
      undo.push(() => (node.visible = true));
    } else if (share !== undefined && node instanceof InstancedMesh) {
      const full = node.count;
      node.count = Math.ceil(full * share); // stored shuffled: thins evenly
      undo.push(() => (node.count = full));
    }
  });
  return () => undo.forEach((restore) => restore());
}

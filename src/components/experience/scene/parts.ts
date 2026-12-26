// Uma malha instanciada é cortada da vista inteira ou nada, pela esfera que a envolve: uma
// copa com um só galho na tela desenha todas as flores. Em partes, cada uma com a sua esfera,
// o three só desenha as que a câmera vê. A imagem é a mesma.
import { BufferGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Vector3 } from "three";

/** Divide os lugares ao meio no eixo mais comprido, até ter `parts` grupos vizinhos. */
export function neighbors(places: readonly Vector3[], parts: number): number[][] {
  const split = (group: number[], into: number): number[][] => {
    if (into < 2 || group.length < 2) return [group];
    const low = new Vector3(Infinity, Infinity, Infinity);
    const high = low.clone().negate();
    for (const i of group) {
      low.min(places[i]);
      high.max(places[i]);
    }
    const size = high.sub(low);
    const axis = size.x >= size.y && size.x >= size.z ? "x" : size.y >= size.z ? "y" : "z";
    const sorted = [...group].sort((a, b) => places[a][axis] - places[b][axis]);
    const half = sorted.length >> 1;
    return [...split(sorted.slice(0, half), into >> 1), ...split(sorted.slice(half), into >> 1)];
  };
  return split(places.map((_, i) => i), parts);
}

/** Só as instâncias `picked` de um atributo. */
function pick(from: InstancedBufferAttribute, picked: readonly number[]) {
  const { itemSize } = from;
  const Kind = from.array.constructor as new (length: number) => typeof from.array;
  const array = new Kind(picked.length * itemSize);
  picked.forEach((at, i) => {
    for (let k = 0; k < itemSize; k++) array[i * itemSize + k] = from.array[at * itemSize + k];
  });
  return new InstancedBufferAttribute(array, itemSize, from.normalized);
}

const matrix = new Matrix4();

/**
 * As partes de `mesh`, com o material e os atributos dela, para desenhar no lugar dela.
 * `sway` é quanto (m) o vento leva uma instância para fora do lugar.
 */
export function inParts(mesh: InstancedMesh, parts: number, sway: number): InstancedMesh[] {
  const places = Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, matrix);
    return new Vector3().setFromMatrixPosition(matrix);
  });
  return neighbors(places, parts).map((picked) => {
    const geometry = new BufferGeometry();
    for (const [name, attribute] of Object.entries(mesh.geometry.attributes))
      geometry.setAttribute(
        name,
        attribute instanceof InstancedBufferAttribute ? pick(attribute, picked) : attribute,
      );
    geometry.setIndex(mesh.geometry.index);
    const part = new InstancedMesh(geometry, mesh.material, 0);
    part.instanceMatrix = pick(mesh.instanceMatrix, picked);
    if (mesh.instanceColor) part.instanceColor = pick(mesh.instanceColor, picked);
    part.count = picked.length;
    part.name = mesh.name;
    part.renderOrder = mesh.renderOrder;
    part.receiveShadow = mesh.receiveShadow;
    part.computeBoundingSphere();
    if (part.boundingSphere) part.boundingSphere.radius += sway;
    return part;
  });
}

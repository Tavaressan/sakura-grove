---
paths:
  - "src/components/experience/**/*.{ts,tsx}"
---

> Baseado na documentação oficial de three@0.187.0 (tag `r187`) e @react-three/fiber@9.8.2 (tag `v9.8.2`), consultada em 2026-12-09.
> Conhecimento externo, não um fato observado neste repositório — pode ficar desatualizado.
> Mantido à mão: o `/vetor:stack-practices --refresh` não atualiza este arquivo. Revise ao subir a versão de uma das libs.

# Three.js e React Three Fiber

## Frame loop

- Faça atualizações rápidas por mutação de refs dentro do `useFrame`. Não chame `setState` no `useFrame`, em intervalos nem em eventos rápidos como `onPointerMove` ([pitfalls]).
- Use o `delta` em vez de incrementos fixos, para a velocidade não depender da taxa de atualização da tela ([pitfalls]).
- Não crie objetos (`new Vector3()` etc.) dentro do `useFrame`: aloque fora e reutilize com `.set()` ([pitfalls]).
- Não assine estado rápido de forma reativa; leia o valor direto dentro do `useFrame` ([pitfalls]).
- Com `frameloop="demand"`, mutações não disparam render: chame `invalidate()`. Ele só agenda um frame, e várias chamadas não geram vários renders ([scaling]).
- Ao mudar `fov`, `aspect`, `near` ou `far` da câmera, chame `updateProjectionMatrix()` ([update]).

## Geometrias, materiais e draw calls

- Compartilhe geometrias e materiais que se repetem, no escopo do módulo ou com `useMemo` ([pitfalls], [scaling]).
- Cada mesh é uma draw call: o ideal é ter algumas centenas ou menos, e 1000 é o máximo. Reduza instanciando objetos repetidos ([scaling]).
- Use `InstancedMesh` para muitos objetos com a mesma geometria e material e transformações diferentes ([InstancedMesh]).
- Depois de `setMatrixAt`, marque `instanceMatrix.needsUpdate = true`; depois de `setColorAt`, `instanceColor.needsUpdate = true` ([InstancedMesh]).
- Se as instâncias mudarem de lugar, recalcule `computeBoundingBox()` e `computeBoundingSphere()`: frustum culling e raycasting dependem deles ([update]).
- Evite montar e desmontar partes da cena em runtime, porque buffers e materiais são recriados. Considere alternar `visible` ([pitfalls]).
- Carregue assets com `useLoader`, que faz cache por URL, em vez de loaders avulsos ([pitfalls], [scaling]).
- Mudar textura, fog, sombra, `transparent` ou `side` de um material já renderizado exige `material.needsUpdate = true` e recompila o shader, o que pode causar engasgos ([update]).

## Descarte de recursos

- O R3F tenta chamar `dispose()` em todo objeto desmontado. Para assets globais ou em cache, desligue com `dispose={null}` no objeto ou em um grupo pai ([objects]).
- O que for criado fora do ciclo do R3F é responsabilidade sua: geometrias, materiais, texturas e render targets não são liberados automaticamente, nem ao remover a mesh da cena ([dispose]).
- Descartar um material não descarta as texturas dele: chame `Texture.dispose()` à parte ([dispose]).
- Se suspeitar de vazamento, inspecione `renderer.info` ([dispose]).

[pitfalls]: https://github.com/pmndrs/react-three-fiber/blob/v9.8.2/docs/advanced/pitfalls.mdx
[scaling]: https://github.com/pmndrs/react-three-fiber/blob/v9.8.2/docs/advanced/scaling-performance.mdx
[objects]: https://github.com/pmndrs/react-three-fiber/blob/v9.8.2/docs/API/objects.mdx
[InstancedMesh]: https://github.com/mrdoob/three.js/blob/r187/src/objects/InstancedMesh.js
[update]: https://github.com/mrdoob/three.js/blob/r187/manual/pages/how-to-update-things.html
[dispose]: https://github.com/mrdoob/three.js/blob/r187/manual/pages/how-to-dispose-of-objects.html

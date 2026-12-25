// Gera os GLBs servidos em public/models/ a partir dos exports do Blender em assets/source-models/.
// Meshopt (EXT_meshopt_compression), como o `meshopt` "high" do glTF-Transform, mas sem quantizar
// POSITION: quantizar a posição reescreve o transform dos nós (ver quantize() do glTF-Transform),
// e a cena depende deles (pivô dos papéis, chapéu, espaço local do céu).
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS, EXTMeshoptCompression } from "@gltf-transform/extensions";
import { quantize, reorder, resample } from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../..", import.meta.url));
const models = [
  ["environment/grove-environment.glb", false],
  ["environment/sakura.glb", false],
  ["character/vitor-character.glb", true],
  ["environment/tanabata.glb", false],
  ["environment/ume.glb", false],
  ["companion/bird.glb", false],
];

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  "meshopt.encoder": MeshoptEncoder,
  "meshopt.decoder": MeshoptDecoder,
});

/** `_LIMB` (scene/treeWind.ts) só tem números inteiros: em 16 bits, comprime bem melhor. */
function wholeLimbs(document) {
  for (const node of document.getRoot().listNodes())
    for (const holder of [node.getExtension("EXT_mesh_gpu_instancing"), ...(node.getMesh()?.listPrimitives() ?? [])]) {
      const limb = holder?.getAttribute("_LIMB");
      limb?.setArray(Uint16Array.from(limb.getArray()));
    }
}

for (const [name, animated] of models) {
  const document = await io.read(`${root}assets/source-models/${name}`);
  wholeLimbs(document);
  await document.transform(
    // Resample: tira keyframes redundantes da animação do personagem, dentro da tolerância padrão.
    ...(animated ? [resample()] : []),
    reorder({ encoder: MeshoptEncoder, target: "size" }),
    // Os padrões do modo "high" do meshopt(), sem POSITION; NORMAL fica com o filtro octaédrico.
    quantize({
      pattern: /^(TEXCOORD|JOINTS|WEIGHTS|COLOR)(_\d+)?$/,
      patternTargets: /^(TEXCOORD|JOINTS|WEIGHTS|COLOR|NORMAL|TANGENT)(_\d+)?$/,
      quantizeNormal: 8,
    }),
  );
  document
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
  await io.write(`${root}public/models/${name}`, document);
  console.log(`models:optimize ${name}`);
}

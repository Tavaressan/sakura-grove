// Descomprime um GLB publicado (meshopt) num GLB simples, para a checagem de malha no Blender.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dequantize } from "@gltf-transform/functions";
import { MeshoptDecoder } from "meshoptimizer";
const [src, dst] = process.argv.slice(2);
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const doc = await io.read(src);
for (const e of doc.getRoot().listExtensionsUsed())
  if (e.extensionName === "EXT_meshopt_compression") e.dispose();
await doc.transform(dequantize());
await io.write(dst, doc);

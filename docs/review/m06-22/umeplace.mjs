// Põe a ume no lugar da cena (UME_PLACE em layout.ts) com um nó pai, para a checagem em espaço da cena.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
const [src, dst] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const scene = doc.getRoot().listScenes()[0];
const parent = doc
  .createNode("Ume_Place")
  .setTranslation([9.2, 2.1537, -7.6])
  .setScale([1.6, 1.6, 1.6]);
const a = (210 * Math.PI) / 180;
parent.setRotation([0, Math.sin(a / 2), 0, Math.cos(a / 2)]);
for (const n of scene.listChildren()) {
  scene.removeChild(n);
  parent.addChild(n);
}
scene.addChild(parent);
await io.write(dst, doc);

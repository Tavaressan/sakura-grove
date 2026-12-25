import { Color, Vector3, type MeshStandardMaterial } from "three";

/**
 * The warm outline on him against the rising sun (#165, from the spike of #156): shared
 * by all his materials, written each frame by Character.tsx. At strength 0 (every view
 * but the dawn) it adds nothing.
 */
export const RIM = {
  rimDir: { value: new Vector3(0, 1, 0) },
  rimStrength: { value: 0 },
  rimColor: { value: new Color("#ffc58a") },
};

/**
 * Adds to a material a Fresnel term on the sun's side of him, weighted by how far the
 * sun is behind him as the camera sees it: his outline lights up against the light.
 * Keeps a compile hook the material already has. `rimShare` lets a later hook hold it back
 * at a point (face.ts).
 */
export function withRim(material: MeshStandardMaterial) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    // A uniform, not a branch in the source: three shares the program between his materials.
    Object.assign(shader.uniforms, RIM, {
      rimUnder: { value: material.name === "character-skin" ? 0 : 1 },
    });
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        "uniform vec3 rimDir;\nuniform float rimStrength;\nuniform vec3 rimColor;\nuniform float rimUnder;\nfloat rimShare = 1.0;\nvoid main() {",
      )
      .replace(
        "#include <opaque_fragment>",
        `{
    vec3 V = normalize(vViewPosition);
    vec3 L = normalize((viewMatrix * vec4(rimDir, 0.0)).xyz);
    float fresnel = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 4.0);
    // Only where the sun is behind him: none with the sun behind the camera.
    float behind = clamp(dot(-V, L), 0.0, 1.0);
    float side = clamp(dot(normal, L) + 0.6, 0.0, 1.0);
    // Relief finer than a pixel (ear folds, lapel edges) would sparkle: it gets none.
    float relief = 1.0 - smoothstep(0.12, 0.36, length(fwidth(normal)));
    // The sun does not reach skin that faces the ground: under the chin stays in shade.
    float down = smoothstep(0.25, 0.7, -dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
    relief *= mix(1.0, rimUnder, down);
    outgoingLight += rimColor * fresnel * side * behind * relief * rimShare * 1.6 * rimStrength;
  }
  #include <opaque_fragment>`,
      );
  };
  material.needsUpdate = true;
}

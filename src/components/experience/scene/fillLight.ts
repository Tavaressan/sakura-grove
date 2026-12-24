import { Color, Vector3, type MeshStandardMaterial } from "three";

/**
 * A soft light on him alone (#215): by day it comes from ahead of him, where the sun
 * behind him leaves his face without light, and at night from over the camera's side, so
 * the jacket keeps its shape against the grass. Shared by all his materials, written
 * each frame by Character.tsx. The grove does not receive it, and at strength 0 (the
 * golden hour, the sunset and the dawn) it adds nothing.
 */
export const FILL = {
  fillDir: { value: new Vector3(0, 0, 1) },
  fillColor: { value: new Color(0, 0, 0) },
};

/** Adds the light to a material, before its own compile hook, if it has one. */
export function withFill(material: MeshStandardMaterial) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, FILL);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        "uniform vec3 fillDir;\nuniform vec3 fillColor;\nvoid main() {",
      )
      .replace(
        "#include <lights_fragment_begin>",
        `#include <lights_fragment_begin>
  {
    IncidentLight fill;
    fill.color = fillColor;
    fill.direction = normalize((viewMatrix * vec4(fillDir, 0.0)).xyz);
    fill.visible = true;
    RE_Direct(fill, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  }`,
      );
  };
  material.needsUpdate = true;
}

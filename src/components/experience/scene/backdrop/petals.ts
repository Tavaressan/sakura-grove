// The material of the flowers that are modeled, petal by petal: the sakura's and the ume's.
import { DoubleSide, MeshLambertMaterial } from "three";
import { AIR_UNIFORMS } from "./air";

/**
 * Petals: matte, seen from both sides, and thin enough to let through some of the light
 * behind them, so the shaded side of the crown keeps its color instead of turning brown. `glow` is how much.
 */
export function petals(glow = 0.34) {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  // three tells programs apart by the source of the hook, which is the same for every glow.
  material.customProgramCacheKey = () => `petals:${glow}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.litColor = AIR_UNIFORMS.litColor;
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform vec3 litColor;\nvoid main() {")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(dot(litColor, vec3(0.3, 0.5, 0.2))), litColor, 0.3) * ${glow.toFixed(2)};`,
      );
  };
  return material;
}

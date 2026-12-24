import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { DoubleSide, ShaderMaterial, Vector3 } from "three";
import type { QualityProfile } from "../../runtime/quality";
import { setClouds } from "../dusk";
import { closeUp } from "../Haze";
import { AIR_GLSL, AIR_UNIFORMS } from "./air";
import { cloudTarget, paintClouds } from "./clouds";
import { Flock } from "./Flock";
import { columns, ring } from "./land";
import { paintTrees, SOFT_EDGES, TREE_SHEET } from "./paint";
import { HILLS, hillHeight, peakHeight, RANGE } from "./relief";
import { alone, cards, plant } from "./woods";

const LAND_VERTEX = /* glsl */ `
varying vec3 vPlace;
varying vec3 vNormal;
void main() {
  vPlace = position;
  vNormal = normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`;

const END = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

/** Rock and snow. The snow lies above a ragged line, and slides off what is steep. */
const mountains = () =>
  new ShaderMaterial({
    uniforms: AIR_UNIFORMS,
    vertexShader: LAND_VERTEX,
    fragmentShader: /* glsl */ `
      varying vec3 vPlace;
      varying vec3 vNormal;
      ${AIR_GLSL}
      void main() {
        vec3 n = normalize(vNormal);
        vec2 q = vec2(atan(vPlace.x, vPlace.z) * 190.0, vPlace.y);
        // Small ribs of rock the mesh is too coarse for.
        float rib = grain(vec2(q.x * 0.55 + q.y * 0.35, q.y * 0.22)) - 0.5;
        float rib2 = grain(vec2(q.x * 1.7 - q.y * 0.8, q.y * 0.6) + 40.0) - 0.5;
        float rib3 = grain(vec2(q.x * 4.1 + q.y * 1.2, q.y * 1.7) + 90.0) - 0.5;
        vec3 across = normalize(vec3(vPlace.z, 0.0, -vPlace.x));
        n = normalize(n + across * (rib * 0.5 + rib2 * 0.4 + rib3 * 0.25) + vec3(0.0, rib2 * 0.25, 0.0));
        // Snow above a ragged line; lower down, only in long gullies. It slides off cliffs.
        float gully = grain(vec2(q.x * 0.42 + q.y * 0.16, q.y * 0.05 + 7.0)) - 0.5;
        float line = 17.0 + 16.0 * gully + 5.0 * rib;
        float snow = smoothstep(line - 1.5, line + 5.0, vPlace.y);
        float cliff = smoothstep(0.47, 0.36, n.y + rib * 0.12 + gully * 0.22);
        snow *= 1.0 - 0.85 * cliff * (1.0 - 0.7 * smoothstep(26.0, 50.0, vPlace.y));
        float day = smoothstep(-0.05, 0.75, dot(n, lightFrom));
        vec3 rock = mix(vec3(0.13, 0.16, 0.22), vec3(0.25, 0.26, 0.29), grain(q * vec2(0.8, 1.9) + 9.0));
        rock = mix(rock, vec3(0.10, 0.17, 0.15), smoothstep(14.0, 5.0, vPlace.y));
        vec3 ground = mix(rock, vec3(0.90, 0.93, 1.0), snow);
        vec3 color = ground * (shadeColor * 0.8 + litColor * day * 1.15);
        float far = mix(0.40, 0.08, smoothstep(6.0, 40.0, vPlace.y));
        float low = 0.9 * smoothstep(15.0, 3.0, vPlace.y + 5.0 * (grain(q * vec2(0.05, 0.1)) - 0.5));
        gl_FragColor = vec4(air(color, vPlace, far, low), 1.0);
        ${END}
      }
    `,
  });

/** Meadow and shade under the woods. */
const hills = () =>
  new ShaderMaterial({
    uniforms: AIR_UNIFORMS,
    vertexShader: LAND_VERTEX,
    fragmentShader: /* glsl */ `
      varying vec3 vPlace;
      varying vec3 vNormal;
      ${AIR_GLSL}
      void main() {
        vec3 n = normalize(vNormal);
        float r = length(vPlace.xz - vec2(0.0, -10.0));
        float patches = grain(vPlace.xz * 0.11) * 0.6 + grain(vPlace.xz * 0.4 + 5.0) * 0.4;
        vec3 ground = mix(vec3(0.10, 0.17, 0.055), vec3(0.30, 0.36, 0.11), patches);
        float day = smoothstep(-0.05, 0.85, dot(n, lightFrom));
        vec3 color = ground * (shadeColor * 0.9 + litColor * day * 1.5);
        float away = smoothstep(60.0, 160.0, r);
        float low = 0.35 * smoothstep(5.0, -2.0, vPlace.y) * smoothstep(66.0, 110.0, r);
        gl_FragColor = vec4(air(color, vPlace, 0.10 + 0.50 * away, low), 1.0);
        ${END}
      }
    `,
  });

/** Painted trees: the red of the painting is the light, each kind has its greens. */
const woods = (map: ReturnType<typeof paintTrees>) =>
  new ShaderMaterial({
    uniforms: { ...AIR_UNIFORMS, map: { value: map } },
    side: DoubleSide,
    ...SOFT_EDGES,
    vertexShader: /* glsl */ `
      attribute vec4 place;
      attribute vec4 look;
      varying vec2 vUv;
      varying vec3 vPlace;
      varying vec3 vLook;
      varying float vUp;
      void main() {
        vec3 toward = cameraPosition - place.xyz;
        vec2 side = normalize(vec2(toward.z, -toward.x));
        // Some are painted facing the other way.
        float turned = look.z > 0.0 ? 1.0 : -1.0;
        // No two cherries of one form are as wide, or stand as straight.
        float cherry = step(2.5, look.x);
        float across = position.x * (1.0 + 0.14 * cherry * sin(look.z * 23.0))
          + position.y * position.y * 0.09 * cherry * sin(look.z * 41.0);
        vec3 p = place.xyz + vec3(side.x, 0.0, side.y) * across * place.w
          + vec3(0.0, position.y * place.w, 0.0);
        vUv = vec2((look.x + 0.5 + position.x * turned * 0.98) / ${TREE_SHEET.across}.0,
                   1.0 - (look.y + 1.0 - position.y * 0.98 - 0.01) / ${TREE_SHEET.down}.0);
        vPlace = p;
        vLook = vec3(look.x, look.z, look.w);
        vUp = position.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      varying vec2 vUv;
      varying vec3 vPlace;
      varying vec3 vLook;
      varying float vUp;
      ${AIR_GLSL}
      void main() {
        vec4 painted = texture2D(map, vUv);
        float a = (painted.a - 0.5) / max(fwidth(painted.a), 0.0001) + 0.5;
        if (a <= 0.02) discard;
        vec3 dark = vec3(0.035, 0.085, 0.030), light = vec3(0.30, 0.40, 0.10);
        if (vLook.x > 2.5) { dark = vec3(0.46, 0.25, 0.32); light = vec3(0.98, 0.80, 0.84); }
        else if (vLook.x > 1.5) { dark = vec3(0.018, 0.058, 0.040); light = vec3(0.13, 0.25, 0.12); }
        else if (vLook.x > 0.5) { dark = vec3(0.045, 0.085, 0.035); light = vec3(0.33, 0.37, 0.14); }
        vec3 leaves = mix(dark, light, painted.r * painted.r * (3.0 - 2.0 * painted.r));
        if (vLook.x > 2.5) {
          // From the almost white of a Somei-yoshino to the pink of a Kanzan.
          leaves *= mix(vec3(1.02, 0.80, 0.90), vec3(1.04, 1.05, 1.03), fract(abs(vLook.y) * 7.3));
          leaves = mix(vec3(0.10, 0.055, 0.05), leaves, smoothstep(0.08, 0.16, painted.r));
        }
        leaves *= 1.0 + 0.22 * vLook.y;
        vec3 color = leaves * (shadeColor * 0.8 + litColor * (0.25 + 1.35 * painted.r));
        float low = 0.5 * smoothstep(0.5, 0.0, vUp) * vLook.z + 0.3 * smoothstep(7.0, 0.0, vPlace.y) * vLook.z;
        gl_FragColor = vec4(air(color, vPlace, 0.08 + 0.52 * vLook.z, low), clamp(a, 0.0, 1.0));
        ${END}
      }
    `,
  });

const SOUTH = { from: -48, to: 66 };
const NORTH = { from: 112, to: 236 };

/**
 * The land beyond the grove and the clouds: mountains with snow, wooded hills in front of
 * them, and the painted sky. Nothing here is downloaded: it is all made when the scene
 * starts, from relief.ts, paint.ts and clouds.ts.
 */
export function Backdrop({ quality }: { quality: QualityProfile }) {
  const gl = useThree((s) => s.gl);
  const narrow = useThree((s) => s.size.width < s.size.height);

  const clouds = useMemo(() => cloudTarget(quality.backdrop.clouds), [quality]);
  useEffect(() => {
    const paint = () => paintClouds(gl, clouds);
    paint();
    setClouds(clouds.texture);
    const el = gl.domElement;
    el.addEventListener("webglcontextrestored", paint);
    return () => {
      el.removeEventListener("webglcontextrestored", paint);
      setClouds(null);
      clouds.dispose();
    };
  }, [gl, clouds]);

  const land = useMemo(() => {
    const { detail, trees, cell } = quality.backdrop;
    const map = paintTrees(cell);
    const wood = woods(map);
    const parts = {
      peaks: ring(columns(0.24 / detail), Math.round(62 * detail), RANGE, (x, z) =>
        peakHeight(x, z, narrow),
      ),
      hills: ring(columns(0.8 / detail), Math.round(34 * detail), HILLS, hillHeight),
      south: cards(plant(SOUTH.from, SOUTH.to, Math.round(2100 * trees), 11)),
      north: cards(plant(NORTH.from, NORTH.to, Math.round(1900 * trees), 29)),
      field: cards(alone(() => -0.1)),
      rock: mountains(),
      meadow: hills(),
      wood,
    };
    return { ...parts, dispose: () => [map, ...Object.values(parts)].forEach((p) => p.dispose()) };
  }, [quality, narrow]);
  useEffect(() => () => land.dispose(), [land]);

  useFrame(({ camera }) => {
    AIR_UNIFORMS.airClose.value = 0.62 * closeUp(camera.position as Vector3);
  });

  return (
    <group>
      <mesh name="Backdrop_Mountains" geometry={land.peaks} material={land.rock} />
      <mesh name="Backdrop_Hills" geometry={land.hills} material={land.meadow} />
      <mesh name="Backdrop_Woods_South" geometry={land.south} material={land.wood} />
      <mesh name="Backdrop_Woods_Field" geometry={land.field} material={land.wood} />
      <mesh name="Backdrop_Woods_North" geometry={land.north} material={land.wood} />
      <Flock />
    </group>
  );
}

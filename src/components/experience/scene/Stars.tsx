import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import {
  Color,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
  type Camera,
} from "three";
import { drawnTimeOfDay } from "./nightSky";
import { selectedTool } from "./selectedTool";

// VETOR-PLACEHOLDER(#81) the single star's look: a plain dot over the lake, which
// brightens and grows when its tool is selected.
const PLACES: readonly (readonly [number, number, number])[] = [[12, 28, -75]];
const RADIUS = 0.45;
const GROWTH = 0.8;
const DIM = new Color("#9fb0d8");
const BRIGHT = new Color("#fff4d6");
/** Seconds to brighten fully. */
const BRIGHTEN_TIME = 0.4;

const GEOMETRY = new SphereGeometry(RADIUS, 10, 6);

type Star = { mesh: Mesh; slug: string; glow: number; place: string };

const point = new Vector3();

/** Toward bright while its tool is selected, and back; sized by the time of day. */
function brighten(star: Star, night: number, seconds: number) {
  const goal = star.slug === selectedTool() ? 1 : 0;
  const step = seconds / BRIGHTEN_TIME;
  star.glow += MathUtils.clamp(goal - star.glow, -step, step);
  star.mesh.visible = night > 0;
  star.mesh.scale.setScalar(night * (1 + GROWTH * star.glow));
  (star.mesh.material as MeshBasicMaterial).color
    .copy(DIM)
    .lerp(BRIGHT, star.glow);
}

/**
 * Lays the button of a star over it (globals.css). Returns whether the star is on
 * screen.
 */
function placeButton(
  star: Star,
  camera: Camera,
  size: { width: number; height: number },
) {
  point.copy(star.mesh.position).project(camera);
  const x = ((1 + point.x) / 2) * size.width;
  const y = ((1 - point.y) / 2) * size.height;
  const place = `${Math.round(x)},${Math.round(y)}`;
  if (place !== star.place) {
    star.place = place;
    const style = document.getElementById(`star-${star.slug}`)?.parentElement
      ?.style;
    style?.setProperty("--x", `${x}px`);
    style?.setProperty("--y", `${y}px`);
  }
  return point.z < 1 && x > 0 && x < size.width && y > 0 && y < size.height;
}

/**
 * The tool stars: one per tool, in the order of `tools`. The scene holds no tool
 * text; it places each button of the #constellations list over its star, and the
 * star brightens while its tool is selected.
 */
export function Stars({ tools }: { /** Tool slugs. */ tools: readonly string[] }) {
  const group = useRef<Star[]>([]);
  const meshes = useRef<(Mesh | null)[]>([]);
  const shown = useRef<boolean | null>(null);

  useLayoutEffect(() => {
    group.current = tools.flatMap((slug, i) => {
      const mesh = meshes.current[i];
      return mesh ? [{ mesh, slug, glow: 0, place: "" }] : [];
    });
    // Their buttons may lie over them now.
    const root = document.documentElement;
    root.dataset.stars = "lit";
    return () => {
      delete root.dataset.stars;
    };
  }, [tools]);

  useFrame(({ camera, size }, delta) => {
    const night = drawnTimeOfDay();
    let inView = night > 0;
    for (const star of group.current) {
      brighten(star, night, delta);
      inView = placeButton(star, camera, size) && inView;
    }
    if (inView === shown.current) return;
    shown.current = inView;
    const list = document.getElementById("constellations");
    if (list) list.dataset.inView = String(inView);
  });

  return (
    <>
      {tools.map((slug, i) => (
        <mesh
          key={slug}
          ref={(mesh) => {
            meshes.current[i] = mesh;
          }}
          geometry={GEOMETRY}
          position={PLACES[i % PLACES.length] as [number, number, number]}
          visible={false}
        >
          <meshBasicMaterial color={DIM} fog={false} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

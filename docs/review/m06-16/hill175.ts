// Issue #175 (amostra, não vai para a main): a ameixeira maior sob ele, a câmera da noite (e de
// Katawaredoki) mais perto ou virada, e a árvore da direita movida. Sem parâmetros a página é a de hoje.
// Esta cópia é a de src/components/experience/hill175.ts do hill175.patch, para os scripts desta pasta rodarem sem o patch.
//   ?ume=x,z,escala,giro   onde fica a ameixeira (giro em graus, de +Z para +X), como no #169
//   ?umeglb=nome           qual GLB de public/models/environment/ume-<nome>.glb
//   ?tree=x,z,dx,dz        a árvore cujo tronco está mais perto de (x, z), movida (dx, dz) metros
//   ?tree=x,z,hide         a mesma, escondida (para medir o que ela cobre)
//   ?cam=nome              câmeras e céu de CAMS abaixo
import type { Vector3Tuple } from "three";

type Pose = {
  position?: Vector3Tuple;
  /** Só a viagem até a vista: a curva da posição e a do alvo (waypoints.ts). */
  via?: Vector3Tuple;
  targetVia?: Vector3Tuple;
  target?: Vector3Tuple;
  fov?: number;
  minHfov?: number;
  narrow?: { position?: Vector3Tuple; target?: Vector3Tuple; fov?: number; minHfov?: number };
};

export type HillCam = {
  katawaredoki?: Pose;
  constellations?: Pose;
  /** Só `via`/`targetVia`: a viagem da noite à alvorada, sem mudar a vista da alvorada. */
  horizon?: Pick<Pose, "via" | "targetVia">;
  /** O céu das estrelas (scene/starPlaces.ts): graus sobre o horizonte e para os lados. */
  sky?: { floor?: number; floorNarrow?: number; side?: number; sideNarrow?: number };
};

// As câmeras das amostras (docs/review/m06-16/REVIEW.md). Katawaredoki e a vista da alvorada ficam as de hoje.
const PHONE_BACK = {
  // Nas telas em pé, a câmera recua 4,7 m e sobe 0,7 m, e o céu começa a 18° (hoje 6°): a copa fica abaixo.
  narrow: { position: [12.6, 4.6, 3.5], target: [7.24, 6.38, -7.99], minHfov: 52 },
} satisfies Pose;
// A ameixeira à esquerda dele fica no caminho de hoje da noite à alvorada (que passa pela esquerda dele): a viagem
// passa pela direita, entre ele e a árvore da direita movida. A vista da alvorada não muda.
const AROUND_HIS_RIGHT = { via: [15, 3.8, -11], targetVia: [2, 2.4, -10] } satisfies Pose;
export const CAMS: Readonly<Record<string, HillCam>> = {
  // 1: a ameixeira grande à esquerda dele; a câmera da noite 2 m mais perto e 0,5 m mais baixa, virada 3° à
  // direita e 2,4° mais para baixo.
  v1: {
    constellations: { position: [12.6, 3.4, -3.2], target: [10.4, 1.62, -15.68], ...PHONE_BACK },
    horizon: AROUND_HIS_RIGHT,
    sky: { floorNarrow: 18 },
  },
  // 2: a ameixeira grande à direita dele; a câmera da noite 1,4 m mais perto, 1 m à esquerda e 0,5 m mais baixa,
  // virada 12° à esquerda e 2,4° mais para baixo. Nas telas em pé, 3,2 m para trás, 1,5 m mais alta, e o céu a
  // partir de 14°.
  v2: {
    constellations: {
      position: [11.6, 3.4, -2.2],
      target: [6.24, 1.62, -13.69],
      narrow: { position: [11.6, 5.4, 2], target: [9.38, 6.29, -10.57], minHfov: 52 },
    },
    sky: { floorNarrow: 14 },
  },
  // 3: a ameixeira de 1, a câmera da noite no lugar de hoje, só virada 23° à direita (e 2,4° mais para baixo).
  v3: {
    constellations: { target: [14.8, 2.12, -13.68], ...PHONE_BACK },
    horizon: AROUND_HIS_RIGHT,
    sky: { floorNarrow: 18 },
  },
};

const params =
  typeof window === "undefined"
    ? new URLSearchParams()
    : new URLSearchParams(window.location.search);

const numbers = (name: string) => params.get(name)?.split(",").map(Number) ?? null;

export type UmePlace = { x: number; z: number; scale: number; yaw: number };
const ume = numbers("ume");
export const UME: UmePlace | null = ume
  ? { x: ume[0], z: ume[1], scale: ume[2] ?? 1, yaw: ume[3] ?? 0 }
  : null;
export const UME_GLB = params.get("umeglb") ?? "v0";

export type TreeMove = { x: number; z: number; dx: number; dz: number; hide: boolean };
const tree = params.get("tree")?.split(",") ?? null;
export const TREE: TreeMove | null = tree
  ? { x: +tree[0], z: +tree[1], dx: +tree[2] || 0, dz: +tree[3] || 0, hide: tree[2] === "hide" }
  : null;

export const CAM: HillCam | null = CAMS[params.get("cam") ?? ""] ?? null;

/** Os waypoints com as poses de `cam`. */
export function withCam<W extends { id: string; narrow?: object }>(waypoints: W[], cam: HillCam | null = CAM): W[] {
  if (!cam) return waypoints;
  return waypoints.map((w) => {
    const pose: Pose | undefined = cam[w.id as "katawaredoki" | "constellations" | "horizon"];
    return pose ? { ...w, ...pose, narrow: { ...w.narrow, ...pose.narrow } } : w;
  });
}

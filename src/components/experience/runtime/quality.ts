// Quality profiles. One small, explicit switch between a full desktop scene and
// a simpler mobile one. The scene is always the same composition and narrative;
// the mobile profile only reduces cost (shadows and how much vegetation is
// drawn). New effects must be gated by a field here
// rather than added unconditionally.

export type QualityId = "desktop" | "mobile";

export type QualityProfile = {
  id: QualityId;
  /** Canvas device pixel ratio range [min, max]. */
  dpr: [number, number];
  /** One shadow map: the character and the sakura, on the ground. */
  shadows: boolean;
  /**
   * Share (0..1) of the instances drawn, by node of the environment models; 0 hides
   * the node, and a node that is not listed is drawn whole. Never thin
   * `Sakura_Grove_Wood` or `Trees_Open_Wood`: they are the trunks of foliage that
   * lives in another node, so it would float (docs/review/m02/environment/README.md).
   */
  environment: Readonly<Record<string, number>>;
  /** Size (px) of the painted barks of the sakura and the ume (scene/backdrop/bark.ts). */
  bark: number;
  /**
   * The ground near the journey (scene/backdrop/turf.ts, grass.ts): size (px) of its painted
   * tile, tufts of low grass per square meter, how wide a blade is (1 is a desktop's;
   * fewer blades are wider, to cover the same), and the petals fallen under the sakuras.
   */
  ground: { turf: number; grass: number; blade: number; petals: number };
  /**
   * As estrelas do catálogo (scene/starCatalog.ts), das mais brilhantes às mais fracas: as do
   * firmamento (scene/Firmament.tsx), e quantas delas o lago espelha. As das ferramentas
   * aparecem todas em qualquer perfil (D12).
   */
  stars: number;
  mirroredStars: number;
  /**
   * The stars mirrored in the lake (scene/StarReflection.tsx): swaying with the water,
   * still, or not drawn. A phone keeps them, still (S5).
   */
  reflection: "wobbling" | "still" | "off";
  /** Falling petals around the camera (scene/Petals.tsx), in one draw call. */
  petals: number;
  /** The petals of the ume that rise to the Milky Way (scene/PetalRiver.tsx), in one draw call. */
  river: number;
  /**
   * The effects of the lens (scene/post/PostEffects.tsx) that need the depth of each pixel,
   * which is dear on a phone: the soft distance of the close views and the trail of a moving
   * camera. Every profile has the others: the glow, the shafts of the sun, the colors of the
   * hour, the darker edges and the grain.
   */
  lens: boolean;
  /**
   * The land beyond the grove (scene/backdrop/): how fine its meshes are and the share of
   * its trees (1 is all), the size of a painted tree and the width of the clouds (px),
   * how many tufts of grass stand on the field,
   * and the size of the lake's mirror as a share of the screen's, with its samples.
   */
  backdrop: {
    detail: number;
    trees: number;
    cell: number;
    clouds: number;
    grass: number;
    mirror: number;
    mirrorSamples: number;
  };
};

export const QUALITY_PROFILES: Record<QualityId, QualityProfile> = {
  desktop: {
    id: "desktop",
    dpr: [1, 1.5],
    shadows: true,
    environment: {},
    bark: 1024,
    ground: { turf: 1024, grass: 46, blade: 1, petals: 1500 },
    stars: 3600,
    mirroredStars: 900,
    reflection: "wobbling",
    petals: 700,
    river: 1500,
    lens: true,
    backdrop: { detail: 1, trees: 1.4, cell: 512, clouds: 4096, grass: 6500, mirror: 0.6, mirrorSamples: 4 },
  },
  mobile: {
    id: "mobile",
    // Phone screens are 2x to 3x: drawn at 1x, every edge is visibly jagged.
    dpr: [1, 2],
    shadows: false,
    environment: {
      Terrain_Stones: 0,
      Sakura_Grove_Wood: 0,
      Sakura_Grove_Blossoms: 0,
      Trees_Near_Leaves: 0.25,
      TreeLine_Araucaria: 0.25,
      TreeLine_Spreading: 0.2,
      TreeLine_Round: 0.15,
      TreeLine_Tall: 0.15,
      Grass_Short: 0.3,
      Grass_Tall: 0.4,
      Shore_Reeds: 0.2,
      Undergrowth_Bushes: 0.2,
    },
    bark: 512,
    ground: { turf: 512, grass: 20, blade: 1.5, petals: 450 },
    stars: 1700,
    mirroredStars: 300,
    reflection: "still",
    petals: 300,
    river: 650,
    lens: false,
    backdrop: { detail: 0.6, trees: 0.8, cell: 256, clouds: 2048, grass: 2200, mirror: 0.5, mirrorSamples: 0 },
  },
};

/**
 * Picks a profile once, on the client. Heuristic: a narrow viewport or a coarse
 * primary pointer means a phone/tablet; very low reported cores or memory (when
 * the browser exposes them) means a constrained device. Anything else: desktop.
 */
export function detectQuality(): QualityProfile {
  if (typeof window === "undefined") return QUALITY_PROFILES.desktop;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const small =
    window.matchMedia("(max-width: 768px)").matches ||
    window.matchMedia("(pointer: coarse)").matches ||
    (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2) ||
    (nav.deviceMemory !== undefined && nav.deviceMemory <= 2);
  return QUALITY_PROFILES[small ? "mobile" : "desktop"];
}

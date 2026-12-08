// Quality profiles. One small, explicit switch between a full desktop scene and
// a simpler mobile one. The scene is always the same composition and narrative;
// the mobile profile only reduces cost (pixel ratio, antialiasing, vegetation
// count, geometry detail). There are no shadows or post-processing in either
// profile today, so there is nothing to turn off there; new effects must be
// gated by a field here rather than added unconditionally.

export type QualityId = "desktop" | "mobile";

export type QualityProfile = {
  id: QualityId;
  /** Canvas device pixel ratio range [min, max]. */
  dpr: [number, number];
  antialias: boolean;
  /** Keep every Nth tree, bush and grass tuft (1 = all). */
  vegetationStride: 1 | 2;
  /** Samples along the path ribbon. */
  pathSegments: number;
  /** Radial segments of rounded forms (canopies, blossoms, trunks, character). */
  roundSegments: number;
};

export const QUALITY_PROFILES: Record<QualityId, QualityProfile> = {
  desktop: {
    id: "desktop",
    dpr: [1, 1.5],
    antialias: true,
    vegetationStride: 1,
    pathSegments: 24,
    roundSegments: 24,
  },
  mobile: {
    id: "mobile",
    dpr: [1, 1],
    antialias: false,
    vegetationStride: 2,
    pathSegments: 12,
    roundSegments: 12,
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

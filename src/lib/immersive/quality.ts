/**
 * How much 3D a device gets. Phones get a lighter scene (fewer particles and
 * shards, a lower pixel ratio, fewer small details), not a scaled-down copy of
 * the desktop one. A browser drawing WebGL without a GPU (lib/immersive/webgl.ts)
 * only shows the 3D world if the visitor chose it, and then gets the lightest
 * scene at a pixel ratio of 1. The scene also lowers its pixel ratio at run
 * time if frames take too long (see components/immersive/Stage.tsx).
 */

export type QualityTier = "high" | "medium" | "low";

export interface Quality {
  tier: QualityTier;
  /** Largest device pixel ratio to render at. */
  maxDpr: number;
  antialias: boolean;
  dust: number;
  shards: number;
  /** Small decorative details: keyboard keys, extra floating panels, item satellites. */
  details: boolean;
}

export function detectQuality(software = false): Quality {
  if (software) {
    return { tier: "low", maxDpr: 1, antialias: false, dust: 420, shards: 36, details: false };
  }
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;

  if (coarse || small || memory <= 4) {
    return { tier: "low", maxDpr: 1.5, antialias: false, dust: 420, shards: 36, details: false };
  }
  if (cores < 8 || memory < 8) {
    return { tier: "medium", maxDpr: 1.5, antialias: true, dust: 900, shards: 70, details: true };
  }
  return { tier: "high", maxDpr: 2, antialias: true, dust: 1500, shards: 110, details: true };
}

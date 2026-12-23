import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { live } from "./state";
import { glowTexture } from "./textures";

/**
 * Materials shared across the scene, and a hook that repaints them when the
 * theme changes. Glows are unlit and skip tone mapping, so amber stays amber.
 */

let sharedGlow: THREE.Texture | null = null;
export function sharedGlowTexture(): THREE.Texture {
  sharedGlow ??= glowTexture();
  return sharedGlow;
}

/** Runs `apply` once, then again on every frame in which the theme colours changed. */
export function useThemeEffect(apply: () => void) {
  const seen = useRef(-1);
  useFrame(() => {
    if (seen.current === live.version) return;
    seen.current = live.version;
    apply();
  });
}

/** The solid material for bodies: the logo, desks, pedestals, frames. */
export function useBodyMaterial(kind: "body" | "trim" = "body", flatShading = false) {
  const material = useMemo(() => new THREE.MeshStandardMaterial({ flatShading }), [flatShading]);
  useThemeEffect(() => {
    material.color.copy(live.colors[kind]);
    material.metalness = kind === "body" ? live.numbers.bodyMetalness : 0.2;
    material.roughness = kind === "body" ? live.numbers.bodyRoughness : 0.55;
  });
  return material;
}

/** A self-lit neon material: rings, orbs, beams. */
export function useNeonMaterial(colour: "amber" | "blue" | "amberSoft" = "amber", boost = 1) {
  const material = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  useThemeEffect(() => {
    // By day, a touch darker so the neon still reads against the pale sky.
    material.color.copy(live.colors[colour]).multiplyScalar(boost * (0.85 + live.mix * 0.5));
  });
  return material;
}

/** A soft glow sprite or plane, tinted, that adds light at night and paints by day. */
export function useGlowMaterial(colour: "amber" | "blue" | "amberSoft" = "amber", opacity = 0.6) {
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: sharedGlowTexture(),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    [],
  );
  useThemeEffect(() => {
    material.color.copy(live.colors[colour]);
    material.blending = live.glowBlending;
    material.opacity = opacity * (0.55 + live.mix * 0.45);
  });
  return material;
}

/** Same as useGlowMaterial, for THREE.Sprite. */
export function useGlowSpriteMaterial(
  colour: "amber" | "blue" | "amberSoft" = "amber",
  opacity = 0.6,
) {
  const material = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: sharedGlowTexture(),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  useThemeEffect(() => {
    material.color.copy(live.colors[colour]);
    material.blending = live.glowBlending;
    material.opacity = opacity * (0.55 + live.mix * 0.45);
  });
  return material;
}

/** A screen: shows its texture at full brightness, unaffected by the lights. */
export function screenMaterial(map: THREE.Texture | null) {
  return new THREE.MeshBasicMaterial({ map, toneMapped: false, color: map ? 0xffffff : 0x0a1428 });
}

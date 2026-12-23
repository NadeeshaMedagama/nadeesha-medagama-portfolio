import * as THREE from "three";
import { DAY, NIGHT, type WorldPalette } from "@/lib/immersive/palette";
import type { SceneTarget } from "@/lib/pointer";

/**
 * State shared by everything in the scene, outside React so per-frame reads
 * cost nothing. The camera rig writes the story position first in each frame
 * (useFrame priority -2), the theme blend runs next (-1), and objects read
 * both at the default priority.
 */

type ColorKey = {
  [K in keyof WorldPalette]: WorldPalette[K] extends string ? K : never;
}[keyof WorldPalette];
type NumberKey = {
  [K in keyof WorldPalette]: WorldPalette[K] extends number ? K : never;
}[keyof WorldPalette];

const colorKeys = (Object.keys(DAY) as (keyof WorldPalette)[]).filter(
  (key): key is ColorKey => typeof DAY[key] === "string",
);
const numberKeys = (Object.keys(DAY) as (keyof WorldPalette)[]).filter(
  (key): key is NumberKey => typeof DAY[key] === "number",
);

const dayColors = Object.fromEntries(colorKeys.map((k) => [k, new THREE.Color(DAY[k])])) as Record<
  ColorKey,
  THREE.Color
>;
const nightColors = Object.fromEntries(
  colorKeys.map((k) => [k, new THREE.Color(NIGHT[k])]),
) as Record<ColorKey, THREE.Color>;

/** The palette as it is right now: day, night, or partway through a switch. */
export const live = {
  /** 0 is day (light theme), 1 is night (dark theme). */
  mix: 0,
  /** Bumped whenever the colours change, so objects update materials only then. */
  version: 0,
  colors: Object.fromEntries(colorKeys.map((k) => [k, new THREE.Color()])) as Record<
    ColorKey,
    THREE.Color
  >,
  numbers: {} as Record<NumberKey, number>,
  /** Glows add light at night; by day they are painted normally, or they would vanish into the sky. */
  get glowBlending(): THREE.Blending {
    return this.mix > 0.5 ? THREE.AdditiveBlending : THREE.NormalBlending;
  },
};

export function applyMix(mix: number) {
  live.mix = mix;
  for (const key of colorKeys) live.colors[key].lerpColors(dayColors[key], nightColors[key], mix);
  for (const key of numberKeys) live.numbers[key] = DAY[key] + (NIGHT[key] - DAY[key]) * mix;
  live.version += 1;
}

applyMix(0);

/** Where the story is, as the scene shows it (eased toward the scroll target). */
export const sceneState = {
  story: 0,
  /** Beat id to its index in the story. */
  index: new Map<string, number>(),
  /** How far along the light path is lit, 0 to 1. */
  reveal: 0,
  /** Where the warm key light hangs. */
  focus: new THREE.Vector3(),
  /** Pointer position, -1 to 1, eased. */
  pointer: new THREE.Vector2(),
  /** True when the visitor asked for reduced motion: no idle animation. */
  still: false,
};

/**
 * The mouse, as the scene uses it (written by PointerField each frame, before
 * anything reads it). On touch screens it stays centred with presence 0.
 */
export const scenePointer = {
  /** Where the pointer is, -1 to 1 (y up); centred when there is no mouse. */
  target: new THREE.Vector2(),
  /** The same, eased a little, for things that turn or lean towards it. */
  eased: new THREE.Vector2(),
  /** 1 while a mouse is over the page, easing to 0 when it leaves. */
  presence: 0,
  /** The ray from the camera through the pointer, in world space. */
  ray: new THREE.Ray(),
};

/**
 * Objects the pointer can hover. PointerField casts a ray at them a few times
 * a second and tells the page what is under the pointer (lib/pointer.ts).
 */
export interface Hoverable {
  /** What hovering this object means; instanced meshes pass the instance. */
  target: (instanceId?: number) => SceneTarget;
  /** Whether it can be hovered now, e.g. only while its chapter is on screen. */
  enabled: () => boolean;
}

export const hoverables = new Map<THREE.Object3D, Hoverable>();

/** 1 when the story is at the given beat, falling smoothly to 0 one beat away. */
export function focusOf(id: string, reach = 0.9): number {
  const index = sceneState.index.get(id);
  if (index === undefined) return 0;
  const distance = Math.abs(sceneState.story - index) / reach;
  if (distance >= 1) return 0;
  const t = 1 - distance;
  return t * t * (3 - 2 * t);
}

/** Linear fog factor matching FogExp2, for custom shaders. */
export const FOG_CHUNK = /* glsl */ `
  float fogFactor(float depth, float density) {
    float f = density * depth;
    return clamp(exp(-f * f), 0.0, 1.0);
  }
`;

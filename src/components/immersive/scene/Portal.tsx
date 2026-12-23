"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { BEAT, type WorldLayout } from "@/lib/immersive/layout";
import { focusOf, live, sceneState } from "./state";
import { useBodyMaterial, useGlowMaterial, useNeonMaterial, useThemeEffect } from "./materials";

/**
 * The Contact scene: a large lit ring at the end of the path, where every
 * light path converges. It brightens as the visitor arrives, behind the final
 * invitation to get in touch.
 */
export function Portal({ layout }: { layout: WorldLayout }) {
  const body = useBodyMaterial("body");
  const neon = useNeonMaterial("amber", 1.3);
  const blue = useNeonMaterial("blue", 1);
  const halo = useGlowMaterial("amberSoft", 0.45);
  // A calm middle behind the invitation: the sky's own colour, half covering what is behind.
  const calm = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  const light = useRef<THREE.PointLight>(null);
  const rings = useRef<THREE.Group>(null);
  const R = layout.portalRadius;

  const disc = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uInner: { value: new THREE.Color() },
          uOuter: { value: new THREE.Color() },
          uStrength: { value: 0.5 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uInner;
          uniform vec3 uOuter;
          uniform float uStrength;
          varying vec2 vUv;
          void main() {
            vec2 p = vUv - 0.5;
            float r = length(p) * 2.0;
            float angle = atan(p.y, p.x);
            // Light gathers at the rim; the middle, where the invitation is
            // read, stays calm and dim. Slow spiral arms drift inward.
            float arms = 0.5 + 0.5 * sin(angle * 3.0 + r * 9.0 - uTime * 0.6);
            float waves = 0.5 + 0.5 * sin(r * 26.0 + uTime * 1.4);
            float rim = exp(-pow((r - 0.88) * 10.0, 2.0));
            vec3 colour = mix(uOuter, uInner, rim + arms * 0.15);
            float alpha = (rim * 0.55 + (arms * 0.08 + waves * 0.03) * r * r)
              * (1.0 - smoothstep(0.94, 1.0, r));
            gl_FragColor = vec4(colour, alpha * uStrength);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );

  useThemeEffect(() => {
    calm.color.copy(live.colors.skyBottom);
    disc.uniforms.uInner!.value.copy(live.colors.amber);
    disc.uniforms.uOuter!.value.copy(live.colors.blue);
    disc.blending = live.glowBlending;
    if (light.current) light.current.color.copy(live.colors.amberSoft);
  });

  useFrame((state) => {
    const time = sceneState.still ? 0 : state.clock.elapsedTime;
    const arrive = Math.max(focusOf(BEAT.contact, 1.6), focusOf(BEAT.writing, 1.2) * 0.4);
    disc.uniforms.uTime!.value = time;
    disc.uniforms.uStrength!.value = (0.35 + arrive * 0.65) * (0.7 + live.mix * 0.3);
    if (light.current) light.current.intensity = (30 + arrive * 110) * (0.5 + live.mix * 0.8);
    if (rings.current) {
      rings.current.children.forEach((ring, i) => {
        ring.rotation.z = time * (i % 2 === 0 ? 0.05 : -0.07);
      });
    }
  });

  return (
    <group position={layout.portal}>
      <group ref={rings}>
        <mesh material={body}>
          <torusGeometry args={[R, 0.24, 20, 160]} />
        </mesh>
        <mesh material={neon} position={[0, 0, 0.2]}>
          <torusGeometry args={[R - 0.28, 0.05, 10, 200]} />
        </mesh>
        <mesh material={blue} position={[0, 0, -0.15]}>
          <torusGeometry args={[R + 0.45, 0.02, 8, 200]} />
        </mesh>
      </group>
      <mesh material={calm} position={[0, 0, -0.1]} renderOrder={1}>
        <circleGeometry args={[R - 0.2, 96]} />
      </mesh>
      <mesh material={disc} renderOrder={2}>
        <circleGeometry args={[R - 0.2, 96]} />
      </mesh>
      <mesh material={halo} position={[0, 0, -0.4]}>
        <planeGeometry args={[R * 3.6, R * 3.6]} />
      </mesh>
      <pointLight ref={light} position={[0, 0, 4]} distance={40} decay={1.4} />
    </group>
  );
}

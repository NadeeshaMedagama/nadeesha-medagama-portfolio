"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { BEAT, FLOOR_Y, type WorldLayout } from "@/lib/immersive/layout";
import { focusOf, sceneState } from "./state";
import { useBodyMaterial, useGlowMaterial, useNeonMaterial } from "./materials";
import { interfaceTexture } from "./textures";

/**
 * The Research scene: an illustration of an interface that adapts. Four layout
 * panels shuffle between arrangements, the highlighted element (a hint) moves
 * to where it is needed, and a ring of small nodes stands for the context the
 * system reads. Purely illustrative: no data, results or study material.
 */

const ARRANGEMENTS: [number, number, number, number][][] = [
  // x, y, z, rotation Y for each panel: a fan, then a stack, then a spread.
  [
    [-2.4, 0.6, 0.2, 0.5],
    [-0.8, 1.2, -0.4, 0.18],
    [0.8, 1.2, -0.4, -0.18],
    [2.4, 0.6, 0.2, -0.5],
  ],
  [
    [0, 0.1, 0.9, 0],
    [0, 0.8, 0.3, 0],
    [0, 1.5, -0.3, 0],
    [0, 2.2, -0.9, 0],
  ],
  [
    [-1.7, 2.0, 0, 0.25],
    [1.7, 2.0, 0, -0.25],
    [-1.7, -0.2, 0.4, 0.25],
    [1.7, -0.2, 0.4, -0.25],
  ],
];

export function ResearchLab({ layout }: { layout: WorldLayout }) {
  const trim = useBodyMaterial("trim");
  const neon = useNeonMaterial("amber", 1.2);
  const blue = useNeonMaterial("blue", 1.1);
  const floor = useGlowMaterial("blue", 0.5);
  const panelsRef = useRef<THREE.Group>(null);
  const signals = useRef<THREE.Group>(null);

  const textures = useMemo(() => [0, 1, 2, 3].map((i) => interfaceTexture(i)), []);
  useEffect(() => () => textures.forEach((texture) => texture.dispose()), [textures]);
  const materials = useMemo(
    () =>
      textures.map(
        (map) =>
          new THREE.MeshBasicMaterial({
            map,
            transparent: true,
            toneMapped: false,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
      ),
    [textures],
  );

  const current = useMemo(() => ARRANGEMENTS[0]!.map((p) => [...p]), []);

  useFrame((state, delta) => {
    const time = sceneState.still ? 0 : state.clock.elapsedTime;
    const presence = focusOf(BEAT.research, 1.3);
    // A new arrangement every five seconds, eased into place.
    const target = ARRANGEMENTS[Math.floor(time / 5) % ARRANGEMENTS.length]!;
    const ease = 1 - Math.exp(-2.2 * delta);
    panelsRef.current?.children.forEach((panel, i) => {
      const now = current[i]!;
      const goal = target[i]!;
      for (let k = 0; k < 4; k++) now[k] = now[k]! + (goal[k]! - now[k]!) * ease;
      panel.position.set(now[0]!, now[1]! + 1.4 + Math.sin(time * 0.8 + i) * 0.05, now[2]!);
      panel.rotation.y = now[3]!;
      materials[i]!.opacity = 0.35 + presence * 0.65;
    });
    if (signals.current) signals.current.rotation.y = time * 0.18;
  });

  const ringNodes = 14;
  return (
    <group position={layout.lab}>
      <group position={[0, FLOOR_Y - layout.lab[1], 0]}>
        <mesh material={trim} position={[0, 0.15, 0]}>
          <cylinderGeometry args={[4.4, 4.6, 0.3, 48]} />
        </mesh>
        <mesh material={blue} position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.25, 4.31, 64]} />
        </mesh>
        <mesh material={floor} position={[0, 0.33, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8, 8]} />
        </mesh>
      </group>

      <group ref={panelsRef}>
        {materials.map((material, i) => (
          <mesh key={i} material={material}>
            <planeGeometry args={[2.6, 1.7]} />
          </mesh>
        ))}
      </group>

      {/* Context signals: a slow ring of nodes around the panels. */}
      <group ref={signals} position={[0, 1.4, 0]}>
        {Array.from({ length: ringNodes }, (_, i) => {
          const angle = (i / ringNodes) * Math.PI * 2;
          return (
            <mesh
              key={i}
              material={i % 4 === 0 ? neon : blue}
              position={[Math.cos(angle) * 3.9, Math.sin(angle * 2) * 0.5, Math.sin(angle) * 3.9]}
            >
              <octahedronGeometry args={[i % 4 === 0 ? 0.12 : 0.08, 0]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

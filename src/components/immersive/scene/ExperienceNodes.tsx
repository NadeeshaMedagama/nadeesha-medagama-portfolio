"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { experience } from "@/content/experience";
import { BEAT, type WorldLayout } from "@/lib/immersive/layout";
import { focusOf, sceneState } from "./state";
import {
  useBodyMaterial,
  useGlowMaterial,
  useGlowSpriteMaterial,
  useNeonMaterial,
} from "./materials";
import { labelTexture } from "./textures";

/**
 * The Experience scene: one lit node on the path for each role. As the page
 * reaches a role, its node brightens, its beam rises and its ring speeds up.
 * The label carries the organisation and dates from src/content/experience.ts.
 */
function Node({ position, index }: { position: [number, number, number]; index: number }) {
  const entry = experience[index]!;
  const trim = useBodyMaterial("trim");
  const body = useBodyMaterial("body");
  const neon = useNeonMaterial("amber", 1.3);
  const blue = useNeonMaterial("blue", 1);
  const halo = useGlowSpriteMaterial("amber", 0.85);
  const floor = useGlowMaterial("amber", 0.55);
  const orb = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const beam = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.Sprite>(null);

  const label = useMemo(() => labelTexture(entry.organisation, entry.period), [entry]);
  const labelMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: label.texture,
        transparent: true,
        toneMapped: false,
        depthWrite: false,
      }),
    [label],
  );
  useEffect(() => () => label.texture.dispose(), [label]);
  // The beam grows up from the pedestal, so its geometry starts at y = 0.
  const beamGeometry = useMemo(
    () => new THREE.CylinderGeometry(0.03, 0.03, 4.4, 8, 1, true).translate(0, 2.2, 0),
    [],
  );

  useFrame((state, delta) => {
    const time = sceneState.still ? 0 : state.clock.elapsedTime;
    const active = focusOf(BEAT.experience(index), 1);
    const scale = 1 + active * 0.35;
    orb.current?.scale.setScalar(scale);
    if (ring.current) {
      ring.current.rotation.z += delta * (0.3 + active * 1.4);
      ring.current.rotation.x = 1.2 + Math.sin(time * 0.5 + index) * 0.15;
    }
    if (beam.current) beam.current.scale.y = 0.35 + active * 0.65;
    glow.current?.scale.setScalar(1.8 + active * 2.4);
    labelMaterial.opacity = 0.35 + active * 0.65;
  });

  const labelHeight = 0.62;
  return (
    <group position={position}>
      <mesh material={trim} position={[0, 0.22, 0]}>
        <cylinderGeometry args={[1.05, 1.25, 0.44, 32]} />
      </mesh>
      <mesh material={neon} position={[0, 0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.98, 1.04, 48]} />
      </mesh>
      <mesh material={floor} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5, 5]} />
      </mesh>
      <mesh ref={beam} geometry={beamGeometry} material={blue} position={[0, 0.45, 0]} />
      <group position={[0, 2.75, 0]}>
        <mesh ref={orb} material={neon}>
          <icosahedronGeometry args={[0.42, 2]} />
        </mesh>
        <mesh ref={ring} material={body}>
          <torusGeometry args={[0.85, 0.05, 10, 64]} />
        </mesh>
        <sprite ref={glow} material={halo} />
      </group>
      <mesh
        material={labelMaterial}
        position={[0, 4.2, 0]}
        rotation={[0, position[0] > 0 ? -0.35 : 0.35, 0]}
      >
        <planeGeometry args={[labelHeight * label.aspect, labelHeight]} />
      </mesh>
    </group>
  );
}

export function ExperienceNodes({ layout }: { layout: WorldLayout }) {
  return (
    <>
      {layout.experience.map((position, index) =>
        experience[index] ? <Node key={index} position={position} index={index} /> : null,
      )}
    </>
  );
}

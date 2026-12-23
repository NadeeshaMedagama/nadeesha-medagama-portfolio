"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { FLOOR_Y, type WorldLayout } from "@/lib/immersive/layout";
import { scenePointer, sceneState } from "./state";
import { useBodyMaterial, useNeonMaterial } from "./materials";

/**
 * Low-poly shards floating along the whole journey, for depth. Most are the
 * body colour; a few small ones glow amber. Kept clear of the corridor the
 * camera flies down. One instanced draw call each.
 *
 * Shards close to the mouse's line of sight drift aside and spin a little
 * faster, then settle back; the rest carry on undisturbed. The push is a
 * smooth field round that line, nothing on it and strongest a little way out,
 * so as the camera flies on and the line sweeps through the field, a shard
 * slides aside and back instead of flipping from one side to the other.
 */

interface Shard {
  position: THREE.Vector3;
  axis: THREE.Vector3;
  speed: number;
  scale: number;
  phase: number;
}

function scatter(count: number, layout: WorldLayout, seedStart: number, small: boolean): Shard[] {
  let seed = seedStart;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const start = 16;
  const end = layout.portal[2] - 10;
  return Array.from({ length: count }, () => {
    const side = random() < 0.5 ? -1 : 1;
    // Near the logo they gather round it; further on they keep to the sides.
    const z = start + (end - start) * Math.pow(random(), 0.9);
    const nearLogo = z > -10;
    const x = nearLogo ? (random() - 0.5) * 22 : side * (9 + random() * 18);
    const y = nearLogo ? -3 + random() * 9 : FLOOR_Y + 1.5 + random() * 12;
    return {
      position: new THREE.Vector3(x, y, z),
      axis: new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
      speed: 0.1 + random() * 0.35,
      scale: small ? 0.07 + random() * 0.12 : 0.18 + Math.pow(random(), 2) * 0.75,
      phase: random() * Math.PI * 2,
    };
  });
}

function ShardField({
  shards,
  material,
  geometry,
}: {
  shards: Shard[];
  material: THREE.Material;
  geometry: THREE.BufferGeometry;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const near = useMemo(
    () => ({
      // Each shard's current push (x, y, z), easing toward where the field puts it.
      offset: new Float32Array(shards.length * 3),
      spin: new Float32Array(shards.length),
      closest: new THREE.Vector3(),
      away: new THREE.Vector3(),
    }),
    [shards],
  );

  useFrame((state, delta) => {
    const instanced = mesh.current;
    if (!instanced) return;
    const dt = Math.min(delta, 0.1);
    const time = sceneState.still ? 0 : state.clock.elapsedTime;
    const presence = sceneState.still ? 0 : scenePointer.presence;
    const ray = scenePointer.ray;
    const { offset, spin, closest, away } = near;
    const ease = 1 - Math.exp(-5 * dt);
    shards.forEach((shard, i) => {
      dummy.position.copy(shard.position);
      dummy.position.y += Math.sin(time * shard.speed + shard.phase) * 0.35;

      const o = i * 3;
      const pushed = offset[o]! !== 0 || offset[o + 1]! !== 0 || offset[o + 2]! !== 0;
      if (presence > 0.01 || pushed) {
        away.set(0, 0, 0);
        if (presence > 0.01) {
          ray.closestPointToPoint(dummy.position, closest);
          const along = closest.distanceTo(ray.origin);
          if (along < 28) {
            // The reach widens with distance, so it feels the same size on screen.
            const reach = 0.9 + along * 0.075;
            away.subVectors(dummy.position, closest);
            const x2 = away.lengthSq() / (reach * reach);
            // At most 0.85 units, half a reach from the line (x e^-x² peaks at 0.43).
            away.multiplyScalar(x2 < 9 ? (0.85 / 0.4289 / reach) * Math.exp(-x2) * presence : 0);
          }
        }
        let size = 0;
        for (let k = 0; k < 3; k++) {
          const value = offset[o + k]! + (away.getComponent(k) - offset[o + k]!) * ease;
          offset[o + k] = Math.abs(value) < 1e-4 && away.getComponent(k) === 0 ? 0 : value;
          size += value * value;
        }
        dummy.position.x += offset[o]!;
        dummy.position.y += offset[o + 1]!;
        dummy.position.z += offset[o + 2]!;
        spin[i]! += (Math.sqrt(size) / 0.85) * dt * 2.4;
      }

      dummy.quaternion.setFromAxisAngle(shard.axis, time * shard.speed + shard.phase + spin[i]!);
      dummy.scale.setScalar(shard.scale);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[geometry, material, shards.length]} frustumCulled={false} />
  );
}

export function Shards({ layout, count }: { layout: WorldLayout; count: number }) {
  const body = useBodyMaterial("trim", true);
  const neon = useNeonMaterial("amber", 1.1);
  const { large, small, octahedron, tetrahedron } = useMemo(
    () => ({
      large: scatter(Math.round(count * 0.8), layout, 23, false),
      small: scatter(Math.round(count * 0.2), layout, 71, true),
      octahedron: new THREE.OctahedronGeometry(1, 0),
      tetrahedron: new THREE.TetrahedronGeometry(1, 0),
    }),
    [count, layout],
  );

  return (
    <>
      <ShardField shards={large} material={body} geometry={octahedron} />
      <ShardField shards={small} material={neon} geometry={tetrahedron} />
    </>
  );
}

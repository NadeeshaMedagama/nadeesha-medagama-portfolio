"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { skills } from "@/content/skills";
import { BEAT, type WorldLayout } from "@/lib/immersive/layout";
import { sceneSignals } from "@/lib/immersive/story";
import { pointer } from "@/lib/pointer";
import { focusOf, hoverables, live, sceneState } from "./state";
import { useBodyMaterial, useGlowSpriteMaterial, useThemeEffect } from "./materials";
import { labelTexture } from "./textures";

/**
 * The Skills scene: a network with one node per skill group from
 * src/content/skills.ts, a small satellite per tool, links to the core and to
 * neighbouring groups, and pulses travelling along the links. Pointing at a
 * group on the page lights its node and turns the network to face the camera.
 */

const RADIUS = 4.2;

function fibonacciSphere(count: number): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    points.push(
      new THREE.Vector3(Math.cos(theta) * r, y * 0.8, Math.sin(theta) * r).multiplyScalar(RADIUS),
    );
  }
  return points;
}

export function SkillNetwork({ layout, details }: { layout: WorldLayout; details: boolean }) {
  const group = useRef<THREE.Group>(null);
  const nodes = useRef<THREE.InstancedMesh>(null);
  const satellites = useRef<THREE.InstancedMesh>(null);
  const core = useBodyMaterial("trim");
  const coreGlow = useGlowSpriteMaterial("amber", 0.9);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colour = useMemo(() => new THREE.Color(), []);

  const { positions, edges, satelliteData, labels } = useMemo(() => {
    const positions = fibonacciSphere(skills.length);
    // Each group links to the core and to its two nearest neighbours.
    const pairs = new Set<string>();
    positions.forEach((p, i) => {
      positions
        .map((q, j) => ({ j, d: p.distanceTo(q) }))
        .filter(({ j }) => j !== i)
        .sort((a, b) => a.d - b.d)
        .slice(0, 2)
        .forEach(({ j }) => pairs.add([Math.min(i, j), Math.max(i, j)].join("-")));
    });
    const segments: [THREE.Vector3, THREE.Vector3][] = [
      ...positions.map((p) => [new THREE.Vector3(), p] as [THREE.Vector3, THREE.Vector3]),
      ...[...pairs].map((key) => {
        const [a, b] = key.split("-").map(Number) as [number, number];
        return [positions[a]!, positions[b]!] as [THREE.Vector3, THREE.Vector3];
      }),
    ];
    const satelliteData = skills.flatMap((group, i) =>
      group.items.map((item, k) => ({
        group: i,
        angle: (k / group.items.length) * Math.PI * 2,
        tilt: (i * 0.7) % Math.PI,
        handsOn: item.level === "hands-on",
      })),
    );
    const labels = skills.map((group) => labelTexture(group.name));
    return { positions, edges: segments, satelliteData, labels };
  }, []);

  useEffect(() => () => labels.forEach((label) => label.texture.dispose()), [labels]);

  // With a mouse, a node lights up under the pointer (and its card on the page with it).
  useEffect(() => {
    const mesh = nodes.current;
    if (!mesh) return;
    hoverables.set(mesh, {
      target: (instanceId) =>
        instanceId === undefined ? null : { kind: "skill", index: instanceId },
      enabled: () => focusOf(BEAT.skills, 1.3) > 0.5,
    });
    return () => {
      hoverables.delete(mesh);
    };
  }, []);

  const lineMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color() },
          uPulse: { value: new THREE.Color() },
          uOpacity: { value: 0.6 },
        },
        vertexShader: /* glsl */ `
          attribute float aT;
          attribute float aOffset;
          varying float vT;
          varying float vOffset;
          void main() {
            vT = aT;
            vOffset = aOffset;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uColor;
          uniform vec3 uPulse;
          uniform float uOpacity;
          varying float vT;
          varying float vOffset;
          void main() {
            float pulse = pow(fract(vT - uTime * 0.35 + vOffset), 12.0);
            vec3 colour = mix(uColor, uPulse, pulse);
            gl_FragColor = vec4(colour, (0.35 + pulse * 0.65) * uOpacity);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );

  const lineGeometry = useMemo(() => {
    const positionsArray: number[] = [];
    const t: number[] = [];
    const offsets: number[] = [];
    edges.forEach(([a, b], i) => {
      positionsArray.push(a.x, a.y, a.z, b.x, b.y, b.z);
      t.push(0, 1);
      offsets.push((i * 0.37) % 1, (i * 0.37) % 1);
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positionsArray, 3));
    geometry.setAttribute("aT", new THREE.Float32BufferAttribute(t, 1));
    geometry.setAttribute("aOffset", new THREE.Float32BufferAttribute(offsets, 1));
    return geometry;
  }, [edges]);

  const nodeMaterial = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const satelliteMaterial = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const labelMaterials = useMemo(
    () =>
      labels.map(
        (label) =>
          new THREE.SpriteMaterial({
            map: label.texture,
            transparent: true,
            toneMapped: false,
            depthWrite: false,
          }),
      ),
    [labels],
  );

  useThemeEffect(() => {
    lineMaterial.uniforms.uColor!.value.copy(live.colors.blue);
    lineMaterial.uniforms.uPulse!.value.copy(live.colors.amber);
    lineMaterial.uniforms.uOpacity!.value = 0.55 + live.mix * 0.35;
    lineMaterial.blending = live.glowBlending;
    satelliteMaterial.color.copy(live.colors.blue);
  });

  const targetRotation = useRef(0);
  const turn = useRef(0);
  // How lit each node is, 0 to 1: eased, so a node the pointer crosses while
  // the page scrolls brightens and grows smoothly instead of popping.
  const glow = useMemo(() => new Float32Array(skills.length), []);

  useFrame((state, delta) => {
    const time = sceneState.still ? 0 : state.clock.elapsedTime;
    const presence = focusOf(BEAT.skills, 1.3);
    const focus = sceneSignals.skillFocus;
    const pointed = pointer.scene?.kind === "skill" ? pointer.scene.index : null;
    lineMaterial.uniforms.uTime!.value = time;

    // Turn the focused group's node towards the camera; otherwise drift slowly.
    if (focus !== null && positions[focus]) {
      const p = positions[focus];
      targetRotation.current = -Math.atan2(p.x, p.z) - 0.25;
    } else if (pointed === null) {
      // Drifts slowly, but holds still while the mouse is on a node.
      targetRotation.current += delta * 0.06;
    }
    turn.current = THREE.MathUtils.damp(turn.current, targetRotation.current, 2.2, delta);
    if (group.current) {
      group.current.rotation.y = turn.current;
      group.current.scale.setScalar(0.85 + presence * 0.15);
    }

    const instanced = nodes.current;
    if (instanced) {
      const dt = Math.min(delta, 0.1);
      positions.forEach((p, i) => {
        const target = focus === i || pointed === i ? 1 : 0;
        glow[i] = sceneState.still ? target : THREE.MathUtils.damp(glow[i]!, target, 9, dt);
        const active = glow[i]!;
        dummy.position.copy(p);
        dummy.position.y += Math.sin(time * 0.8 + i) * 0.08;
        dummy.scale.setScalar(0.34 + skills[i]!.items.length * 0.018 + active * 0.22);
        dummy.rotation.set(time * 0.3 + i, time * 0.2, 0);
        dummy.updateMatrix();
        instanced.setMatrixAt(i, dummy.matrix);
        colour
          .copy(live.colors.blue)
          .lerp(live.colors.amber, active)
          .multiplyScalar(1 + active * 0.4);
        instanced.setColorAt(i, colour);
      });
      instanced.instanceMatrix.needsUpdate = true;
      if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    }

    const orbit = satellites.current;
    if (orbit) {
      satelliteData.forEach((s, i) => {
        const centre = positions[s.group]!;
        const angle = s.angle + time * 0.5;
        dummy.position.set(
          centre.x + Math.cos(angle) * 0.85,
          centre.y + Math.sin(angle) * Math.cos(s.tilt) * 0.85,
          centre.z + Math.sin(angle) * Math.sin(s.tilt) * 0.85,
        );
        dummy.scale.setScalar(s.handsOn ? 0.07 : 0.045);
        dummy.updateMatrix();
        orbit.setMatrixAt(i, dummy.matrix);
      });
      orbit.instanceMatrix.needsUpdate = true;
    }

    // On narrow screens the labels sit behind text: keep them faint unless lit.
    const narrow = state.size.width / Math.max(1, state.size.height) < 0.9;
    labelMaterials.forEach((material, i) => {
      const lit = focus ?? pointed;
      const idle = narrow ? 0.3 : 0.75;
      material.opacity = (lit === i ? 1 : lit === null ? idle : 0.25) * presence;
    });
  });

  return (
    <group position={layout.network}>
      <group ref={group}>
        <lineSegments geometry={lineGeometry} material={lineMaterial} />
        <instancedMesh
          ref={nodes}
          args={[undefined, nodeMaterial, skills.length]}
          frustumCulled={false}
        >
          <icosahedronGeometry args={[1, 3]} />
        </instancedMesh>
        {details && (
          <instancedMesh
            ref={satellites}
            args={[undefined, satelliteMaterial, satelliteData.length]}
            frustumCulled={false}
          >
            <sphereGeometry args={[1, 8, 8]} />
          </instancedMesh>
        )}
        <mesh material={core}>
          <dodecahedronGeometry args={[0.7, 0]} />
        </mesh>
        <sprite material={coreGlow} scale={3.2} />
        {positions.map((p, i) => (
          <sprite
            key={skills[i]!.name}
            material={labelMaterials[i]}
            position={[p.x, p.y + 0.85, p.z]}
            scale={[0.42 * labels[i]!.aspect, 0.42, 1]}
          />
        ))}
      </group>
    </group>
  );
}

"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { WorldLayout } from "@/lib/immersive/layout";
import { BEAT } from "@/lib/immersive/layout";
import { focusOf, live, sceneState } from "./state";
import {
  screenMaterial,
  useBodyMaterial,
  useGlowMaterial,
  useNeonMaterial,
  useThemeEffect,
} from "./materials";
import { codeStripTexture, panelTexture, terminalTexture } from "./textures";

/**
 * The About scene: an abstract engineering workspace on a hexagonal platform.
 * A desk with a monitor of scrolling code, a laptop running a terminal, a desk
 * lamp, and floating panels showing a pipeline, a chart and a service map.
 * A visual metaphor for the work, not a picture of anyone's actual desk.
 */
export function Workspace({ layout, details }: { layout: WorldLayout; details: boolean }) {
  const body = useBodyMaterial("body");
  const trim = useBodyMaterial("trim");
  const neon = useNeonMaterial("amber", 1.2);
  const lampGlow = useGlowMaterial("amberSoft", 0.8);
  const floorGlow = useGlowMaterial("amber", 0.4);
  const lamp = useRef<THREE.PointLight>(null);
  const panels = useRef<THREE.Group>(null);

  const textures = useMemo(
    () => ({
      code: codeStripTexture(),
      terminal: terminalTexture(),
      pipeline: panelTexture("pipeline"),
      chart: panelTexture("chart"),
      services: panelTexture("services"),
    }),
    [],
  );
  useEffect(
    () => () => Object.values(textures).forEach((texture) => texture.dispose()),
    [textures],
  );

  const geometries = useMemo(
    () => ({
      monitor: new RoundedBoxGeometry(2.7, 1.62, 0.09, 3, 0.05),
      laptopBase: new RoundedBoxGeometry(1.35, 0.05, 0.92, 2, 0.02),
      laptopLid: new RoundedBoxGeometry(1.35, 0.88, 0.03, 2, 0.015),
    }),
    [],
  );

  const materials = useMemo(
    () => ({
      code: screenMaterial(textures.code),
      terminal: screenMaterial(textures.terminal),
      panels: (["pipeline", "chart", "services"] as const).map(
        (key) =>
          new THREE.MeshBasicMaterial({
            map: textures[key],
            transparent: true,
            toneMapped: false,
            side: THREE.DoubleSide,
            depthWrite: false,
          }),
      ),
    }),
    [textures],
  );

  useThemeEffect(() => {
    if (lamp.current) lamp.current.color.copy(live.colors.amberSoft);
  });

  useFrame((state) => {
    const time = sceneState.still ? 0 : state.clock.elapsedTime;
    textures.code.offset.y = (time * 0.03) % 1;
    const presence = focusOf(BEAT.about, 1.4);
    if (lamp.current) lamp.current.intensity = (6 + presence * 22) * (0.6 + live.mix * 0.6);
    panels.current?.children.forEach((panel, i) => {
      panel.position.y = panel.userData.y + Math.sin(time * 0.7 + i * 1.7) * 0.12;
      panel.rotation.y = panel.userData.ry + Math.sin(time * 0.35 + i) * 0.05;
      const material = (panel as THREE.Mesh).material as THREE.MeshBasicMaterial;
      material.opacity = 0.25 + presence * 0.75;
    });
  });

  // The desk faces the camera's station for this beat.
  const pose = layout.poses[BEAT.about]!;
  const facing =
    Math.atan2(pose.cam[0] - layout.workspace[0], pose.cam[2] - layout.workspace[2]) * 0.7;
  const deskTop = 1.55;

  return (
    <group position={layout.workspace} rotation={[0, facing, 0]}>
      {/* Platform with an amber rim. */}
      <mesh material={trim} position={[0, 0.12, 0]}>
        <cylinderGeometry args={[5.4, 5.7, 0.24, 6]} />
      </mesh>
      <mesh material={neon} position={[0, 0.25, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 6]}>
        <ringGeometry args={[5.25, 5.33, 6]} />
      </mesh>
      <mesh material={floorGlow} position={[0, 0.27, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 9]} />
      </mesh>

      {/* Desk. */}
      <group position={[0, 0.24, 0]}>
        <mesh material={body} position={[0, deskTop, 0]}>
          <boxGeometry args={[4.4, 0.1, 1.9]} />
        </mesh>
        {[-1.95, 1.95].map((x) => (
          <mesh key={x} material={body} position={[x, deskTop / 2, 0]}>
            <boxGeometry args={[0.1, deskTop, 1.7]} />
          </mesh>
        ))}

        {/* Monitor on its stand. */}
        <group position={[-0.35, deskTop + 1.22, -0.45]} rotation={[-0.04, 0.12, 0]}>
          <mesh geometry={geometries.monitor} material={body} />
          <mesh material={materials.code} position={[0, 0, 0.05]}>
            <planeGeometry args={[2.56, 1.48]} />
          </mesh>
          <mesh material={trim} position={[0, -1.0, -0.06]}>
            <boxGeometry args={[0.12, 0.6, 0.06]} />
          </mesh>
          <mesh material={trim} position={[0, -1.28, 0.05]}>
            <boxGeometry args={[0.7, 0.04, 0.42]} />
          </mesh>
        </group>

        {/* Laptop, lid open. */}
        <group position={[1.25, deskTop + 0.08, 0.25]} rotation={[0, -0.45, 0]}>
          <mesh geometry={geometries.laptopBase} material={body} />
          <group position={[0, 0.02, -0.45]} rotation={[-0.32, 0, 0]}>
            <mesh geometry={geometries.laptopLid} material={body} position={[0, 0.44, 0]} />
            <mesh material={materials.terminal} position={[0, 0.44, 0.018]}>
              <planeGeometry args={[1.25, 0.8]} />
            </mesh>
          </group>
        </group>

        {details && (
          // Keyboard and mouse.
          <group position={[-0.35, deskTop + 0.07, 0.35]}>
            <mesh material={trim}>
              <boxGeometry args={[1.3, 0.04, 0.42]} />
            </mesh>
            <mesh material={trim} position={[0.95, 0, 0.05]}>
              <boxGeometry args={[0.16, 0.04, 0.26]} />
            </mesh>
          </group>
        )}

        {/* Desk lamp with a warm bulb. */}
        <group position={[-1.75, deskTop + 0.05, -0.3]}>
          <mesh material={trim}>
            <cylinderGeometry args={[0.22, 0.26, 0.06, 20]} />
          </mesh>
          <mesh material={trim} position={[0.1, 0.55, 0]} rotation={[0, 0, -0.2]}>
            <cylinderGeometry args={[0.025, 0.025, 1.1, 8]} />
          </mesh>
          <group position={[0.3, 1.08, 0]} rotation={[0, 0, -1.0]}>
            <mesh material={trim} position={[0.25, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, 0.55, 8]} />
            </mesh>
            <mesh material={body} position={[0.55, -0.05, 0]} rotation={[0, 0, 0.6]}>
              <coneGeometry args={[0.22, 0.32, 20, 1, true]} />
            </mesh>
            <mesh material={neon} position={[0.52, -0.14, 0]}>
              <sphereGeometry args={[0.07, 12, 12]} />
            </mesh>
          </group>
          <pointLight ref={lamp} position={[0.75, 0.75, 0.1]} distance={9} decay={1.7} />
          <mesh material={lampGlow} position={[0.6, 0.8, 0.12]}>
            <planeGeometry args={[1.6, 1.6]} />
          </mesh>
        </group>
      </group>

      {/* Floating panels. */}
      <group ref={panels}>
        {[
          { position: [-3.2, 4.4, 0.6], ry: 0.45, size: [2.1, 1.31] },
          { position: [2.9, 4.9, -0.4], ry: -0.4, size: [2.0, 1.25] },
          { position: [0.9, 6.0, -1.6], ry: -0.1, size: [1.8, 1.12] },
        ]
          .slice(0, details ? 3 : 2)
          .map(({ position, ry, size }, i) => (
            <mesh
              key={i}
              material={materials.panels[i]}
              position={position as [number, number, number]}
              rotation={[0, ry, 0]}
              userData={{ y: position[1], ry }}
            >
              <planeGeometry args={size as [number, number]} />
            </mesh>
          ))}
      </group>
    </group>
  );
}

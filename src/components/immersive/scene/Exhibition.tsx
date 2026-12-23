"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { projects } from "@/content/projects";
import { BEAT, FLOOR_Y, type WorldLayout } from "@/lib/immersive/layout";
import type { Project } from "@/types/content";
import { pointer } from "@/lib/pointer";
import { focusOf, hoverables, scenePointer, sceneState } from "./state";
import { screenMaterial, useBodyMaterial, useGlowMaterial, useNeonMaterial } from "./materials";
import { labelTexture, loadCanvasFonts, projectTexture } from "./textures";

/**
 * The Projects scene: an exhibition. Each featured project stands on its own
 * plinth as a large display showing its real screenshot, or its architecture
 * or code drawn from the project data. The camera visits them one by one.
 * Behind them, a gallery wall holds smaller displays for the other projects.
 *
 * Textures are created when the visitor gets near, not at start-up.
 *
 * With a mouse, a display that has a case study lights up and turns slightly
 * towards the pointer when hovered (where no text covers it), and a click
 * opens the case study (see components/pointer/PointerCursor.tsx).
 */

export const featuredProjects = projects.filter((project) => project.featured);
const wallProjects = projects
  .filter((project) => !project.featured && project.category !== "Research" && project.visual)
  .slice(0, 6);

/** True once the story is within reach of the projects, so their textures can load. */
function useNear(beat: string, reach: number): boolean {
  const [near, setNear] = useState(false);
  useFrame(() => {
    if (near) return;
    const index = sceneState.index.get(beat);
    if (index !== undefined && sceneState.story > index - reach) setNear(true);
  });
  return near;
}

function useProjectTexture(project: Project, active: boolean, small: boolean) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!active) return;
    let disposed = false;
    let created: THREE.Texture | null = null;
    loadCanvasFonts().then(() => {
      if (disposed) return;
      created = projectTexture(project.visual, project.title, small);
      setTexture(created);
    });
    return () => {
      disposed = true;
      created?.dispose();
    };
  }, [project, active, small]);
  return texture;
}

function Display({
  project,
  index,
  position,
  rotationY,
  near,
}: {
  project: Project;
  index: number;
  position: [number, number, number];
  rotationY: number;
  near: boolean;
}) {
  const body = useBodyMaterial("body");
  const trim = useBodyMaterial("trim");
  const neon = useNeonMaterial("amber", 1.2);
  const halo = useGlowMaterial("amberSoft", 0.5);
  const floor = useGlowMaterial("amber", 0.45);
  const texture = useProjectTexture(project, near, false);
  const screen = useMemo(() => screenMaterial(texture), [texture]);
  const frame = useMemo(() => new RoundedBoxGeometry(6.5, 4.12, 0.2, 4, 0.09), []);
  const group = useRef<THREE.Group>(null);
  const haloMesh = useRef<THREE.Mesh>(null);
  const screenMesh = useRef<THREE.Mesh>(null);
  const frameMesh = useRef<THREE.Mesh>(null);
  const hover = useRef(0);
  const href = project.caseStudy ? `/projects/${project.slug}/` : null;

  useEffect(() => {
    if (!href) return;
    const meshes = [screenMesh.current, frameMesh.current].filter(
      (mesh): mesh is THREE.Mesh => mesh !== null,
    );
    const hoverable = {
      target: () => ({ kind: "project" as const, href, title: project.title }),
      enabled: () => focusOf(BEAT.project(index), 1) > 0.35,
    };
    for (const mesh of meshes) hoverables.set(mesh, hoverable);
    return () => {
      for (const mesh of meshes) hoverables.delete(mesh);
    };
  }, [href, index, project.title]);

  const label = useMemo(
    () => (near ? labelTexture(project.title, `${project.category} · ${project.period}`) : null),
    [project, near],
  );
  const labelMaterial = useMemo(
    () =>
      label
        ? new THREE.MeshBasicMaterial({ map: label.texture, transparent: true, toneMapped: false })
        : null,
    [label],
  );
  useEffect(() => () => label?.texture.dispose(), [label]);

  useFrame((state, delta) => {
    const time = sceneState.still ? 0 : state.clock.elapsedTime;
    const active = focusOf(BEAT.project(index), 1);
    const hovered =
      href !== null && pointer.scene?.kind === "project" && pointer.scene.href === href;
    hover.current = THREE.MathUtils.damp(hover.current, hovered ? 1 : 0, 7, Math.min(delta, 0.1));
    const h = hover.current;
    const lean = sceneState.still ? 0 : h;
    if (group.current) {
      group.current.position.y = position[1] + Math.sin(time * 0.6 + index) * 0.08;
      group.current.rotation.y =
        rotationY +
        Math.sin(time * 0.25 + index) * 0.03 -
        active * 0.04 +
        scenePointer.eased.x * 0.07 * lean;
      group.current.rotation.x = -scenePointer.eased.y * 0.04 * lean;
      group.current.scale.setScalar(0.94 + active * 0.06 + h * 0.025);
    }
    haloMesh.current?.scale.setScalar(0.8 + active * 0.45 + h * 0.3);
    screen.color.setScalar(Math.min(1, 0.62 + active * 0.38 + h * 0.2));
  });

  const plinthY = FLOOR_Y - position[1];
  return (
    <group position={[position[0], 0, position[2]]}>
      <group ref={group} rotation={[0, rotationY, 0]}>
        <mesh ref={haloMesh} material={halo} position={[0, 0, -0.5]}>
          <planeGeometry args={[11, 8]} />
        </mesh>
        <mesh ref={frameMesh} geometry={frame} material={body} />
        <mesh ref={screenMesh} material={screen} position={[0, 0, 0.105]}>
          <planeGeometry args={[6.24, 3.86]} />
        </mesh>
        <mesh material={trim} position={[0, -2.6, -0.05]}>
          <cylinderGeometry args={[0.06, 0.06, 1.2, 10]} />
        </mesh>
        {label && labelMaterial && (
          <mesh material={labelMaterial} position={[-3.25 + (0.5 * label.aspect) / 2, 2.55, 0.12]}>
            <planeGeometry args={[0.5 * label.aspect, 0.5]} />
          </mesh>
        )}
      </group>
      {/* Plinth. */}
      <group position={[0, plinthY + position[1], 0]}>
        <mesh material={trim} position={[0, 0.2, 0]}>
          <cylinderGeometry args={[2.1, 2.35, 0.4, 6]} />
        </mesh>
        <mesh material={neon} position={[0, 0.41, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 6]}>
          <ringGeometry args={[1.98, 2.05, 6]} />
        </mesh>
        <mesh material={floor} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8, 8]} />
        </mesh>
      </group>
    </group>
  );
}

function WallTile({
  project,
  position,
  near,
}: {
  project: Project;
  position: [number, number, number];
  near: boolean;
}) {
  const body = useBodyMaterial("body");
  const texture = useProjectTexture(project, near, true);
  const screen = useMemo(() => screenMaterial(texture), [texture]);
  const frame = useMemo(() => new RoundedBoxGeometry(3.3, 2.12, 0.12, 3, 0.05), []);
  return (
    <group position={position}>
      <mesh geometry={frame} material={body} />
      <mesh material={screen} position={[0, 0, 0.065]}>
        <planeGeometry args={[3.14, 1.96]} />
      </mesh>
    </group>
  );
}

export function Exhibition({ layout }: { layout: WorldLayout }) {
  const near = useNear(BEAT.project(0), 2.6);
  const wallNear = useNear(BEAT.projectsMore, 2.2);
  const neon = useNeonMaterial("amber", 1);
  const columns = 3;

  return (
    <>
      {layout.exhibits.map(({ position, rotationY }, index) =>
        featuredProjects[index] ? (
          <Display
            key={featuredProjects[index].slug}
            project={featuredProjects[index]}
            index={index}
            position={position}
            rotationY={rotationY}
            near={near}
          />
        ) : null,
      )}

      <group position={layout.wall}>
        {wallProjects.map((project, i) => {
          const column = i % columns;
          const row = Math.floor(i / columns);
          return (
            <WallTile
              key={project.slug}
              project={project}
              near={wallNear}
              position={[(column - (columns - 1) / 2) * 3.7, 1.25 - row * 2.5, 0]}
            />
          );
        })}
        <mesh material={neon} position={[0, -2.55, 0]}>
          <boxGeometry args={[11.4, 0.03, 0.03]} />
        </mesh>
      </group>
    </>
  );
}

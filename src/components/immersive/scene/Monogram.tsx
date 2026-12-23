"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { N_OUTLINE } from "@/lib/brand";
import type { WorldLayout } from "@/lib/immersive/layout";
import { focusOf, scenePointer, sceneState } from "./state";
import {
  useBodyMaterial,
  useGlowMaterial,
  useGlowSpriteMaterial,
  useNeonMaterial,
} from "./materials";

/**
 * Nadeesha's own logo, built in 3D: the serif N extruded from the same outline
 * as the site's icon (src/lib/brand.ts), with its neon outline on the face,
 * inside the logo's double ring. An orbit with a travelling light circles it.
 */

/** Logo units (a 1024 square) to world units. */
const SCALE = 0.0094;

type Command = { op: string; args: number[] };

function parse(path: string): Command[] {
  const commands: Command[] = [];
  for (const [, op, rest] of path.matchAll(/([MHLVQZ])([^MHLVQZ]*)/g)) {
    commands.push({ op: op!, args: (rest!.match(/-?\d*\.?\d+/g) ?? []).map(Number) });
  }
  return commands;
}

const tx = (x: number) => (x - 512) * SCALE;
const ty = (y: number) => -(y - 512) * SCALE;

/** The N as a filled shape. */
function letterShape(): THREE.Shape {
  const shape = new THREE.Shape();
  let x = 0;
  let y = 0;
  for (const { op, args } of parse(N_OUTLINE)) {
    if (op === "M") [x, y] = args as [number, number];
    if (op === "H") x = args[0]!;
    if (op === "V") y = args[0]!;
    if (op === "L") [x, y] = args as [number, number];
    if (op === "M") shape.moveTo(tx(x), ty(y));
    else if (op === "Q") {
      const [cx, cy, ex, ey] = args as [number, number, number, number];
      shape.quadraticCurveTo(tx(cx), ty(cy), tx(ex), ty(ey));
      x = ex;
      y = ey;
    } else if (op !== "Z") shape.lineTo(tx(x), ty(y));
  }
  shape.closePath();
  return shape;
}

/** The N's outline as a 3D curve, for the neon line on its face. */
function letterOutline(z: number): THREE.CurvePath<THREE.Vector3> {
  const path = new THREE.CurvePath<THREE.Vector3>();
  let current = new THREE.Vector3();
  let start = new THREE.Vector3();
  const point = (px: number, py: number) => new THREE.Vector3(tx(px), ty(py), z);
  let x = 0;
  let y = 0;
  for (const { op, args } of parse(N_OUTLINE)) {
    if (op === "M") {
      [x, y] = args as [number, number];
      current = start = point(x, y);
      continue;
    }
    if (op === "Q") {
      const [cx, cy, ex, ey] = args as [number, number, number, number];
      const end = point(ex, ey);
      path.add(new THREE.QuadraticBezierCurve3(current, point(cx, cy), end));
      current = end;
      x = ex;
      y = ey;
      continue;
    }
    if (op === "H") x = args[0]!;
    if (op === "V") y = args[0]!;
    if (op === "L") [x, y] = args as [number, number];
    const end = op === "Z" ? start : point(x, y);
    if (!end.equals(current)) path.add(new THREE.LineCurve3(current, end));
    current = end;
  }
  return path;
}

export function Monogram({ layout }: { layout: WorldLayout }) {
  const group = useRef<THREE.Group>(null);
  const rings = useRef<THREE.Group>(null);
  const satellite = useRef<THREE.Mesh>(null);
  const body = useBodyMaterial("body");
  const neon = useNeonMaterial("amber", 1.25);
  const neonBlue = useNeonMaterial("blue", 1);
  const halo = useGlowMaterial("amberSoft", 0.55);
  const satelliteGlow = useGlowSpriteMaterial("amber", 0.9);

  const depth = 0.5;
  const { letter, outline, orbit } = useMemo(() => {
    const geometry = new THREE.ExtrudeGeometry(letterShape(), {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
      curveSegments: 14,
    });
    geometry.translate(0, 0, -depth / 2);
    geometry.computeVertexNormals();
    const outlineGeometry = new THREE.TubeGeometry(
      letterOutline(depth / 2 + 0.075),
      420,
      0.022,
      5,
      true,
    );
    const orbitCurve = new THREE.EllipseCurve(0, 0, 5.6, 4.6, 0, Math.PI * 2);
    const orbitPoints = orbitCurve.getPoints(180).map((p) => new THREE.Vector3(p.x, p.y, 0));
    const orbitGeometry = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(orbitPoints, true),
      240,
      0.014,
      4,
      true,
    );
    return {
      letter: geometry,
      outline: outlineGeometry,
      orbit: { geometry: orbitGeometry, curve: orbitCurve },
    };
  }, []);

  const outer = 338.5 * SCALE;
  const inner = 322.5 * SCALE;
  const tmp = useMemo(() => new THREE.Vector2(), []);

  useFrame((state) => {
    const time = sceneState.still ? 0 : state.clock.elapsedTime;
    const presence = Math.max(focusOf("hero-start", 1.6), 0.15);
    if (group.current) {
      // Turns with the scroll, and floats gently on its own.
      // In the opening it also leans a little towards the mouse.
      const lean = sceneState.still ? 0 : scenePointer.presence * focusOf("hero-start", 1.2);
      group.current.rotation.y =
        Math.sin(time * 0.3) * 0.16 +
        sceneState.story * 0.75 -
        0.18 +
        scenePointer.eased.x * 0.22 * lean;
      group.current.rotation.x = Math.sin(time * 0.23) * 0.04 - scenePointer.eased.y * 0.12 * lean;
      group.current.position.y = layout.logo[1] + Math.sin(time * 0.6) * 0.12;
    }
    if (rings.current) {
      rings.current.rotation.z = time * 0.08;
      rings.current.scale.setScalar(1 + (1 - presence) * 0.04);
    }
    if (satellite.current) {
      orbit.curve.getPoint((time * 0.045) % 1, tmp);
      satellite.current.position.set(tmp.x, tmp.y, 0);
    }
  });

  return (
    <group position={layout.logo}>
      <group ref={group}>
        <mesh geometry={letter} material={body} />
        <mesh geometry={outline} material={neon} />
        <group ref={rings}>
          <mesh material={neon}>
            <torusGeometry args={[outer, 0.04, 8, 160]} />
          </mesh>
          <mesh material={neonBlue}>
            <torusGeometry args={[inner, 0.025, 8, 160]} />
          </mesh>
        </group>
        <mesh material={halo} position={[0, 0, -0.6]}>
          <planeGeometry args={[13, 13]} />
        </mesh>
      </group>

      {/* The orbit, tilted, with its travelling light. */}
      <group rotation={[1.15, 0.35, 0.2]}>
        <mesh geometry={orbit.geometry} material={neonBlue} />
        <mesh ref={satellite} material={neon}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <sprite material={satelliteGlow} scale={1.1} />
        </mesh>
      </group>
    </group>
  );
}

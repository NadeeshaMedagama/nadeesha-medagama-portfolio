"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import type { WorldLayout } from "@/lib/immersive/layout";
import { FOG_CHUNK, live, sceneState } from "./state";
import { useThemeEffect } from "./materials";

/**
 * The glowing path that ties the world together: it runs from the logo past
 * every scene to the portal. It lights up as the visitor travels, with a
 * bright head at the camera's position and pulses flowing forward. Two thinner
 * blue paths come in from the sides and converge on the portal.
 */

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vDepth;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec4 view = viewMatrix * world;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - world.xyz);
    vDepth = -view.z;
    gl_Position = projectionMatrix * view;
  }
`;

function pathMaterial(halo: boolean) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uColor: { value: new THREE.Color() },
      uDim: { value: new THREE.Color() },
      uFogDensity: { value: 0.015 },
      uStrength: { value: 1 },
      uLength: { value: 300 },
    },
    vertexShader,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uReveal;
      uniform vec3 uColor;
      uniform vec3 uDim;
      uniform float uFogDensity;
      uniform float uStrength;
      uniform float uLength;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      varying float vDepth;
      ${FOG_CHUNK}
      void main() {
        float t = vUv.x;
        float metres = t * uLength;
        // Lit behind the reveal front, a faint line ahead of it.
        float lit = 1.0 - smoothstep(uReveal - 0.004, uReveal + 0.012, t);
        float head = exp(-pow((t - uReveal) * uLength * 0.22, 2.0));
        float pulse = pow(fract(metres * 0.11 - uTime * 0.55), 10.0);
        float fog = fogFactor(vDepth, uFogDensity * 0.85);
        ${
          halo
            ? `float facing = pow(abs(dot(normalize(vNormal), normalize(vView))), 2.6);
               float alpha = facing * (lit * 0.55 + head * 1.6 + pulse * lit * 0.5) * uStrength * fog;
               gl_FragColor = vec4(uColor, alpha);`
            : `vec3 colour = mix(uDim, uColor * 1.4, lit) + uColor * (head * 2.5 + pulse * lit * 1.4);
               float alpha = mix(0.35, 1.0, max(lit, head)) * fog;
               gl_FragColor = vec4(colour, alpha);`
        }
        #include <colorspace_fragment>
      }
    `,
  });
}

function sidePathMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color() },
      uFogDensity: { value: 0.015 },
      uOpacity: { value: 0.8 },
      uLength: { value: 300 },
      uOffset: { value: 0 },
    },
    vertexShader,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uFogDensity;
      uniform float uOpacity;
      uniform float uLength;
      uniform float uOffset;
      varying vec2 vUv;
      varying float vDepth;
      ${FOG_CHUNK}
      void main() {
        float metres = vUv.x * uLength;
        float pulse = pow(fract(metres * 0.05 - uTime * 0.4 + uOffset), 6.0);
        // Brighter as it nears the portal.
        float arrive = smoothstep(0.55, 1.0, vUv.x);
        float alpha = (0.28 + pulse * 0.9 + arrive * 0.5) * uOpacity * fogFactor(vDepth, uFogDensity * 0.85);
        gl_FragColor = vec4(uColor * (1.0 + pulse), alpha);
        #include <colorspace_fragment>
      }
    `,
  });
}

export function LightPath({ layout }: { layout: WorldLayout }) {
  const { core, halo, sides, materials } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      layout.path.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      false,
      "centripetal",
    );
    const length = curve.getLength();
    const segments = Math.round(length * 3);
    const coreMaterial = pathMaterial(false);
    const haloMaterial = pathMaterial(true);
    coreMaterial.uniforms.uLength!.value = length;
    haloMaterial.uniforms.uLength!.value = length;

    // Side paths: the main path pushed out to each side, drawn back in at the portal.
    const end = layout.path.at(-1)!;
    const sidePaths = [1, -1].map((side, index) => {
      const points = layout.path.map(([x, y, z], i, all) => {
        const t = i / (all.length - 1);
        const spread = (1 - THREE.MathUtils.smoothstep(t, 0.7, 1)) * (9 + Math.sin(i * 1.3) * 3);
        return new THREE.Vector3(
          THREE.MathUtils.lerp(x + side * spread, end[0], 0),
          y + (1 - t) * (2.5 + index * 1.5) * Math.abs(Math.sin(i * 0.7)),
          z,
        );
      });
      const sideCurve = new THREE.CatmullRomCurve3(points.slice(4), false, "centripetal");
      const material = sidePathMaterial();
      material.uniforms.uLength!.value = sideCurve.getLength();
      material.uniforms.uOffset!.value = index * 0.5;
      return {
        geometry: new THREE.TubeGeometry(sideCurve, Math.round(segments * 0.8), 0.028, 5, false),
        material,
      };
    });

    return {
      core: {
        geometry: new THREE.TubeGeometry(curve, segments, 0.05, 6, false),
        material: coreMaterial,
      },
      halo: {
        geometry: new THREE.TubeGeometry(curve, segments, 0.32, 8, false),
        material: haloMaterial,
      },
      sides: sidePaths,
      materials: { coreMaterial, haloMaterial, side: sidePaths.map((path) => path.material) },
    };
  }, [layout]);

  useThemeEffect(() => {
    materials.coreMaterial.uniforms.uColor!.value.copy(live.colors.amber);
    materials.coreMaterial.uniforms.uDim!.value.copy(live.colors.trim);
    materials.haloMaterial.uniforms.uColor!.value.copy(live.colors.amberSoft);
    materials.haloMaterial.uniforms.uStrength!.value = 0.45 + live.mix * 0.55;
    materials.haloMaterial.blending = live.glowBlending;
    for (const material of [materials.coreMaterial, materials.haloMaterial, ...materials.side]) {
      material.uniforms.uFogDensity!.value = live.numbers.fogDensity;
    }
    for (const material of materials.side) {
      material.uniforms.uColor!.value.copy(live.colors.blue);
      material.uniforms.uOpacity!.value = 0.55 + live.mix * 0.35;
      material.blending = live.glowBlending;
    }
  });

  useFrame((state) => {
    const time = sceneState.still ? 0 : state.clock.elapsedTime;
    for (const material of [materials.coreMaterial, materials.haloMaterial, ...materials.side]) {
      material.uniforms.uTime!.value = time;
    }
    materials.coreMaterial.uniforms.uReveal!.value = sceneState.reveal;
    materials.haloMaterial.uniforms.uReveal!.value = sceneState.reveal;
  });

  return (
    <group>
      <mesh geometry={core.geometry} material={core.material} renderOrder={2} />
      <mesh geometry={halo.geometry} material={halo.material} renderOrder={3} />
      {sides.map((path, i) => (
        <mesh key={i} geometry={path.geometry} material={path.material} renderOrder={2} />
      ))}
    </group>
  );
}

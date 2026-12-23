"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { FLOOR_Y, type WorldLayout } from "@/lib/immersive/layout";
import type { Quality } from "@/lib/immersive/quality";
import { FOG_CHUNK, live, scenePointer, sceneState } from "./state";
import { useThemeEffect } from "./materials";

/** The sky, fog, lights, the engineering grid on the floor, and drifting dust. */
export function Atmosphere({ layout, quality }: { layout: WorldLayout; quality: Quality }) {
  return (
    <>
      <Sky />
      <Lights />
      <GridFloor layout={layout} />
      <Dust layout={layout} count={quality.dust} />
    </>
  );
}

function Sky() {
  const scene = useThree((state) => state.scene);
  const fog = useMemo(() => new THREE.FogExp2(0x000000, 0.015), []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color() },
          uBottom: { value: new THREE.Color() },
          uGlow: { value: new THREE.Color() },
          uGlowStrength: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDirection;
          void main() {
            vDirection = normalize(position);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = p.xyww;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop;
          uniform vec3 uBottom;
          uniform vec3 uGlow;
          uniform float uGlowStrength;
          varying vec3 vDirection;
          void main() {
            float h = clamp(vDirection.y * 1.6 + 0.35, 0.0, 1.0);
            vec3 colour = mix(uBottom, uTop, smoothstep(0.0, 1.0, h));
            // A warm band low on the horizon.
            float band = exp(-pow((vDirection.y + 0.02) * 7.0, 2.0));
            colour += uGlow * band * uGlowStrength;
            gl_FragColor = vec4(colour, 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    scene.fog = fog;
    return () => {
      scene.fog = null;
    };
  }, [scene, fog]);

  const mesh = useRef<THREE.Mesh>(null);
  useThemeEffect(() => {
    material.uniforms.uTop!.value.copy(live.colors.skyTop);
    material.uniforms.uBottom!.value.copy(live.colors.skyBottom);
    material.uniforms.uGlow!.value.copy(live.colors.amberSoft);
    material.uniforms.uGlowStrength!.value = 0.05 + live.mix * 0.12;
    fog.color.copy(live.colors.fog);
    fog.density = live.numbers.fogDensity;
  });

  // The sky moves with the camera, so it is always infinitely far away.
  useFrame(({ camera }) => mesh.current?.position.copy(camera.position));

  return (
    <mesh ref={mesh} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[500, 32, 16]} />
    </mesh>
  );
}

function Lights() {
  const hemi = useRef<THREE.HemisphereLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const focus = useRef<THREE.PointLight>(null);
  const fill = useRef<THREE.PointLight>(null);

  useThemeEffect(() => {
    if (hemi.current) {
      hemi.current.color.copy(live.colors.hemiSky);
      hemi.current.groundColor.copy(live.colors.hemiGround);
      hemi.current.intensity = live.numbers.hemiIntensity;
    }
    if (key.current) key.current.intensity = live.numbers.keyIntensity;
    if (focus.current) focus.current.color.copy(live.colors.amberSoft);
    if (fill.current) fill.current.color.copy(live.colors.blue);
  });

  useFrame(({ camera }) => {
    // The warm key light hangs by the scene in view; a cool fill follows the camera.
    focus.current?.position.copy(sceneState.focus);
    if (focus.current) focus.current.intensity = live.numbers.focusIntensity;
    if (fill.current) {
      fill.current.position.copy(camera.position).add(new THREE.Vector3(-6, 4, 2));
      fill.current.intensity = 18 + live.mix * 40;
    }
    if (key.current) {
      key.current.position.set(camera.position.x + 10, 18, camera.position.z + 12);
      key.current.target.position.set(camera.position.x, FLOOR_Y, camera.position.z - 18);
      key.current.target.updateMatrixWorld();
    }
  });

  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight ref={key} color="#e9efff" />
      <pointLight ref={focus} distance={34} decay={1.6} />
      <pointLight ref={fill} distance={30} decay={1.8} />
    </>
  );
}

function GridFloor({ layout }: { layout: WorldLayout }) {
  const length = Math.abs(layout.portal[2]) + 120;
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uColor: { value: new THREE.Color() },
          uStrength: { value: 0.3 },
          uFogDensity: { value: 0.015 },
          uReveal: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          varying float vDepth;
          void main() {
            vec4 world = modelMatrix * vec4(position, 1.0);
            vWorld = world.xyz;
            vec4 view = viewMatrix * world;
            vDepth = -view.z;
            gl_Position = projectionMatrix * view;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uStrength;
          uniform float uFogDensity;
          varying vec3 vWorld;
          varying float vDepth;
          ${FOG_CHUNK}
          float gridLine(vec2 p, float size, float width) {
            vec2 coord = p / size;
            vec2 g = abs(fract(coord - 0.5) - 0.5) / (fwidth(coord) * width);
            return 1.0 - min(min(g.x, g.y), 1.0);
          }
          void main() {
            float fine = gridLine(vWorld.xz, 2.0, 1.0);
            float major = gridLine(vWorld.xz, 10.0, 1.6);
            // Fade away from the corridor, and with distance.
            float corridor = 1.0 - smoothstep(14.0, 46.0, abs(vWorld.x));
            float alpha = (fine * 0.35 + major * 0.85) * uStrength * corridor;
            alpha *= fogFactor(vDepth, uFogDensity * 1.25);
            if (alpha < 0.004) discard;
            gl_FragColor = vec4(uColor, alpha);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );

  useThemeEffect(() => {
    material.uniforms.uColor!.value.copy(live.colors.grid);
    material.uniforms.uStrength!.value = live.numbers.gridStrength;
    material.uniforms.uFogDensity!.value = live.numbers.fogDensity;
  });

  return (
    <mesh
      material={material}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, FLOOR_Y, layout.portal[2] / 2]}
      renderOrder={-5}
    >
      <planeGeometry args={[220, length]} />
    </mesh>
  );
}

function Dust({ layout, count }: { layout: WorldLayout; count: number }) {
  const gl = useThree((state) => state.gl);
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    let seed = 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const start = 18;
    const end = layout.portal[2] - 20;
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (random() - 0.5) * 60;
      positions[i * 3 + 1] = FLOOR_Y + random() * 18;
      positions[i * 3 + 2] = start + (end - start) * random();
      seeds[i] = random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    return g;
  }, [count, layout]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color() },
          uOpacity: { value: 0.8 },
          uSize: { value: 2.4 },
          uFogDensity: { value: 0.015 },
          uPointer: { value: new THREE.Vector2() },
          uPointerOn: { value: 0 },
          uAspect: { value: 1 },
        },
        vertexShader: /* glsl */ `
          attribute float aSeed;
          uniform float uTime;
          uniform float uSize;
          uniform float uFogDensity;
          uniform vec2 uPointer;
          uniform float uPointerOn;
          uniform float uAspect;
          varying float vAlpha;
          ${FOG_CHUNK}
          void main() {
            vec3 p = position;
            p.y += sin(uTime * 0.25 + aSeed * 6.2831) * 0.5;
            p.x += cos(uTime * 0.18 + aSeed * 12.0) * 0.4;
            vec4 view = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * view;
            // Around the mouse the dust parts a little and catches the light.
            // Like a lens: the push is nothing at the pointer itself, grows
            // smoothly outwards and fades again, so a speck the flight carries
            // under the pointer slides round it instead of jumping across, and
            // no two specks ever cross.
            vec2 screen = gl_Position.xy / gl_Position.w;
            vec2 offset = screen - uPointer;
            offset.x *= uAspect;
            float r2 = dot(offset, offset);
            float near = smoothstep(0.28, 0.0, sqrt(r2)) * uPointerOn;
            vec2 push = offset * exp(-r2 / 0.0256) * 0.85 * uPointerOn;
            push.x /= uAspect;
            gl_Position.xy += push * gl_Position.w;
            gl_PointSize = uSize * (0.5 + aSeed) * (14.0 / max(1.0, -view.z)) * (1.0 + near * 0.8);
            float twinkle = 0.4 + 0.6 * abs(sin(uTime * 0.7 + aSeed * 40.0));
            vAlpha = min(1.0, twinkle + near * 0.6) * fogFactor(-view.z, uFogDensity);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float alpha = smoothstep(0.5, 0.0, d) * vAlpha * uOpacity;
            if (alpha < 0.01) discard;
            gl_FragColor = vec4(uColor, alpha);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );

  useThemeEffect(() => {
    material.uniforms.uColor!.value.copy(live.colors.dust);
    material.uniforms.uOpacity!.value = 0.45 + live.mix * 0.5;
    material.uniforms.uFogDensity!.value = live.numbers.fogDensity;
    material.blending = live.glowBlending;
  });

  useFrame((state) => {
    if (!sceneState.still) material.uniforms.uTime!.value = state.clock.elapsedTime;
    material.uniforms.uSize!.value = 2.4 * gl.getPixelRatio();
    material.uniforms.uPointer!.value.copy(scenePointer.eased);
    material.uniforms.uPointerOn!.value = sceneState.still ? 0 : scenePointer.presence;
    material.uniforms.uAspect!.value = state.size.width / Math.max(1, state.size.height);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

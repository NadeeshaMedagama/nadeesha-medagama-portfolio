"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { gsap } from "gsap";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { experience } from "@/content/experience";
import { createWorldLayout } from "@/lib/immersive/layout";
import { detectQuality } from "@/lib/immersive/quality";
import { story } from "@/lib/immersive/story";
import { pointer, type SceneTarget } from "@/lib/pointer";
import { frameTime } from "@/lib/smoothScroll";
import { featuredProjects } from "./scene/Exhibition";
import { applyMix, live, sceneState } from "./scene/state";
import { loadCanvasFonts } from "./scene/textures";
import { World } from "./scene/World";

/**
 * The WebGL canvas behind the home page. Loaded on demand (see
 * ImmersiveWorld.tsx), so none of Three.js is in the page's first download.
 */

interface StageProps {
  onReady: () => void;
  onError: (error: unknown) => void;
  /** WebGL is drawn without a GPU (lib/immersive/webgl.ts): use the lightest scene. */
  software?: boolean;
}

declare global {
  interface Window {
    /** Read-only hooks for the end-to-end tests and for debugging. */
    __immersive?: {
      story: () => number;
      target: () => number;
      beats: () => string[];
      camera: () => [number, number, number];
      theme: () => number;
      dpr: () => number;
      pointed: () => SceneTarget;
    };
  }
}

/** Blends the world's palette when the page's theme changes. */
function useThemeBlend() {
  useEffect(() => {
    const root = document.documentElement;
    const isNight = () => root.dataset.theme === "dark";
    const state = { mix: isNight() ? 1 : 0 };
    applyMix(state.mix);
    const observer = new MutationObserver(() => {
      gsap.to(state, {
        mix: isNight() ? 1 : 0,
        duration: sceneState.still ? 0 : 0.9,
        ease: "power2.inOut",
        overwrite: true,
        onUpdate: () => applyMix(state.mix),
      });
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
}

/** Lowers the pixel ratio when frames take too long, and says when the first frames are drawn. */
function Governor({ maxDpr, onReady }: { maxDpr: number; onReady: () => void }) {
  const setDpr = useThree((state) => state.setDpr);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const frames = useRef(0);
  const slow = useRef(0);
  const dpr = useRef(Math.min(window.devicePixelRatio, maxDpr));
  const ready = useRef(false);

  useEffect(() => {
    window.__immersive = {
      story: () => sceneState.story,
      target: () => story.target,
      beats: () => story.beats,
      camera: () => camera.position.toArray() as [number, number, number],
      theme: () => live.mix,
      dpr: () => gl.getPixelRatio(),
      pointed: () => pointer.scene,
    };
    return () => {
      delete window.__immersive;
    };
  }, [camera, gl]);

  useFrame((_, delta) => {
    frames.current += 1;
    if (!ready.current && frames.current > 3) {
      ready.current = true;
      onReady();
    }
    // After warming up, if most frames over two seconds miss 30 fps, step the resolution down.
    if (frames.current < 60) return;
    slow.current = delta > 1 / 30 ? slow.current + 1 : Math.max(0, slow.current - 0.5);
    if (slow.current > 90 && dpr.current > 1) {
      dpr.current = Math.max(1, dpr.current - 0.25);
      setDpr(dpr.current);
      slow.current = 0;
    }
  });
  return null;
}

/**
 * Renders the scene from GSAP's ticker instead of a frame loop of its own, so
 * smooth scrolling (stepped first in the same ticker) and the camera always
 * agree on the scroll position. One clock for the whole page.
 *
 * With frameloop="never", the value given to advance() becomes the scene's
 * clock, in seconds (it is what every useFrame reads as elapsed time, and the
 * difference between frames is their delta). So the scene keeps its own time:
 * it moves on by each frame's real duration, capped at 0.1 s, so a long task
 * or a tab coming back from the background never makes anything jump. The
 * duration comes from the browser's frame timestamps, which are as regular as
 * the screen; GSAP's own clock is not (see frameTime in lib/smoothScroll).
 */
function SharedClock() {
  const advance = useThree((state) => state.advance);
  const clock = useThree((state) => state.clock);
  useEffect(() => {
    let sceneTime = clock.elapsedTime;
    let last = -1;
    const tick = (_time: number, _delta: number, _frame: number, timestamp?: unknown) => {
      // The browser's frame timestamp keeps the screen's rhythm (see frameTime).
      const now = frameTime(timestamp) / 1000;
      if (last >= 0) sceneTime += Math.min(Math.max(now - last, 0), 0.1);
      last = now;
      advance(sceneTime, true);
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [advance, clock]);
  return null;
}

export default function Stage({ onReady, onError, software = false }: StageProps) {
  const quality = useMemo(() => detectQuality(software), [software]);
  const layout = useMemo(
    () =>
      createWorldLayout({
        experienceCount: experience.length,
        featuredCount: featuredProjects.length,
      }),
    [],
  );
  const [fontsReady, setFontsReady] = useState(false);
  useThemeBlend();

  useEffect(() => {
    let cancelled = false;
    loadCanvasFonts().then(() => !cancelled && setFontsReady(true));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => (sceneState.still = motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => {
      cancelled = true;
      motion.removeEventListener("change", update);
    };
  }, []);

  if (!fontsReady) return null;

  return (
    <Canvas
      frameloop="never"
      dpr={[1, quality.maxDpr]}
      gl={{
        antialias: quality.antialias,
        powerPreference: "high-performance",
        alpha: false,
        stencil: false,
      }}
      camera={{ fov: 38, near: 0.1, far: 600, position: [0, 0.5, 15] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        gl.domElement.addEventListener("webglcontextlost", (event) => {
          event.preventDefault();
          onError(new Error("WebGL context lost"));
        });
      }}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      aria-hidden
    >
      <SharedClock />
      <World layout={layout} quality={quality} />
      <Governor maxDpr={quality.maxDpr} onReady={onReady} />
    </Canvas>
  );
}

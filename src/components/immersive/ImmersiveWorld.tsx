"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { story } from "@/lib/immersive/story";

/**
 * The fixed 3D layer behind the home page, in the immersive view only.
 *
 * Its CSS sky (globals.css, .world) shows at once. The WebGL scene loads when
 * the browser is idle after the page is usable, so it never delays the text,
 * and fades in over the sky. If WebGL cannot start, or the context is lost,
 * the page switches to the standard view for this visit.
 */

const Stage = dynamic(() => import("./Stage"), { ssr: false });

class SceneBoundary extends Component<{ onError: (error: unknown) => void; children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Creates and at once releases a throwaway WebGL context. */
function canCreateWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const context = (canvas.getContext("webgl2") ??
      canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function ImmersiveWorld() {
  const mode = useExperienceMode();
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (mode !== "immersive") return;
    const stop = story.start();
    const idle =
      window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;

    // The head script only checks that the browser knows WebGL. Make sure a
    // context can really be created (a blocked GPU cannot), at once, so a
    // browser without it gets the standard view straight away, error-free.
    let handle = 0;
    const events = ["scroll", "wheel", "pointerdown", "touchstart", "keydown"] as const;
    const onFirstInput = () => {
      events.forEach((type) => window.removeEventListener(type, onFirstInput));
      handle = idle(() => setLoad(true), { timeout: 300 });
    };
    handle = idle(
      () => {
        if (!canCreateWebGL()) {
          document.documentElement.dataset.experience = "standard";
          return;
        }
        // Phones and tablets: the 3D engine is a large download and a lot of
        // work for a small processor, so it starts with the visitor's first
        // scroll or touch, not while the page is still settling. A still of
        // the scene (the hero poster) stands in until then. Desktops start now.
        const handheld =
          window.matchMedia("(pointer: coarse)").matches ||
          Math.min(window.innerWidth, window.innerHeight) < 600;
        if (handheld && window.scrollY < 4) {
          events.forEach((type) => window.addEventListener(type, onFirstInput, { passive: true }));
        } else {
          setLoad(true);
        }
      },
      { timeout: 1500 },
    );

    return () => {
      stop();
      events.forEach((type) => window.removeEventListener(type, onFirstInput));
      cancel(handle);
    };
  }, [mode]);

  // Lets the page's CSS know the scene is showing (the hero poster fades out).
  useEffect(() => {
    const root = document.documentElement;
    if (mode === "immersive" && load && ready) root.dataset.scene = "ready";
    else delete root.dataset.scene;
    return () => {
      delete root.dataset.scene;
    };
  }, [mode, load, ready]);

  const fail = useCallback((error: unknown) => {
    console.warn("The 3D scene could not start, so the standard view is shown instead.", error);
    document.documentElement.dataset.experience = "standard";
    setLoad(false);
    setReady(false);
  }, []);

  const active = mode === "immersive" && load;

  return (
    <>
      <div className="world" aria-hidden="true" data-ready={active && ready ? "" : undefined}>
        {active && (
          <SceneBoundary onError={fail}>
            <Stage onReady={() => setReady(true)} onError={fail} />
          </SceneBoundary>
        )}
      </div>
      {mode === "immersive" && !ready && (
        <p
          aria-hidden="true"
          className="pointer-events-none fixed right-5 bottom-5 z-10 hidden items-center gap-2.5 rounded-full border border-rule bg-surface/90 px-3.5 py-2 kicker text-muted backdrop-blur sm:inline-flex"
        >
          <span className="size-2 animate-pulse rounded-full bg-glow" />
          Loading the 3D scene
        </p>
      )}
    </>
  );
}

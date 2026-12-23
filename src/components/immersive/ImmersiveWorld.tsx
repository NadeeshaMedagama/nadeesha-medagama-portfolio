"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { story } from "@/lib/immersive/story";
import { webglSupport } from "@/lib/immersive/webgl";
import { EXPERIENCE_STORAGE_KEY, WEBGL_SESSION_KEY } from "@/lib/theme";

/**
 * The fixed 3D layer behind the home page, in the immersive view only.
 *
 * Its CSS sky (globals.css, .world) shows at once. The WebGL scene loads when
 * the browser is idle after the page is usable, so it never delays the text,
 * and fades in over the sky. If WebGL cannot start, or the context is lost,
 * the page switches to the standard view for this visit. So it does when the
 * browser draws WebGL without a GPU (lib/immersive/webgl.ts), where the scene
 * would crawl, unless the visitor chose the 3D view with the view switch:
 * then it gets the lightest scene.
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

/**
 * Where the reader is: the chapter at the top of the screen, and how far into
 * it, as a share of its height. Null at the top of the page.
 */
function readingPlace(): { chapter: HTMLElement; into: number } | null {
  if (window.scrollY < 4) return null;
  let place: { chapter: HTMLElement; into: number } | null = null;
  let best = -Infinity;
  for (const chapter of document.querySelectorAll<HTMLElement>("main section[id]")) {
    const { top, height } = chapter.getBoundingClientRect();
    if (top <= 1 && top > best) {
      best = top;
      place = { chapter, into: height > 0 ? Math.min(1, -top / height) : 0 };
    }
  }
  return place;
}

/**
 * Switches this visit to the standard view, keeping the reader's place. The
 * standard layout is much shorter than the 3D one, so the same scroll position
 * would land elsewhere (a link to /#research would no longer show Research).
 */
function switchToStandard() {
  const root = document.documentElement;
  if (root.dataset.experience === "standard") return;
  const place = readingPlace();
  root.dataset.experience = "standard";
  if (!place) return;
  // Once the page has let go of the 3D layout (styles, scroll choreography).
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const { top, height } = place.chapter.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + top + place.into * height, behavior: "instant" });
    }),
  );
}

/** Whether the visitor picked the 3D view with the view switch (saved by ExperienceToggle). */
function choseImmersive(): boolean {
  try {
    return localStorage.getItem(EXPERIENCE_STORAGE_KEY) === "immersive";
  } catch {
    return false;
  }
}

export function ImmersiveWorld() {
  const mode = useExperienceMode();
  const [load, setLoad] = useState(false);
  const [ready, setReady] = useState(false);
  const [software, setSoftware] = useState(false);

  useEffect(() => {
    if (mode !== "immersive") return;
    const stop = story.start();
    const idle =
      window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;

    // The head script only checks that the browser knows WebGL. Make sure a
    // context can really be created (a blocked GPU cannot), and that a GPU
    // draws it, so a browser without one gets the standard view straight
    // away, error-free.
    let handle = 0;
    const events = ["scroll", "wheel", "pointerdown", "touchstart", "keydown"] as const;
    const onFirstInput = () => {
      events.forEach((type) => window.removeEventListener(type, onFirstInput));
      handle = idle(() => setLoad(true), { timeout: 300 });
    };
    handle = idle(
      () => {
        const support = webglSupport();
        try {
          // Later pages of this visit decide before first paint (theme.ts).
          sessionStorage.setItem(WEBGL_SESSION_KEY, support);
        } catch {
          // Storage blocked: decided again next time.
        }
        if (support === "none" || (support === "software" && !choseImmersive())) {
          switchToStandard();
          return;
        }
        setSoftware(support === "software");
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
    switchToStandard();
    setLoad(false);
    setReady(false);
  }, []);

  const active = mode === "immersive" && load;

  return (
    <>
      <div className="world" aria-hidden="true" data-ready={active && ready ? "" : undefined}>
        {active && (
          <SceneBoundary onError={fail}>
            <Stage onReady={() => setReady(true)} onError={fail} software={software} />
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

"use client";

import { useEffect, type RefObject } from "react";
import { story } from "@/lib/immersive/story";

/**
 * Writes how far the page has been scrolled (0 to 1) into a CSS custom
 * property on an element, without re-rendering React on every scroll.
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, property = "--progress") {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = () => element.style.setProperty(property, story.progress.toFixed(4));
    const unsubscribe = story.subscribe(update);
    const stop = story.start();
    update();
    return () => {
      unsubscribe();
      stop();
    };
  }, [ref, property]);
}

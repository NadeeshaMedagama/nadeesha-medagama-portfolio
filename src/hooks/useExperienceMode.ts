"use client";

import { useSyncExternalStore } from "react";

export type ExperienceMode = "immersive" | "standard";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-experience"],
  });
  return () => observer.disconnect();
}

const read = (): ExperienceMode =>
  document.documentElement.dataset.experience === "immersive" ? "immersive" : "standard";

/**
 * The way the home page is being viewed, from <html data-experience> (set by
 * the head script and the view toggle). Null during the server render, when
 * the visitor's choice is not known yet.
 */
export function useExperienceMode(): ExperienceMode | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

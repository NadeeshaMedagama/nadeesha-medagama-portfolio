"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { focusWithoutScroll, frameTime, GLIDE, setLenis } from "@/lib/smoothScroll";

/** Same-page links: "#id" or "/#id" while on that page. */
function sameDocumentHash(anchor: HTMLAnchorElement): string | null {
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download")) return null;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin || url.pathname !== window.location.pathname)
    return null;
  return url.hash || null;
}

/**
 * Smooth scrolling for the whole site, with Lenis.
 *
 * - Mouse wheels and trackpads glide to a stop instead of stepping. Touch
 *   screens keep the phone's own native scrolling (Lenis is not even loaded
 *   there), and keyboard scrolling stays the browser's.
 * - Links to a section on the same page glide there, update the address and
 *   move keyboard focus to the section, as a normal link would. Any other
 *   link first stops a glide in progress, so the next page opens at its top.
 * - Off with reduced motion: the browser's own scrolling, untouched.
 *
 * GSAP's ticker drives Lenis, so it shares one frame loop with the page's
 * animations and the 3D scene. Lenis and GSAP are loaded after the page.
 */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Touch screens keep their own scrolling, so they skip the download too;
    // their in-page links use the browser's smooth scrolling (globals.css).
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const [{ default: Lenis }, { gsap }] = await Promise.all([import("lenis"), import("gsap")]);
      if (disposed) return;

      const lenis = new Lenis({
        lerp: 0.09,
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 1,
        autoRaf: false,
        anchors: false,
        // The rail's chapter list and wide tables scroll on their own, natively.
        allowNestedScroll: true,
      });
      // The browser's frame timestamp, not the ticker's own clock: see frameTime.
      const step = (_time: number, _delta: number, _frame: number, timestamp?: unknown) =>
        lenis.raf(frameTime(timestamp));
      // First in the ticker, so everything after it this frame sees the new position.
      gsap.ticker.add(step, false, true);
      gsap.ticker.lagSmoothing(0);
      setLenis(lenis);

      const offsetFor = (target: HTMLElement) => {
        const padding =
          parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        return -(padding + margin);
      };

      // Capture phase, before Next.js's Link handler, which then sees the
      // default prevented and leaves the scrolling to Lenis.
      const onClick = (event: MouseEvent) => {
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const anchor = (event.target as Element | null)?.closest?.("a[href]");
        if (!(anchor instanceof HTMLAnchorElement)) return;
        const hash = sameDocumentHash(anchor);
        if (!hash) {
          // Any other link, such as one to another page: end a glide still in
          // progress first. Otherwise Lenis carries on writing its own scroll
          // position over the one Next.js gives the new page (its top), and the
          // reader lands halfway down it.
          if (!anchor.target || anchor.target === "_self") lenis.reset();
          return;
        }
        const id = decodeURIComponent(hash.slice(1));
        const target = id === "top" ? null : document.getElementById(id);
        if (id !== "top" && !target) return;
        event.preventDefault();

        lenis.scrollTo(target ?? 0, { ...GLIDE, offset: target ? offsetFor(target) : 0 });
        if (window.location.hash !== hash) window.history.pushState(null, "", hash);

        // Like a normal in-page link, the next Tab starts from the section.
        focusWithoutScroll(target ?? document.body);
      };
      document.addEventListener("click", onClick, true);

      cleanup = () => {
        document.removeEventListener("click", onClick, true);
        gsap.ticker.remove(step);
        setLenis(null);
        lenis.destroy();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
    // A new page starts with a fresh Lenis, measured for its own height.
  }, [pathname]);

  return null;
}

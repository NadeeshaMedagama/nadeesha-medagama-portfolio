import type Lenis from "lenis";

/**
 * The page's smooth scrolling (Lenis), shared by everything that moves with
 * the scroll. components/navigation/SmoothScroll.tsx creates it once per
 * page; the scroll choreography and the 3D camera read it from here.
 *
 * One clock drives it all: GSAP's ticker steps Lenis first, then the page's
 * ScrollTrigger animations and the 3D scene, so every frame uses the same
 * scroll position, and all of them step by the browser's frame timestamp
 * (frameTime below).
 */

type Listener = (lenis: Lenis | null) => void;

let current: Lenis | null = null;
const listeners = new Set<Listener>();

export function getLenis(): Lenis | null {
  return current;
}

export function setLenis(lenis: Lenis | null) {
  current = lenis;
  for (const listener of listeners) listener(lenis);
}

/** Calls back now and whenever smooth scrolling starts or stops. */
export function onLenis(listener: Listener): () => void {
  listeners.add(listener);
  listener(current);
  return () => listeners.delete(listener);
}

/** True while Lenis smooths wheel scrolling (desktops; touch stays native). */
export function smoothingWheel(): boolean {
  return Boolean(current?.options.smoothWheel);
}

/** How a link glides with Lenis: quick at first, then settling gently. */
export const GLIDE = { duration: 1.4, easing: (t: number) => 1 - Math.pow(1 - t, 4) };

/**
 * Moves keyboard focus to `target` without scrolling, as following an in-page
 * link does, so the next Tab starts from there. An element that cannot take
 * focus gets tabindex="-1" until focus leaves it.
 */
export function focusWithoutScroll(target: HTMLElement) {
  if (!target.hasAttribute("tabindex")) {
    target.setAttribute("tabindex", "-1");
    target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
  }
  target.focus({ preventScroll: true });
}

/**
 * Back to the top of this page, like the footer's "Back to top" link: a
 * glide with Lenis, the browser's smooth scrolling on touch screens, a jump
 * with reduced motion. A #chapter in the address is dropped (as a new history
 * entry, like any link) and focus moves to the top of the page.
 */
export function scrollToTop() {
  if (current) {
    current.scrollTo(0, GLIDE);
  } else {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
  }
  const { pathname, search, hash } = window.location;
  if (hash) window.history.pushState(null, "", pathname + search);
  focusWithoutScroll(document.body);
}

/**
 * The time of this frame, in milliseconds, for anything that moves: the
 * timestamp the browser gives requestAnimationFrame, which GSAP's ticker
 * passes to its listeners as their fourth argument.
 *
 * Not the ticker's own `time`: GSAP reads that from Date.now() when its
 * callback happens to run, so from frame to frame it says 15, 17 or 18 ms
 * where the screen shows exactly 16.7. Motion stepped by that clock comes out
 * uneven, which reads as a vibration while scrolling. The frame timestamp
 * keeps the screen's rhythm.
 */
export function frameTime(timestamp: unknown): number {
  return typeof timestamp === "number" ? timestamp : performance.now();
}

/**
 * The scroll position as precisely as it is known. The browser rounds
 * `scrollY` to whole pixels, so during a glide it goes 7, 7, 5, 5, 9 px a
 * frame where Lenis moves 6.4, 6.1, 5.8: the 3D camera, following the
 * scroll, would stutter by those steps. Lenis's own position is exact; it is
 * used while it agrees with the page (within a pixel), and `scrollY` otherwise
 * (no smooth scrolling, or a jump Lenis has not seen yet).
 */
export function scrollPosition(): number {
  const rounded = window.scrollY;
  const exact = current?.animatedScroll;
  return exact !== undefined && Math.abs(exact - rounded) < 1 ? exact : rounded;
}

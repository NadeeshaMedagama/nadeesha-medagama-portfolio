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

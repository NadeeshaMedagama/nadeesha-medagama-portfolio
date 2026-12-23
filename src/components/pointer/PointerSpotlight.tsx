"use client";

import { useEffect, useRef } from "react";
import { pointer, pointerEffectsAllowed } from "@/lib/pointer";

/**
 * A soft amber light that follows the mouse across the page, behind the
 * content and in front of the 3D world, so it warms the space without ever
 * washing over text. Desktop mouse only; it sits still with reduced motion.
 */
export function PointerSpotlight() {
  const spot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = spot.current;
    if (!element || !pointerEffectsAllowed()) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let stop = () => {};

    import("gsap").then(({ gsap }) => {
      if (disposed) return;
      const stopTracking = pointer.track();
      const x = gsap.quickTo(element, "x", { duration: 0.9, ease: "power3.out" });
      const y = gsap.quickTo(element, "y", { duration: 0.9, ease: "power3.out" });
      let placed = false;
      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        if (!placed || motion.matches) {
          gsap.set(element, { x: event.clientX, y: event.clientY });
          placed = true;
        }
        x(event.clientX);
        y(event.clientY);
        element.dataset.on = "true";
      };
      const onLeave = (event: MouseEvent) => {
        if (!event.relatedTarget) delete element.dataset.on;
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("mouseout", onLeave);
      stop = () => {
        window.removeEventListener("pointermove", onMove);
        document.removeEventListener("mouseout", onLeave);
        stopTracking();
        gsap.killTweensOf(element);
      };
    });

    return () => {
      disposed = true;
      stop();
    };
  }, []);

  return <div ref={spot} aria-hidden className="pointer-spot" />;
}

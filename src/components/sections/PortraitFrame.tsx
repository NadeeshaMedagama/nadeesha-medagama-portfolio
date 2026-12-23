"use client";

/* eslint-disable @next/next/no-img-element -- static export: pre-sized WebP with srcset. */
import { useEffect, useRef } from "react";
import { profile } from "@/content/profile";

/**
 * The large portrait in About. The photograph itself is shown as taken: no
 * filter on the face. Around it, a warm amber rim light and a soft glow; on a
 * desktop with a mouse, the frame tilts a few degrees towards the pointer and
 * the rim light follows it. CSS variables carry the motion, so moving the
 * mouse never re-renders anything.
 */
export function PortraitFrame({ className }: { className?: string }) {
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;

    let raf = 0;
    let target = { x: 0.5, y: 0.35 };
    const current = { x: 0.5, y: 0.35 };
    const tick = () => {
      current.x += (target.x - current.x) * 0.12;
      current.y += (target.y - current.y) * 0.12;
      element.style.setProperty("--mx", current.x.toFixed(4));
      element.style.setProperty("--my", current.y.toFixed(4));
      raf =
        Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.001
          ? requestAnimationFrame(tick)
          : 0;
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      target = {
        x: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)),
        y: Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)),
      };
      start();
    };
    const onLeave = () => {
      target = { x: 0.5, y: 0.35 };
      start();
    };
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerleave", onLeave);
    return () => {
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <figure className={className}>
      <div ref={frame} className="portrait-frame">
        <div className="portrait-tilt">
          <img
            src="/images/profile/nadeesha-medagama-720.webp"
            srcSet="/images/profile/nadeesha-medagama-480.webp 480w, /images/profile/nadeesha-medagama-720.webp 720w, /images/profile/nadeesha-medagama-960.webp 960w"
            sizes="(min-width: 1024px) 27rem, (min-width: 640px) 24rem, 88vw"
            alt="Portrait of Nadeesha Medagama in a dark suit and tie, outdoors."
            width={960}
            height={1200}
            loading="lazy"
            decoding="async"
            className="portrait-image"
          />
          <span aria-hidden className="portrait-rim" />
        </div>
      </div>
      <figcaption className="mt-4 flex">
        <span className="inline-flex items-center gap-2.5 rounded-full border border-rule bg-surface px-3.5 py-1.5 kicker text-muted">
          <span aria-hidden className="size-1.5 rounded-full bg-glow" />
          {profile.name}, {profile.location}
        </span>
      </figcaption>
    </figure>
  );
}

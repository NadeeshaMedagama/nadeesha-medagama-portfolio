"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { sceneSignals } from "@/lib/immersive/story";
import { pointer } from "@/lib/pointer";

/**
 * Tells the 3D skills network which group the visitor is pointing at or has
 * focused with the keyboard, so its node lights up. Plain listeners on one
 * wrapper; the cards themselves stay server-rendered.
 */
export function SkillFocusArea({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const area = useRef<HTMLDivElement>(null);

  // The other way round: pointing at a node in the 3D network lights its card.
  useEffect(() => {
    let linked: Element | null = null;
    return pointer.onScene(() => {
      const scene = pointer.scene;
      const card =
        scene?.kind === "skill"
          ? (area.current?.querySelector(`[data-skill-index="${scene.index}"]`) ?? null)
          : null;
      if (card === linked) return;
      linked?.removeAttribute("data-linked");
      card?.setAttribute("data-linked", "");
      linked = card;
    });
  }, []);

  const pick = (target: EventTarget | null) => {
    const card = (target as HTMLElement | null)?.closest<HTMLElement>("[data-skill-index]");
    sceneSignals.setSkillFocus(card ? Number(card.dataset.skillIndex) : null);
  };
  return (
    <div
      ref={area}
      className={className}
      onPointerOver={(event) => pick(event.target)}
      onPointerLeave={() => sceneSignals.setSkillFocus(null)}
      onFocus={(event) => pick(event.target)}
      onBlur={() => sceneSignals.setSkillFocus(null)}
    >
      {children}
    </div>
  );
}

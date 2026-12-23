"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { getLenis } from "@/lib/smoothScroll";
import { overOpenSpace, pointer, pointerEffectsAllowed } from "@/lib/pointer";

type CursorState = "default" | "link" | "external" | "view" | "text";

const INTERACTIVE = "a[href], button, [role='button'], summary, label[for], select";
const TEXT_ENTRY =
  "input:not([type='button']):not([type='submit']):not([type='checkbox']):not([type='radio']), textarea, [contenteditable='true']";
const CASE_STUDY = /^\/projects\/[^/]+\/?$/;

/** What the cursor should say about the element under it. */
function stateFor(target: Element | null): { state: CursorState; label: string } {
  if (!target) return { state: "default", label: "" };
  if (target.closest(TEXT_ENTRY)) return { state: "text", label: "" };
  const marked = target.closest<HTMLElement>("[data-cursor]");
  if (marked?.dataset.cursor === "view") {
    return { state: "view", label: marked.dataset.cursorLabel ?? "View project" };
  }
  const control = target.closest(INTERACTIVE);
  if (control instanceof HTMLAnchorElement) {
    const url = new URL(control.href, window.location.href);
    if (url.origin !== window.location.origin || control.target === "_blank") {
      return { state: "external", label: "↗" };
    }
    if (CASE_STUDY.test(url.pathname)) return { state: "view", label: "View project" };
    return { state: "link", label: "" };
  }
  if (control) return { state: "link", label: "" };
  // Nothing on the page here: the 3D scene behind may have something under the pointer.
  const scene = pointer.scene;
  if (scene && overOpenSpace(target)) {
    return scene.kind === "project"
      ? { state: "view", label: "View project" }
      : { state: "link", label: "" };
  }
  return { state: "default", label: "" };
}

/**
 * The custom cursor, on desktops with a mouse: an amber dot exactly at the
 * pointer, a ring that follows it with a slight trail, and a soft glow.
 * It grows over links, shows ↗ for links that leave the site, and says
 * "View project" over a project.
 *
 * - Touch screens, pens, high-contrast (forced colours) mode and keyboard use
 *   keep the system cursor; nothing is drawn for them.
 * - Reduced motion: the ring sits on the pointer, with no trail, and buttons
 *   do not pull towards it.
 * - Positions change with transforms, outside React: moving the mouse never
 *   re-renders a component.
 *
 * Also here, because they need the same pointer events: magnetic buttons
 * ([data-magnetic]), the light that follows the pointer across cards
 * (.panel), and clicks on 3D objects (a project display opens its case study;
 * a skill node brings its card into view).
 */
export function PointerCursor() {
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const cursor = root.current;
    if (!cursor) return;
    const dot = cursor.querySelector<HTMLElement>("[data-cursor-dot]")!;
    const ring = cursor.querySelector<HTMLElement>("[data-cursor-ring]")!;
    const label = cursor.querySelector<HTMLElement>("[data-cursor-label]")!;
    const html = document.documentElement;

    const capable = window.matchMedia("(hover: hover) and (pointer: fine)");
    const forced = window.matchMedia("(forced-colors: active)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let enabled = false;
    let visible = false;
    let teardown = () => {};
    // Bumped on every switch, so a setup still waiting for gsap after the
    // device changed (a mouse unplugged and plugged back) gives up.
    let generation = 0;

    const enable = async () => {
      if (enabled || !pointerEffectsAllowed()) return;
      enabled = true;
      const mine = ++generation;
      const { gsap } = await import("gsap");
      if (!enabled || mine !== generation) return;
      const stopTracking = pointer.track();
      const still = () => motion.matches;

      const ringX = gsap.quickTo(ring, "x", { duration: 0.38, ease: "power3.out" });
      const ringY = gsap.quickTo(ring, "y", { duration: 0.38, ease: "power3.out" });

      let current: CursorState = "default";
      let hovered: Element | null = null;
      let magnet: HTMLElement | null = null;
      let magnetX: ((value: number) => void) | null = null;
      let magnetY: ((value: number) => void) | null = null;
      let panel: HTMLElement | null = null;
      let pending = false;

      const show = (on: boolean) => {
        if (visible === on) return;
        visible = on;
        cursor.dataset.visible = on ? "true" : "false";
        html.classList.toggle("has-cursor", on);
      };

      const setState = (target: Element | null) => {
        const next = stateFor(target);
        if (next.state !== current) {
          current = next.state;
          cursor.dataset.state = next.state;
        }
        if (label.textContent !== next.label) label.textContent = next.label;
      };

      const releaseMagnet = () => {
        if (!magnet) return;
        magnetX?.(0);
        magnetY?.(0);
        magnet = null;
      };

      const setPanel = (next: HTMLElement | null) => {
        if (panel === next) return;
        panel?.removeAttribute("data-glow");
        panel = next;
        panel?.setAttribute("data-glow", "");
      };

      // Layout reads and writes, once per frame at most.
      const frame = () => {
        pending = false;
        if (panel) {
          const box = panel.getBoundingClientRect();
          panel.style.setProperty("--gx", `${pointer.x - box.left}px`);
          panel.style.setProperty("--gy", `${pointer.y - box.top}px`);
        }
        if (magnet && magnetX && magnetY) {
          const box = magnet.getBoundingClientRect();
          const dx = pointer.x - (box.left + box.width / 2);
          const dy = pointer.y - (box.top + box.height / 2);
          const reach = 6;
          magnetX(Math.max(-reach, Math.min(reach, dx * 0.18)));
          magnetY(Math.max(-reach, Math.min(reach, dy * 0.28)));
        }
      };
      const schedule = () => {
        if (!pending) {
          pending = true;
          requestAnimationFrame(frame);
        }
      };

      const onTarget = (target: Element | null) => {
        hovered = target;
        setState(target);
        setPanel(target?.closest<HTMLElement>(".panel") ?? null);
        const nextMagnet = still()
          ? null
          : (target?.closest<HTMLElement>("[data-magnetic]") ?? null);
        if (nextMagnet !== magnet) {
          releaseMagnet();
          if (nextMagnet) {
            magnet = nextMagnet;
            magnetX = gsap.quickTo(nextMagnet, "x", { duration: 0.45, ease: "power3.out" });
            magnetY = gsap.quickTo(nextMagnet, "y", { duration: 0.45, ease: "power3.out" });
          }
        }
      };

      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") {
          // A touch on a laptop's screen: step aside until the mouse is back.
          show(false);
          return;
        }
        dot.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
        if (still() || !visible) {
          gsap.set(ring, { x: event.clientX, y: event.clientY });
          if (!still()) {
            ringX(event.clientX);
            ringY(event.clientY);
          }
        } else {
          ringX(event.clientX);
          ringY(event.clientY);
        }
        show(true);
        if (event.target !== hovered) onTarget(event.target as Element);
        if (panel || magnet) schedule();
      };

      const onDown = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return show(false);
        cursor.dataset.pressed = "true";
      };
      const onUp = () => delete cursor.dataset.pressed;
      const onLeave = (event: MouseEvent) => {
        if (event.relatedTarget) return;
        show(false);
        onTarget(null);
      };

      // Scrolling moves the page under a still pointer: check what is under it now.
      let scrollFrame = 0;
      const onScroll = () => {
        if (!visible || scrollFrame) return;
        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          const under = document.elementFromPoint(pointer.x, pointer.y);
          if (under !== hovered) onTarget(under);
          else if (panel) schedule();
        });
      };

      const stopScene = pointer.onScene(() => {
        if (visible) setState(document.elementFromPoint(pointer.x, pointer.y));
      });

      // Clicking a 3D object, where nothing on the page is in the way.
      const onClick = (event: MouseEvent) => {
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const scene = pointer.scene;
        if (!scene || !overOpenSpace(event.target as Element)) return;
        if (scene.kind === "project") {
          router.push(scene.href);
        } else {
          const card = document.querySelector<HTMLElement>(`[data-skill-index="${scene.index}"]`);
          if (!card) return;
          const lenis = getLenis();
          if (lenis) lenis.scrollTo(card, { offset: -window.innerHeight * 0.3, duration: 1.1 });
          else card.scrollIntoView({ block: "center", behavior: still() ? "auto" : "smooth" });
          card.setAttribute("data-flash", "");
          window.setTimeout(() => card.removeAttribute("data-flash"), 1200);
        }
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      window.addEventListener("pointerup", onUp, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      document.addEventListener("mouseout", onLeave);
      document.addEventListener("click", onClick);

      teardown = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerdown", onDown);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("scroll", onScroll);
        document.removeEventListener("mouseout", onLeave);
        document.removeEventListener("click", onClick);
        cancelAnimationFrame(scrollFrame);
        stopScene();
        stopTracking();
        releaseMagnet();
        setPanel(null);
        show(false);
        gsap.killTweensOf(ring);
      };
    };

    const disable = () => {
      if (!enabled) return;
      enabled = false;
      generation += 1;
      teardown();
      teardown = () => {};
    };

    const update = () => (pointerEffectsAllowed() ? enable() : disable());
    update();
    capable.addEventListener("change", update);
    forced.addEventListener("change", update);
    return () => {
      capable.removeEventListener("change", update);
      forced.removeEventListener("change", update);
      disable();
    };
  }, [router]);

  return (
    <div ref={root} aria-hidden className="cursor" data-state="default" data-visible="false">
      <div data-cursor-ring className="cursor-ring">
        <span className="cursor-ring-shape">
          <span data-cursor-label className="cursor-label" />
        </span>
      </div>
      <div data-cursor-dot className="cursor-dot">
        <span className="cursor-dot-shape" />
      </div>
    </div>
  );
}

/**
 * The mouse pointer, shared by the custom cursor (components/pointer) and the
 * 3D scene, outside React so reading it costs nothing per frame.
 *
 * Only a real mouse or trackpad counts: touch and pen input never move it,
 * so phones and tablets get no pointer effects at all.
 */

export type SceneTarget =
  { kind: "project"; href: string; title: string } | { kind: "skill"; index: number } | null;

type Listener = () => void;

/** True when both name the same thing in the scene (or both nothing). */
export function sameScene(a: SceneTarget, b: SceneTarget): boolean {
  return (
    a === b ||
    (a?.kind === "project" && b?.kind === "project" && a.href === b.href) ||
    (a?.kind === "skill" && b?.kind === "skill" && a.index === b.index)
  );
}

class PointerState {
  /** Viewport position, in CSS pixels. */
  x = -1000;
  y = -1000;
  /** The same, from -1 to 1 across the viewport (y up), for the 3D scene. */
  nx = 0;
  ny = 0;
  /** True while a mouse is over the page. */
  inside = false;
  /** performance.now() of the last move. */
  movedAt = 0;

  /** What the pointer is over in the 3D scene, when nothing on the page is in the way. */
  scene: SceneTarget = null;
  private sceneListeners = new Set<Listener>();

  setScene(target: SceneTarget) {
    if (sameScene(target, this.scene)) return;
    this.scene = target;
    for (const listener of this.sceneListeners) listener();
  }

  onScene(listener: Listener): () => void {
    this.sceneListeners.add(listener);
    return () => this.sceneListeners.delete(listener);
  }

  private users = 0;
  private detach: (() => void) | null = null;

  /** Start following the mouse. Reference-counted, like the story engine. */
  track(): () => void {
    this.users += 1;
    if (this.users === 1) {
      const move = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        this.x = event.clientX;
        this.y = event.clientY;
        this.nx = (event.clientX / window.innerWidth) * 2 - 1;
        this.ny = -((event.clientY / window.innerHeight) * 2 - 1);
        this.inside = true;
        this.movedAt = performance.now();
      };
      const leave = (event: MouseEvent) => {
        if (!event.relatedTarget) this.inside = false;
      };
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerdown", move, { passive: true });
      document.addEventListener("mouseout", leave);
      this.detach = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerdown", move);
        document.removeEventListener("mouseout", leave);
      };
    }
    let stopped = false;
    return () => {
      if (stopped) return;
      stopped = true;
      this.users -= 1;
      if (this.users === 0) {
        this.detach?.();
        this.detach = null;
        this.inside = false;
      }
    };
  }
}

export const pointer = new PointerState();

/** A desktop mouse, motion allowed, and no forced (high-contrast) colours. */
export function pointerEffectsAllowed(): boolean {
  if (typeof window === "undefined") return false;
  const query = (q: string) => window.matchMedia(q).matches;
  return query("(hover: hover) and (pointer: fine)") && !query("(forced-colors: active)");
}

/**
 * True when the pointer is over open space rather than something on the page
 * (text, a card, a control), so the 3D scene behind may react to it.
 */
export function overOpenSpace(element: Element | null): boolean {
  if (!element) return false;
  if (
    element.closest(
      "a, button, input, textarea, select, label, summary, [role='button'], .panel, p, h1, h2, h3, h4, img, svg, figure, header, footer, nav, dialog, [data-cursor-block]",
    )
  ) {
    return false;
  }
  // Wide layout boxes (a section, a list item) are open space; their own text is not.
  return !Array.from(element.childNodes).some(
    (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
  );
}

/**
 * The scroll-to-story engine.
 *
 * Every element on the home page marked `data-beat="<id>"` is a stop on the
 * camera's journey. This module turns the page's native scroll position into
 * one number, the story position: 0 at the first beat, 1 at the second, and
 * fractions in between. The 3D scene (components/immersive) maps that number
 * to camera moves through a GSAP timeline, so the scene is a pure function of
 * scroll: scrolling back reverses it exactly, and a jump lands in the right
 * place.
 *
 * Each beat holds the story still while its element fills the middle of the
 * screen (from its top reaching 40% of the viewport until its bottom passes
 * 60%), and the story moves between beats in the gaps. The immersive layout
 * leaves long gaps between chapters for exactly that.
 *
 * Plain DOM, no dependencies, so it costs nothing on the standard page.
 */

import { scrollPosition } from "@/lib/smoothScroll";

type Listener = () => void;

/** Scroll range, in pixels, over which one beat holds the story still. */
interface Hold {
  id: string;
  start: number;
  end: number;
}

/** A beat that is a point: the story reaches it exactly when the marker hits the top of the screen. */
const POINT = "point";

function documentTop(element: Element): number {
  return element.getBoundingClientRect().top + window.scrollY;
}

function measure(): Hold[] {
  const vh = window.innerHeight;
  const max = Math.max(0, document.documentElement.scrollHeight - vh);
  const clamp = (value: number) => Math.min(max, Math.max(0, value));

  const holds: Hold[] = [];
  for (const element of document.querySelectorAll<HTMLElement>("[data-beat]")) {
    const id = element.dataset.beat!;
    const top = documentTop(element);
    let start: number;
    let end: number;
    if (element.dataset.beatMode === POINT) {
      start = end = top;
    } else {
      const bottom = top + element.offsetHeight;
      start = top - vh * 0.4;
      end = bottom - vh * 0.6;
      if (end < start) start = end = (top + bottom) / 2 - vh / 2;
    }
    holds.push({ id, start: clamp(start), end: clamp(end) });
  }

  // Beats must not overlap: where two would, they meet halfway.
  for (let i = 1; i < holds.length; i++) {
    const previous = holds[i - 1]!;
    const current = holds[i]!;
    if (current.start < previous.end) {
      const middle = (current.start + previous.end) / 2;
      previous.end = Math.max(previous.start, middle);
      current.start = Math.min(current.end, middle);
      if (current.start < previous.end) current.start = previous.end;
      if (current.end < current.start) current.end = current.start;
    }
  }
  return holds;
}

/** The story position for a scroll offset. Piecewise linear, monotonic, deterministic. */
export function storyAt(holds: readonly Hold[], scroll: number): number {
  if (holds.length === 0) return 0;
  for (let i = 0; i < holds.length; i++) {
    const hold = holds[i]!;
    if (scroll < hold.start) {
      if (i === 0) return 0;
      const previous = holds[i - 1]!;
      const span = hold.start - previous.end;
      return span <= 0 ? i : i - 1 + (scroll - previous.end) / span;
    }
    if (scroll <= hold.end) return i;
  }
  return holds.length - 1;
}

class StoryEngine {
  private holds: Hold[] = [];
  private listeners = new Set<Listener>();
  private users = 0;
  private frame = 0;
  private stopListening: (() => void) | null = null;

  /** Where the scroll position says the story is. The scene eases toward it. */
  target = 0;

  /** Beat ids in page order. */
  get beats(): string[] {
    return this.holds.map((hold) => hold.id);
  }

  /** Whole page scrolled, from 0 to 1. Drives the navigation's progress line. */
  progress = 0;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Measure the beats again, e.g. after content above them changed height. */
  refresh = () => {
    this.holds = measure();
    this.update();
  };

  private lastScroll = -1;

  /**
   * Reads the scroll position now, if it moved. The 3D camera calls this every
   * frame, after smooth scrolling has stepped, so it never trails the page by
   * a frame waiting for the scroll event.
   */
  syncNow = () => {
    if (scrollPosition() !== this.lastScroll) this.update();
  };

  private update = () => {
    this.frame = 0;
    // Exact while Lenis glides, not rounded to whole pixels (see scrollPosition).
    const scroll = scrollPosition();
    this.lastScroll = scroll;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    this.target = storyAt(this.holds, scroll);
    this.progress = max > 0 ? Math.min(1, Math.max(0, scroll / max)) : 0;
    for (const listener of this.listeners) listener();
  };

  private schedule = () => {
    if (!this.frame) this.frame = requestAnimationFrame(this.update);
  };

  /** Start listening. Reference-counted: the last caller to stop detaches the listeners. */
  start(): () => void {
    this.users += 1;
    if (this.users === 1) {
      let refreshTimer = 0;
      const refreshSoon = () => {
        window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(this.refresh, 80);
      };
      const observer = new ResizeObserver(refreshSoon);
      observer.observe(document.body);
      window.addEventListener("scroll", this.schedule, { passive: true });
      window.addEventListener("resize", refreshSoon);
      // Web fonts change line lengths, and so the height of every section.
      document.fonts?.ready.then(refreshSoon).catch(() => {});
      this.refresh();
      this.stopListening = () => {
        observer.disconnect();
        window.removeEventListener("scroll", this.schedule);
        window.removeEventListener("resize", refreshSoon);
        window.clearTimeout(refreshTimer);
        cancelAnimationFrame(this.frame);
        this.frame = 0;
      };
    }
    let stopped = false;
    return () => {
      if (stopped) return;
      stopped = true;
      this.users -= 1;
      if (this.users === 0) {
        this.stopListening?.();
        this.stopListening = null;
      }
    };
  }
}

export const story = new StoryEngine();

/**
 * Small shared signals from the page to the scene, such as which skill group
 * the visitor is pointing at.
 */
class SceneSignals {
  private listeners = new Set<Listener>();
  skillFocus: number | null = null;

  setSkillFocus(index: number | null) {
    if (this.skillFocus === index) return;
    this.skillFocus = index;
    for (const listener of this.listeners) listener();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

export const sceneSignals = new SceneSignals();

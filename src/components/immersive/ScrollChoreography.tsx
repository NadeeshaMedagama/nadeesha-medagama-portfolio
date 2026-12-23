"use client";

import { useEffect } from "react";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { onLenis } from "@/lib/smoothScroll";

/**
 * The page's own motion in the immersive view, with GSAP ScrollTrigger. The
 * camera is choreographed separately (scene/CameraRig.tsx); this file moves
 * the HTML:
 *
 * - The opening: while the hero is pinned, its text drifts away as the
 *   closing line appears (scrubbed to the scroll).
 * - Chapter titles: the words rise in one after another as a chapter arrives,
 *   and the kicker's amber rule draws itself (scrubbed).
 * - Panels: each rises into place as it enters, and sinks back if the visitor
 *   scrolls up past it.
 * - The finale: an amber sweep crosses the screen above the invitation.
 *
 * Everything is visible without this file: GSAP only adds the hidden starting
 * states, at run time, in the immersive view, without reduced motion. Content
 * reached by keyboard is revealed at once. Loaded on demand, so GSAP is not
 * in the page's first download.
 */
/** Whether this visit's #section jump has been seen to (see below). */
let hashHandled = false;

export function ScrollChoreography() {
  const mode = useExperienceMode();
  const reduced = useReducedMotion();

  useEffect(() => {
    if (mode !== "immersive" || reduced) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);

      // With smooth scrolling the scroll already glides: scrub tightly instead
      // of smoothing twice. Native (touch) scrolling gets a little catch-up.
      // (Mouse and trackpad devices get smooth scrolling; see SmoothScroll.tsx.)
      const scrub = window.matchMedia("(hover: hover) and (pointer: fine)").matches ? true : 0.4;

      const context = gsap.context(() => {
        // The opening (its entrance is CSS: see hero-in in globals.css).
        gsap
          .timeline({
            scrollTrigger: { trigger: "#home", start: "top top", end: "bottom bottom", scrub },
          })
          .to("[data-hero-cue]", { autoAlpha: 0, duration: 0.1 }, 0)
          .to(
            "[data-hero-copy]",
            { y: "-14vh", autoAlpha: 0, duration: 0.4, ease: "power1.in" },
            0.12,
          )
          .fromTo(
            "[data-hero-statement]",
            { y: 40, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.25, ease: "power2.out" },
            0.55,
          )
          .to("[data-hero-statement]", { opacity: 0, y: -30, duration: 0.15 }, 0.9);

        // Chapter titles and their kicker rules.
        for (const title of gsap.utils.toArray<HTMLElement>("main [data-words]")) {
          gsap.fromTo(
            title.querySelectorAll("[data-word]"),
            { yPercent: 115 },
            {
              yPercent: 0,
              duration: 1,
              ease: "expo.out",
              stagger: 0.07,
              scrollTrigger: {
                trigger: title,
                start: "top 88%",
                toggleActions: "play none none reverse",
              },
            },
          );
        }
        for (const rule of gsap.utils.toArray<HTMLElement>("main [data-rule]")) {
          gsap.fromTo(
            rule,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: { trigger: rule, start: "top 92%", end: "top 62%", scrub: true },
            },
          );
        }

        // Panels.
        const panels = gsap.utils.toArray<HTMLElement>("main [data-reveal]");
        // Whatever holds keyboard focus is never hidden, now or on the way back up.
        const unfocused = (elements: Element[]) =>
          elements.filter((element) => !element.contains(document.activeElement));
        gsap.set(unfocused(panels), { opacity: 0, y: 48 });
        ScrollTrigger.batch(panels, {
          start: "top 90%",
          onEnter: (batch) => {
            // A jump down the page (a link to /#contact, Home/End) enters every
            // panel it passes in one batch: those are already above the screen,
            // so they appear at once instead of holding up the stagger of the
            // ones in view by seconds.
            const passed = batch.filter((panel) => panel.getBoundingClientRect().bottom <= 0);
            const arriving = batch.filter((panel) => !passed.includes(panel));
            if (passed.length > 0) gsap.set(passed, { opacity: 1, y: 0, overwrite: true });
            if (arriving.length === 0) return;
            gsap.to(arriving, {
              opacity: 1,
              y: 0,
              duration: 0.9,
              ease: "expo.out",
              stagger: 0.08,
              overwrite: true,
            });
          },
          onLeaveBack: (batch) =>
            gsap.to(unfocused(batch), {
              opacity: 0,
              y: 48,
              duration: 0.5,
              ease: "power2.in",
              overwrite: true,
            }),
        });

        // The finale's sweep.
        gsap.fromTo(
          "[data-sweep]",
          { scaleX: 0, opacity: 0 },
          {
            scaleX: 1,
            opacity: 1,
            ease: "power2.out",
            scrollTrigger: { trigger: "#contact", start: "top 85%", end: "top 30%", scrub },
          },
        );
      });

      // ScrollTrigger measures the page by moving its scroll position, which
      // cancels the browser's smooth jump to a #section in the address. Finish
      // that jump, once per visit, so links to a chapter still land on it.
      if (!hashHandled) {
        hashHandled = true;
        const id = decodeURIComponent(window.location.hash.slice(1));
        const target = id ? document.getElementById(id) : null;
        if (target) {
          ScrollTrigger.refresh();
          target.scrollIntoView({ block: "start", behavior: "instant" });
        }
      }

      // Keyboard focus never lands on something still hidden.
      const onFocus = (event: FocusEvent) => {
        const target = event.target as HTMLElement;
        if (target.closest("[data-hero-copy]") && window.scrollY > 0) {
          window.scrollTo({ top: 0, behavior: "instant" });
          return;
        }
        const panel = target.closest<HTMLElement>("[data-reveal]");
        if (panel && Number(getComputedStyle(panel).opacity) < 1) {
          gsap.to(panel, { opacity: 1, y: 0, duration: 0.2, overwrite: true });
        }
      };
      document.addEventListener("focusin", onFocus);

      // Fonts and images change heights after start-up.
      const refresh = () => ScrollTrigger.refresh();
      document.fonts?.ready.then(refresh).catch(() => {});
      window.addEventListener("load", refresh);

      // Smooth scrolling tells ScrollTrigger the moment it moves, in the same frame.
      let detachLenis = () => {};
      const stopWatching = onLenis((lenis) => {
        detachLenis();
        if (!lenis) return;
        lenis.on("scroll", ScrollTrigger.update);
        detachLenis = () => lenis.off("scroll", ScrollTrigger.update);
      });

      cleanup = () => {
        stopWatching();
        detachLenis();
        document.removeEventListener("focusin", onFocus);
        window.removeEventListener("load", refresh);
        context.revert();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [mode, reduced]);

  return null;
}

import { useLayoutEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Scroll motion for the landing. Everything runs inside a reduced-motion check and is undone on unmount,
 * so with motion off (or no matchMedia, as in tests) the page is simply static and fully visible.
 */
export function useLandingMotion(root: RefObject<HTMLElement | null>, key: string) {
  useLayoutEffect(() => {
    if (!root.current || typeof window.matchMedia !== "function") return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ motion: "(prefers-reduced-motion: no-preference)", wide: "(min-width: 960px)" }, context => {
        const { motion, wide } = context.conditions as { motion: boolean; wide: boolean };
        if (!motion) return;

        // Hero: copy rises in, the laptop tilts up into place, the cards pop around it.
        gsap.from("[data-in]", { y: 30, opacity: 0, duration: 0.9, stagger: 0.08, ease: "power3.out" });
        gsap.from(".al-laptop", { rotateX: 24, y: 70, opacity: 0, duration: 1.3, ease: "power3.out", delay: 0.1 });
        gsap.from(".al-float", { scale: 0.75, opacity: 0, duration: 0.7, stagger: 0.12, delay: 0.7, ease: "back.out(1.7)" });
        gsap.from(".al-stats > div, .al-stages > div, .al-bars i, .al-progress", { opacity: 0, y: 10, duration: 0.5, stagger: 0.04, delay: 0.8 });

        // Leaving the hero: the laptop leans back and the cards drift at their own speeds.
        if (wide) {
          gsap.to(".al-laptop", { rotateX: 10, scale: 0.94, ease: "none", scrollTrigger: { trigger: ".al-hero", start: "top top", end: "bottom top", scrub: true } });
          gsap.utils.toArray<HTMLElement>(".al-float").forEach((card, i) => {
            gsap.to(card, { y: -60 - i * 35, ease: "none", scrollTrigger: { trigger: ".al-hero", start: "top top", end: "bottom top", scrub: true } });
          });
        }

        // Sections reveal as they come in.
        gsap.set("[data-reveal]", { y: 36, opacity: 0 });
        ScrollTrigger.batch("[data-reveal]", {
          start: "top 88%", once: true,
          onEnter: elements => gsap.to(elements, { y: 0, opacity: 1, duration: 0.8, stagger: 0.07, ease: "power3.out", overwrite: true }),
        });

        // How it works: the line draws across the four steps as you scroll.
        gsap.fromTo(".al-steps-line i", { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: ".al-steps", start: "top 75%", end: "bottom 65%", scrub: true } });

        // Lio's chat plays like a real conversation.
        gsap.from(".al-chat p", { y: 18, opacity: 0, scale: 0.96, duration: 0.5, stagger: 0.55, ease: "power2.out", scrollTrigger: { trigger: ".al-chat", start: "top 78%" } });
        gsap.from(".al-lio-mascot", { y: 30, rotate: -8, opacity: 0, duration: 1, ease: "elastic.out(1, 0.6)", scrollTrigger: { trigger: ".al-lio", start: "top 70%" } });
      });
    }, root);
    // Pinned sections change the page height once fonts and plans load.
    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 600);
    return () => { window.clearTimeout(refresh); ctx.revert(); };
  }, [root, key]);
}

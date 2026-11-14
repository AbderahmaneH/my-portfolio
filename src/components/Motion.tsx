"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* One choreography per page, keyed off data-m attributes so the markup stays
   server-rendered and fully readable without JavaScript. */
export default function Motion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-m='chars']").forEach((el) => {
        gsap.from(el.querySelectorAll(".char"), {
          yPercent: 100,
          rotate: 4,
          opacity: 0,
          filter: "blur(8px)",
          duration: 1.4,
          ease: "expo.out",
          stagger: 0.024,
          clearProps: "filter",
          scrollTrigger: { trigger: el, start: "top 88%" },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-m='rise']").forEach((el) => {
        gsap.from(el, { y: 50, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" } });
      });

      gsap.utils.toArray<HTMLElement>("[data-m='stagger']").forEach((el) => {
        gsap.from(el.children, {
          y: 34,
          opacity: 0,
          duration: 1,
          ease: "expo.out",
          stagger: 0.07,
          scrollTrigger: { trigger: el, start: "top 88%" },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-m='clip']").forEach((el) => {
        const img = el.querySelector("img");
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 88%" } });
        tl.fromTo(el, { clipPath: "inset(14% 8% 14% 8% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 18px)", duration: 1.5, ease: "expo.out" });
        if (img) tl.fromTo(img, { scale: 1.22 }, { scale: 1, duration: 1.8, ease: "expo.out" }, 0);
      });

      gsap.utils.toArray<HTMLElement>("[data-m='grow']").forEach((el) => {
        gsap.fromTo(
          el,
          { scale: 0.86, borderRadius: 48, opacity: 0.6 },
          { scale: 1, borderRadius: 22, opacity: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 95%", end: "top 25%", scrub: 0.6 } },
        );
      });

      gsap.utils.toArray<HTMLElement>("[data-m='parallax']").forEach((el) => {
        gsap.fromTo(el, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
      });

      // a sentence that lights up word by word as it is read
      gsap.utils.toArray<HTMLElement>("[data-m='read']").forEach((el) => {
        gsap.fromTo(el.querySelectorAll(".w"), { opacity: 0.16 }, { opacity: 1, ease: "none", stagger: 0.08, scrollTrigger: { trigger: el, start: "top 84%", end: "top 42%", scrub: 0.5 } });
      });

      // counters roll up from zero the first time they are seen
      gsap.utils.toArray<HTMLElement>("[data-m='roll']").forEach((el) => {
        el.classList.add("is-armed");
        ScrollTrigger.create({ trigger: el, start: "top 86%", once: true, onEnter: () => el.classList.add("is-in") });
      });

      // timeline nodes light up as the reader reaches them
      gsap.utils.toArray<HTMLElement>("[data-m='node']").forEach((el) => {
        ScrollTrigger.create({ trigger: el, start: "top 62%", onEnter: () => el.classList.add("is-on"), onLeaveBack: () => el.classList.remove("is-on") });
      });

      gsap.utils.toArray<HTMLElement>("[data-m='line']").forEach((el) => {
        gsap.fromTo(el, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top 70%", end: "bottom 60%", scrub: true } });
      });
    });

    // primary buttons lean toward the pointer
    const off: (() => void)[] = [];
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches)
      document.querySelectorAll<HTMLElement>("[data-magnet]").forEach((el) => {
        const x = gsap.quickTo(el, "x", { duration: 0.7, ease: "expo.out" });
        const y = gsap.quickTo(el, "y", { duration: 0.7, ease: "expo.out" });
        const move = (e: PointerEvent) => {
          const b = el.getBoundingClientRect();
          x((e.clientX - b.left - b.width / 2) * 0.28);
          y((e.clientY - b.top - b.height / 2) * 0.36);
        };
        const leave = () => {
          x(0);
          y(0);
        };
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerleave", leave);
        off.push(() => {
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerleave", leave);
          gsap.set(el, { clearProps: "transform" });
        });
      });

    // late images change the page height; keep the triggers honest
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    const id = window.setTimeout(refresh, 600);
    return () => {
      window.removeEventListener("load", refresh);
      clearTimeout(id);
      off.forEach((f) => f());
      ctx.revert();
      document.querySelectorAll("[data-m='roll']").forEach((el) => el.classList.remove("is-armed", "is-in"));
    };
  }, []);

  return null;
}

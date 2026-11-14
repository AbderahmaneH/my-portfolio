"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DUR, EASE, ENTER, STAGGER, TRAVEL } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

/* One choreography per page, keyed off data-m attributes so the markup stays
   server-rendered and fully readable without JavaScript. Everything here uses the
   shared easing and durations (src/lib/motion.ts) and moves only transform, opacity
   and clip-path. Scrubbed tweens are linear on purpose: the scroll is their easing. */
export default function Motion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      // headings: each word rises out of its own mask, one after the other
      gsap.utils.toArray<HTMLElement>("[data-m='chars']").forEach((el) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: ENTER.text } });
        el.querySelectorAll<HTMLElement>(".word").forEach((word, i) => {
          tl.from(word.querySelectorAll(".char"), { yPercent: TRAVEL.mask, duration: DUR.reveal, ease: EASE.out }, i * STAGGER.word);
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-m='rise']").forEach((el) => {
        gsap.from(el, { y: TRAVEL.rise, opacity: 0, duration: DUR.reveal, ease: EASE.out, scrollTrigger: { trigger: el, start: ENTER.block } });
      });

      gsap.utils.toArray<HTMLElement>("[data-m='stagger']").forEach((el) => {
        gsap.from(el.children, { y: TRAVEL.rise, opacity: 0, duration: DUR.reveal, ease: EASE.out, stagger: STAGGER.item, scrollTrigger: { trigger: el, start: ENTER.text } });
      });

      // a figure opening out of a slightly smaller frame
      gsap.utils.toArray<HTMLElement>("[data-m='clip']").forEach((el) => {
        const img = el.querySelector("img");
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: ENTER.text } });
        tl.fromTo(el, { clipPath: "inset(12% 7% 12% 7% round 24px)" }, { clipPath: "inset(0% 0% 0% 0% round 18px)", duration: DUR.revealLong, ease: EASE.out });
        if (img) tl.fromTo(img, { scale: 1.16 }, { scale: 1, duration: DUR.revealLong, ease: EASE.out }, 0);
      });

      // a picture uncovered from the top, settling as it appears
      gsap.utils.toArray<HTMLElement>("[data-m='mask']").forEach((el) => {
        const img = el.querySelector("img");
        const radius = getComputedStyle(el).borderTopLeftRadius || "0px";
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: ENTER.text } });
        tl.fromTo(el, { clipPath: `inset(0% 0% 100% 0% round ${radius})` }, { clipPath: `inset(0% 0% 0% 0% round ${radius})`, duration: DUR.revealLong, ease: EASE.out, clearProps: "clipPath" });
        if (img) tl.fromTo(img, { scale: 1.16, yPercent: -5 }, { scale: 1, yPercent: 0, duration: DUR.revealLong, ease: EASE.out }, 0);
      });

      // a cover that grows to full size as it is scrolled into place
      gsap.utils.toArray<HTMLElement>("[data-m='grow']").forEach((el) => {
        gsap.fromTo(el, { scale: 0.88, opacity: 0.6 }, { scale: 1, opacity: 1, ease: "none", scrollTrigger: { trigger: el, start: "top 95%", end: "top 25%", scrub: 0.6 } });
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

    // late images change the page height; keep the triggers honest
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    const id = window.setTimeout(refresh, 600);
    return () => {
      window.removeEventListener("load", refresh);
      clearTimeout(id);
      ctx.revert();
      document.querySelectorAll("[data-m='roll']").forEach((el) => el.classList.remove("is-armed", "is-in"));
    };
  }, []);

  return null;
}

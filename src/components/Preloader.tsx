"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { EASE, INTRO } from "@/lib/motion";
import { introTimeLeft } from "@/lib/intro";
import { PERSON } from "@/content/site";

declare global {
  interface Window {
    __introDone?: boolean;
  }
}

export type IntroDetail = { skipped: boolean };

/* The intro. The Arabic name is drawn (a CSS animation, so it starts with the first
   paint, before any script), then the overlay and the ink fade while the particle
   field, which has formed the same name in the same place underneath, carries the
   points off into the hero. 2.5 s at most from the first stroke to a settled page.

   The overlay also lifts by itself, in CSS, 1.3 s after the first paint (INTRO.deadline),
   so a slow connection cannot hold the page hostage: if this script arrives after that,
   it does nothing.

   A click, a key or a scroll skips it. A visitor who has seen it this session gets a
   blink (the `intro-seen` class is set by the inline script in the layout). With
   reduced motion there is no overlay at all. Fires `intro:done`. */
export default function Preloader() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const html = document.documentElement;
    const announce = (skipped: boolean) => {
      window.__introDone = true;
      window.dispatchEvent(new CustomEvent<IntroDetail>("intro:done", { detail: { skipped } }));
    };
    if (!el) return;
    if (window.__introDone) {
      el.style.display = "none";
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.display = "none";
      announce(true);
      return;
    }
    const seen = html.classList.contains("intro-seen");
    const left = introTimeLeft();
    if (left <= 0) {
      // the CSS has already begun lifting the overlay: the page is being read, leave it be
      announce(true);
      const id = window.setTimeout(() => (el.style.display = "none"), INTRO.handoff * 1000 + 100);
      return () => window.clearTimeout(id);
    }
    html.classList.add("is-loading");

    let gone = false;
    let fade: gsap.core.Tween | undefined;
    const timers: number[] = [];
    const skipEvents = ["pointerdown", "keydown", "wheel", "touchmove"] as const;
    const skip = () => leave(true);
    const unlisten = () => skipEvents.forEach((n) => window.removeEventListener(n, skip));

    function leave(skipped: boolean) {
      if (gone) return;
      gone = true;
      unlisten();
      timers.forEach((t) => window.clearTimeout(t));
      html.classList.remove("is-loading");
      el!.style.pointerEvents = "none";
      announce(skipped);
      fade = gsap.to(el, {
        opacity: 0,
        duration: skipped ? INTRO.seenFade : INTRO.handoff,
        ease: EASE.out,
        onComplete: () => {
          el!.style.display = "none";
        },
      });
    }

    // whatever happens below, go when the CSS would
    timers.push(window.setTimeout(() => leave(false), left));
    if (seen) {
      // a blink: one frame of the page colour, then the hero
      timers.push(window.setTimeout(() => leave(true), Math.min(60, left)));
    } else {
      skipEvents.forEach((n) => window.addEventListener(n, skip, { passive: true }));
      // go when the name has been drawn and the particles are ready to take it,
      // or when the field has had long enough
      const fill = el.querySelector<HTMLElement>(".pre__fill");
      const drawn = fill?.getAnimations?.()[0]?.finished.catch(() => {}) ?? new Promise((res) => timers.push(window.setTimeout(res, INTRO.draw * 1000)));
      const field = new Promise<void>((res) => {
        if (window.__fieldReady) return res();
        window.addEventListener("latent:ready", () => res(), { once: true });
        timers.push(window.setTimeout(res, INTRO.fieldCap * 1000));
      });
      Promise.all([drawn, field]).then(() => {
        if (!gone) timers.push(window.setTimeout(() => leave(false), INTRO.hold * 1000));
      });
    }

    return () => {
      // (React runs effects twice in development: leave everything as it was found)
      unlisten();
      timers.forEach((t) => window.clearTimeout(t));
      html.classList.remove("is-loading");
      if (!gone) return;
      fade?.kill();
    };
  }, []);

  return (
    <div ref={root} className="pre" aria-hidden="true">
      <span className="pre__name" lang="ar" dir="rtl">
        <span className="pre__ghost">{PERSON.fullAr}</span>
        <span className="pre__fill">{PERSON.fullAr}</span>
      </span>
    </div>
  );
}

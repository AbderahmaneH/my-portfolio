"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { PERSON } from "@/content/site";

declare global {
  interface Window {
    __introDone?: boolean;
  }
}

/* A quiet moment while the field builds: the name, a hairline, a number.
   Full length on the first visit of a session, a blink after that. Fires intro:done. */
export default function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const done = () => {
      window.__introDone = true;
      window.dispatchEvent(new Event("intro:done"));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.current?.remove();
      done();
      return;
    }
    let seen = false;
    try {
      seen = sessionStorage.getItem("seen-intro") === "1";
      sessionStorage.setItem("seen-intro", "1");
    } catch {}
    document.documentElement.classList.add("is-loading");

    let ready = false;
    const onReady = () => (ready = true);
    window.addEventListener("latent:ready", onReady);
    const minT = seen ? 0.45 : 1.5;
    const maxT = 3.5;
    const t0 = performance.now();
    const state = { p: 0 };
    let raf = 0;
    let leaving = false;

    const leave = () => {
      leaving = true;
      document.documentElement.classList.remove("is-loading");
      gsap
        .timeline({ onComplete: () => root.current?.remove() })
        .to(".pre__inner", { y: -16, opacity: 0, duration: 0.7, ease: "power2.in" })
        .to(root.current, { clipPath: "inset(0% 0% 100% 0%)", duration: 1.2, ease: "expo.inOut" }, "-=0.2")
        .add(done, "-=0.7");
    };

    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      const goal = ready || t > maxT ? 1 : Math.min(0.92, t / minT);
      state.p += (Math.min(goal, t / minT) - state.p) * 0.1;
      const p = Math.min(1, state.p);
      setPct(Math.round(p * 100));
      if (p > 0.995 && !leaving) return leave();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("latent:ready", onReady);
      document.documentElement.classList.remove("is-loading");
    };
  }, []);

  return (
    <div ref={root} className="pre" aria-hidden="true">
      <div className="pre__inner">
        <span className="pre__name" lang="ar" dir="rtl">
          <span className="pre__ghost">{PERSON.fullAr}</span>
          <span className="pre__fill" style={{ clipPath: `inset(0 0 0 ${100 - pct}%)` }}>
            {PERSON.fullAr}
          </span>
        </span>
        <div className="pre__bar">
          <i style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <span className="pre__meta">settling the points · {String(pct).padStart(3, "0")}</span>
      </div>
    </div>
  );
}

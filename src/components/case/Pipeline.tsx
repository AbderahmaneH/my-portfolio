"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Step } from "@/content/site";

gsap.registerPlugin(ScrollTrigger);

/* The project's pipeline as a signal travelling through its stages: the wire fills
   with the scroll and each stage lights up as the signal reaches it. */
export default function Pipeline({ steps }: { steps: Step[] }) {
  const root = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = root.current!;
    const items = Array.from(el.querySelectorAll<HTMLElement>(".pipe__step"));
    const set = (p: number) => {
      el.style.setProperty("--p", String(p));
      items.forEach((it, i) => it.toggleAttribute("data-on", p >= (i / Math.max(1, items.length - 1)) * 0.98 - 0.001));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set(1);
      return;
    }
    set(0);
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top 75%",
      end: "bottom 45%",
      scrub: 0.6,
      onUpdate: (s) => set(s.progress),
    });
    return () => st.kill();
  }, []);

  return (
    <ol ref={root} className="pipe" style={{ "--n": steps.length } as CSSProperties}>
      <span className="pipe__wire" aria-hidden="true">
        <i />
      </span>
      {steps.map((s, i) => (
        <li key={s.title} className="pipe__step">
          <span className="pipe__node" aria-hidden="true">
            {String(i + 1).padStart(2, "0")}
          </span>
          <h3>{s.title}</h3>
          <p>{s.text}</p>
        </li>
      ))}
    </ol>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { PERSON } from "@/content/site";

/* The name, very large, at the foot of every page. A soft spotlight follows the
   pointer and lights the letters it passes; on touch it drifts on its own. */
export default function BigName() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!fine) {
      el.classList.add("bigname--auto");
      return;
    }
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      el.style.setProperty("--x", `${e.clientX - b.left}px`);
      el.style.setProperty("--y", `${e.clientY - b.top}px`);
    };
    el.addEventListener("pointermove", move);
    return () => el.removeEventListener("pointermove", move);
  }, []);

  return (
    <div ref={root} className="bigname" aria-hidden="true">
      <span className="bigname__latin">{PERSON.last}</span>
      <span className="bigname__ar" lang="ar" dir="rtl">
        {PERSON.lastAr}
      </span>
    </div>
  );
}

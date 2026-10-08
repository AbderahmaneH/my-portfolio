"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";

/* A dot that tracks the pointer exactly, a ring that follows with some lag and grows
   into a label over anything marked data-cursor. [data-magnetic] elements lean toward it.
   Fine pointers only. */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    // a new page: drop any label left over from the link that was clicked
    ring.current?.classList.remove("is-hover", "is-label");
  }, [pathname]);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const d = dot.current!;
    const r = ring.current!;
    const lab = label.current!;
    document.documentElement.classList.add("has-cursor", "cursor-out");
    const dx = gsap.quickTo(d, "x", { duration: 0.08, ease: "power3" });
    const dy = gsap.quickTo(d, "y", { duration: 0.08, ease: "power3" });
    const rx = gsap.quickTo(r, "x", { duration: 0.45, ease: "power3" });
    const ry = gsap.quickTo(r, "y", { duration: 0.45, ease: "power3" });
    let mag: HTMLElement | null = null;
    // the field can ask for a label over things that aren't DOM elements (the name)
    let forced: string | null = null;
    const onForce = (e: Event) => {
      forced = (e as CustomEvent<string | null>).detail;
      if (!forced) r.classList.remove("is-hover", "is-label");
    };
    window.addEventListener("cursor:label", onForce);

    const onMove = (e: PointerEvent) => {
      dx(e.clientX);
      dy(e.clientY);
      rx(e.clientX);
      ry(e.clientY);
      document.documentElement.classList.remove("cursor-out");
      const t = e.target as HTMLElement;
      const hit = t.closest<HTMLElement>("a, button, [data-cursor]");
      const text = hit?.dataset.cursor ?? (hit ? "" : forced ?? "");
      r.classList.toggle("is-hover", !!hit || !!forced);
      r.classList.toggle("is-label", !!text);
      if (text && lab.textContent !== text) lab.textContent = text;

      const m = t.closest<HTMLElement>("[data-magnetic]");
      if (m !== mag && mag) gsap.to(mag, { x: 0, y: 0, duration: 0.7, ease: "elastic.out(1, 0.4)" });
      mag = m;
      if (m) {
        const b = m.getBoundingClientRect();
        const s = Number(m.dataset.magnetic) || 0.3;
        gsap.to(m, { x: (e.clientX - b.left - b.width / 2) * s, y: (e.clientY - b.top - b.height / 2) * s, duration: 0.4, ease: "power3" });
      }
    };
    const onLeave = () => document.documentElement.classList.add("cursor-out");
    const onDown = () => r.classList.add("is-down");
    const onUp = () => r.classList.remove("is-down");
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("cursor:label", onForce);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden="true">
        <span ref={label} />
      </div>
      <div ref={dot} className="cursor-dot" aria-hidden="true" />
    </>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { CURSOR, DRIFT, DUR, EASE, MAGNET } from "@/lib/motion";

/* Everything that answers a mouse: the cursor companion, the magnetic buttons and the
   headline that leans toward the pointer.
   One component, mounted once in the layout, so it works on every page.

   The cursor is a small dot that travels just behind the pointer. Over anything
   clickable it swells a little; over a project card it grows into a disc that says
   "View". The real cursor is never hidden: the dot keeps it company. (Set
   CURSOR.replaceNative to true to hide the system cursor instead; the dot then sits
   exactly on the pointer. The system cursor still comes back the moment the dot is
   not being drawn.)

   None of this exists on touch devices, or when the visitor asks for reduced motion. */

type State = "dot" | "link" | "view" | "none";

const VIEW = ".pcard__link, .next-case__link, [data-cursor='view']";
const TEXT = "input, textarea, select, [contenteditable='true']";
const LINK = "a, button, [role='tab'], summary, label";

const stateOf = (t: Element | null): State => {
  if (!t || !(t instanceof Element)) return "dot";
  if (t.closest(VIEW)) return "view";
  if (t.closest(TEXT)) return "none";
  if (t.closest(LINK)) return "link";
  return "dot";
};

export default function Pointer() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const html = document.documentElement;

    // --- the companion ---------------------------------------------------------
    const toX = gsap.quickTo(el, "x", { duration: CURSOR.follow, ease: EASE.out });
    const toY = gsap.quickTo(el, "y", { duration: CURSOR.follow, ease: EASE.out });
    let px = 0, py = 0;
    let state: State = "dot";
    let shown = false;
    const offset = () => (CURSOR.replaceNative ? [0, 0] : CURSOR.offset[state === "view" ? "view" : "dot"]);
    const place = (jump = false) => {
      const [ox, oy] = offset();
      if (jump) gsap.set(el, { x: px + ox, y: py + oy });
      toX(px + ox);
      toY(py + oy);
    };
    const setState = (s: State) => {
      if (s === state) return;
      state = s;
      el.dataset.state = s;
      place();
    };
    const show = () => {
      if (shown) return;
      shown = true;
      place(true);
      html.classList.add("has-cursor");
      if (CURSOR.replaceNative) html.classList.add("cursor-solo");
    };
    const hide = () => {
      if (!shown) return;
      shown = false;
      html.classList.remove("has-cursor", "cursor-solo");
    };

    // --- magnets: [data-magnet] leans toward the pointer while it is over it ------
    type Pull = { x: gsap.QuickToFunc; y: gsap.QuickToFunc };
    const pulls = new WeakMap<HTMLElement, Pull>();
    let held: HTMLElement | null = null;
    const release = () => {
      if (!held) return;
      const p = pulls.get(held);
      p?.x(0);
      p?.y(0);
      held = null;
    };
    const pull = (e: PointerEvent) => {
      const m = (e.target as Element | null)?.closest?.<HTMLElement>("[data-magnet]") ?? null;
      if (m !== held) release();
      if (!m) return;
      held = m;
      let p = pulls.get(m);
      if (!p) {
        p = { x: gsap.quickTo(m, "x", { duration: DUR.follow, ease: EASE.out }), y: gsap.quickTo(m, "y", { duration: DUR.follow, ease: EASE.out }) };
        pulls.set(m, p);
      }
      const b = m.getBoundingClientRect();
      p.x((e.clientX - b.left - b.width / 2) * MAGNET.x);
      p.y((e.clientY - b.top - b.height / 2) * MAGNET.y);
    };

    // --- drift: the lines of a [data-drift] headline lean toward the pointer --------
    type Line = { x: gsap.QuickToFunc; y: gsap.QuickToFunc };
    const lines = new WeakMap<HTMLElement, Line[]>();
    const drift = () => {
      const nx = (px / window.innerWidth - 0.5) * 2;
      const ny = (py / window.innerHeight - 0.5) * 2;
      document.querySelectorAll<HTMLElement>("[data-drift]").forEach((el) => {
        const b = el.getBoundingClientRect();
        const near = b.bottom > 0 && b.top < window.innerHeight;
        let set = lines.get(el);
        if (!set) {
          if (!near) return;
          set = [...el.querySelectorAll<HTMLElement>(".line")].map((line) => ({
            x: gsap.quickTo(line, "x", { duration: DRIFT.settle, ease: EASE.out }),
            y: gsap.quickTo(line, "y", { duration: DRIFT.settle, ease: EASE.out }),
          }));
          lines.set(el, set);
        }
        set.forEach((line, i) => {
          const k = near ? 1 + i * DRIFT.perLine : 0;
          line.x(nx * DRIFT.x * k);
          line.y(ny * DRIFT.y * k);
        });
      });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return hide();
      px = e.clientX;
      py = e.clientY;
      show();
      setState(stateOf(e.target as Element));
      place();
      pull(e);
      drift();
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return hide();
      el.classList.add("is-down");
    };
    const onUp = () => el.classList.remove("is-down");
    // the pointer left the window, or the tab lost focus: nothing to accompany
    const onOut = (e: MouseEvent) => {
      if (!e.relatedTarget) {
        hide();
        release();
      }
    };
    // the page can move under a still pointer: look again once the scroll settles
    let settle = 0;
    const onScroll = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        if (!shown) return;
        setState(stateOf(document.elementFromPoint(px, py)));
        if (held && !held.matches(":hover")) release();
      }, CURSOR.rescan * 1000);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("blur", hide);
    document.addEventListener("mouseout", onOut);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("blur", hide);
      document.removeEventListener("mouseout", onOut);
      window.clearTimeout(settle);
      release();
      hide();
    };
  }, []);

  return (
    <div ref={ref} className="cursor" data-state="dot" aria-hidden="true">
      <i className="cursor__dot" />
      <span className="cursor__label">View</span>
    </div>
  );
}

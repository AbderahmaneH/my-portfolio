"use client";

import { useEffect, useRef } from "react";

type Item = { label: string; group: number };

/* A sphere of tools you can spin: drag it, or let it turn on its own.
   Pure DOM + transforms, so the words stay crisp at any size. Decorative:
   the same skills are listed beside it for screen readers. */
export default function SkillSphere({ items }: { items: Item[] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const nodes = Array.from(el.querySelectorAll<HTMLElement>(".sph__item"));
    const n = nodes.length;
    const golden = Math.PI * (3 - Math.sqrt(5));
    const pts = nodes.map((_, i) => {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const t = golden * i;
      return [Math.cos(t) * r, y, Math.sin(t) * r] as const;
    });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let ax = -0.25;
    let ay = 0;
    let vx = 0;
    let vy = 0.0022;
    let dragging = false;
    let lx = 0;
    let ly = 0;
    let raf = 0;
    let visible = false;

    const draw = () => {
      const R = el.clientWidth * 0.43;
      const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
      for (let i = 0; i < n; i++) {
        const [x0, y0, z0] = pts[i];
        // spin around y, then tilt around x
        const x1 = x0 * cy + z0 * sy;
        const z1 = -x0 * sy + z0 * cy;
        const y2 = y0 * cx - z1 * sx;
        const z2 = y0 * sx + z1 * cx;
        const depth = (z2 + 1) / 2; // 0 back, 1 front
        const s = 0.62 + depth * 0.5;
        const node = nodes[i];
        node.style.transform = `translate3d(${(x1 * R).toFixed(1)}px, ${(y2 * R).toFixed(1)}px, 0) translate(-50%, -50%) scale(${s.toFixed(3)})`;
        node.style.opacity = (0.16 + depth * 0.84).toFixed(3);
        node.style.zIndex = String(Math.round(depth * 100));
        node.style.filter = depth < 0.35 ? `blur(${((0.35 - depth) * 4).toFixed(2)}px)` : "";
      }
    };

    const tick = () => {
      if (!dragging) {
        vx += (0 - vx) * 0.04;
        vy += (0.0022 - vy) * 0.03;
      }
      ax = Math.max(-1.1, Math.min(1.1, ax + vx));
      ay += vy;
      draw();
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    const down = (e: PointerEvent) => {
      dragging = true;
      lx = e.clientX;
      ly = e.clientY;
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-drag");
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      vy = (e.clientX - lx) * 0.0045;
      vx = -(e.clientY - ly) * 0.0035;
      lx = e.clientX;
      ly = e.clientY;
    };
    const up = (e: PointerEvent) => {
      dragging = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      el.classList.remove("is-drag");
    };

    draw();
    if (reduced) return;
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div ref={root} className="sphere" aria-hidden="true" data-cursor="Drag">
      <span className="sphere__ring" />
      <span className="sphere__ring sphere__ring--2" />
      {items.map((it) => (
        <span key={it.label} className={`sph__item sph__item--g${it.group}`}>
          {it.label}
        </span>
      ))}
    </div>
  );
}

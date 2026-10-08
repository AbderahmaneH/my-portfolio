"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";

const ROW_A = ["Offline-first apps", "Federated learning", "Remote sensing", "Row-level security", "Indoor positioning", "Arabic, French, English"];
const ROW_B = ["Flutter", "Supabase", "PostgreSQL", "PyTorch", "Flower", "XGBoost", "Earth Engine", "TypeScript", "Next.js"];

/* Two ribbons that drift in opposite directions and lean into the scroll. */
export default function Marquee() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rows = Array.from(root.current!.querySelectorAll<HTMLElement>(".marquee__row"));
    const pos = rows.map(() => 0);
    let vel = 0;
    let lastY = window.scrollY;
    const tick = (_t: number, dt: number) => {
      const y = window.scrollY;
      vel += (y - lastY - vel) * 0.1;
      lastY = y;
      rows.forEach((row, i) => {
        const dir = i % 2 ? 1 : -1;
        const half = row.scrollWidth / 2;
        pos[i] += dir * (0.022 * dt + Math.abs(vel) * 0.35);
        if (pos[i] <= -half) pos[i] += half;
        if (pos[i] > 0) pos[i] -= half;
        row.style.transform = `translate3d(${pos[i]}px,0,0) skewX(${Math.max(-6, Math.min(6, -vel * 0.2))}deg)`;
      });
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  const row = (items: string[], key: string) => (
    <div className={`marquee__row marquee__row--${key}`}>
      {[0, 1].map((k) => (
        <span key={k} className="marquee__set" aria-hidden={k === 1 || undefined}>
          {items.map((t) => (
            <span key={t} className="marquee__item">
              {t}
              <i aria-hidden="true">✦</i>
            </span>
          ))}
        </span>
      ))}
    </div>
  );

  return (
    <div ref={root} className="marquee" aria-label="What I work with">
      {row(ROW_A, "a")}
      {row(ROW_B, "b")}
    </div>
  );
}

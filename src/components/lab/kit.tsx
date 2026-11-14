"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { TLink } from "../Curtain";
import Icon from "../Icon";

/* Shared pieces for the lab: the frame every experiment sits in, a canvas loop that
   sleeps off-screen, and the colours the canvases borrow from the page theme. */

export type Palette = {
  fg: string;
  muted: string;
  dim: string;
  line: string;
  accent: string;
  accent2: string;
  accent3: string;
  surface: string;
  bg: string;
  light: boolean;
  mono: string;
  display: string;
};

export function readPalette(el: Element): Palette {
  const cs = getComputedStyle(el);
  const g = (n: string, f: string) => cs.getPropertyValue(n).trim() || f;
  return {
    fg: g("--fg", "#ebe9f5"),
    muted: g("--muted", "#a4a3c0"),
    dim: g("--dim", "#6f7193"),
    line: g("--line-2", "rgba(232,230,242,.15)"),
    accent: g("--accent", "#b9b0f0"),
    accent2: g("--accent-2", "#f3c3a3"),
    accent3: g("--accent-3", "#93cbe0"),
    surface: g("--surface", "#141933"),
    bg: g("--bg", "#0c0f1d"),
    light: document.documentElement.dataset.theme === "light",
    mono: `${g("--font-mono", "ui-monospace")}, ui-monospace, monospace`,
    display: `${g("--font-display", "Georgia")}, Georgia, serif`,
  };
}

export type Frame = { w: number; h: number; dt: number; t: number; pal: Palette };

/** A 2D canvas that fills its box, redraws every frame while on screen, and freezes
    (keeping its last picture) while paused. */
export function useCanvas(draw: (ctx: CanvasRenderingContext2D, f: Frame) => void, paused: boolean) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  const pausedRef = useRef(paused);
  const dirty = useRef(true);

  useEffect(() => {
    drawRef.current = draw;
  });
  useEffect(() => {
    pausedRef.current = paused;
    dirty.current = true;
  }, [paused]);

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let pal = readPalette(c);
    let visible = false;
    let t = 0;
    let last = performance.now();
    const size = () => {
      const r = c.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width;
      h = r.height;
      c.width = Math.max(1, Math.round(w * dpr));
      c.height = Math.max(1, Math.round(h * dpr));
      dirty.current = true;
    };
    const ro = new ResizeObserver(size);
    ro.observe(c);
    size();
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.05 });
    io.observe(c);
    const onTheme = () => {
      pal = readPalette(c);
      dirty.current = true;
    };
    window.addEventListener("themechange", onTheme);
    let raf = requestAnimationFrame(function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!visible || document.hidden || w < 2) return;
      const run = !pausedRef.current;
      if (!run && !dirty.current) return;
      if (run) t += dt;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      drawRef.current(ctx, { w, h, dt: run ? dt : 0, t, pal });
      dirty.current = false;
    });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("themechange", onTheme);
    };
  }, []);

  return { ref, redraw: () => (dirty.current = true) };
}

/** Experiments move on their own, so they start paused for readers who asked for less motion. */
export function usePaused() {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);
  return [paused, setPaused] as const;
}

export type DemoProps = { embedded?: boolean };

export function Demo({
  slug,
  from,
  claim,
  stage,
  children,
  embedded,
  paused,
  onPause,
}: {
  slug: string;
  from: string;
  claim: string;
  stage: ReactNode;
  children: ReactNode;
  embedded?: boolean;
  paused?: boolean;
  onPause?: (p: boolean) => void;
}) {
  return (
    <div className="demo">
      <div className="demo__stage">
        {stage}
        {onPause && (
          <button type="button" className="demo__pause" onClick={() => onPause(!paused)} aria-label={paused ? "Play the animation" : "Pause the animation"}>
            {paused ? "Play" : "Pause"}
          </button>
        )}
      </div>
      <div className="demo__side">
        {!embedded && <p className="demo__from">From {from}</p>}
        <h3 className="demo__claim">{claim}</h3>
        {children}
        {!embedded && (
          <TLink href={`/work/${slug}`} label={from} className="arrow-link demo__more">
            Read the case <Icon name="right" />
          </TLink>
        )}
      </div>
    </div>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="switch" onClick={() => onChange(!on)}>
      <span className="switch__track" aria-hidden="true">
        <i />
      </span>
      <span>{label}</span>
    </button>
  );
}

export function Readout({ items }: { items: { k: string; v: string; hot?: boolean }[] }) {
  return (
    <dl className="readout">
      {items.map((it) => (
        <div key={it.k} data-hot={it.hot || undefined}>
          <dt>{it.k}</dt>
          <dd>{it.v}</dd>
        </div>
      ))}
    </dl>
  );
}

export const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

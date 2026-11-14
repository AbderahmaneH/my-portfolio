"use client";

import { useRef, useState } from "react";
import { Demo, rounded, useCanvas, usePaused, type DemoProps } from "./kit";

/* A phone walks around eight rooms. Every GPS fix lands somewhere near it, often in the
   wrong room. Smoothing the fixes before deciding is what makes the answer usable, and
   the tally on the right is measured live against the phone's true position. */

const COLS = 4;
const ROWS = 2;
const RW = 24; // metres
const RH = 22;
const BW = COLS * RW;
const BH = ROWS * RH;
const MARGIN = 15;
const VW = BW + MARGIN * 2;
const VH = BH + MARGIN * 2;
const WINDOW = 260;

type P = { x: number; y: number };
const room = (p: P) => (p.x < 0 || p.x >= BW || p.y < 0 || p.y >= BH ? -1 : Math.floor(p.x / RW) + Math.floor(p.y / RH) * COLS);
const name = (r: number) => (r < 0 ? "Outside" : `Amphi ${r + 1}`);

type Sim = {
  p: P;
  est: P;
  fixes: (P & { age: number })[];
  since: number;
  raw: boolean[];
  fil: boolean[];
  pointer: P | null;
  pubAt: number;
  seed: number;
};

export default function Locator({ embedded }: DemoProps) {
  const [paused, setPaused] = usePaused();
  const [sigma, setSigma] = useState(8);
  const sigmaRef = useRef(sigma);
  sigmaRef.current = sigma;
  const [stat, setStat] = useState({ truth: 0, guess: 0, raw: 0, fil: 0, n: 0 });
  const sim = useRef<Sim>({ p: { x: BW / 2, y: BH / 2 }, est: { x: BW / 2, y: BH / 2 }, fixes: [], since: 0, raw: [], fil: [], pointer: null, pubAt: 0, seed: 77 });
  const view = useRef({ s: 1, ox: 0, oy: 0 });

  const { ref } = useCanvas((ctx, { w, h, dt, t, pal }) => {
    const s = sim.current;
    const sc = Math.min(w / VW, h / VH);
    const ox = (w - BW * sc) / 2;
    const oy = (h - BH * sc) / 2;
    view.current = { s: sc, ox, oy };
    const X = (x: number) => ox + x * sc;
    const Y = (y: number) => oy + y * sc;
    const rnd = () => {
      s.seed = (s.seed * 1664525 + 1013904223) >>> 0;
      return s.seed / 4294967296;
    };
    const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73;

    // --- the phone: follows the pointer, or wanders on its own ---
    const goal = s.pointer ?? { x: BW / 2 + Math.sin(t * 0.05) * (BW / 2 + 6), y: BH / 2 + Math.sin(t * 0.083 + 1.1) * (BH / 2 + 5) };
    s.p.x += (goal.x - s.p.x) * Math.min(1, dt * (s.pointer ? 7 : 2));
    s.p.y += (goal.y - s.p.y) * Math.min(1, dt * (s.pointer ? 7 : 2));

    // --- a GPS fix ten times a second, and the running estimate ---
    s.since += dt;
    s.fixes.forEach((f) => (f.age += dt));
    if (s.since > 0.1) {
      s.since = 0;
      const sg = sigmaRef.current;
      const fix = { x: s.p.x + gauss() * sg, y: s.p.y + gauss() * sg, age: 0 };
      s.fixes.push(fix);
      if (s.fixes.length > 46) s.fixes.shift();
      s.est.x += (fix.x - s.est.x) * 0.13;
      s.est.y += (fix.y - s.est.y) * 0.13;
      const truth = room(s.p);
      s.raw.push(room(fix) === truth);
      s.fil.push(room(s.est) === truth);
      if (s.raw.length > WINDOW) {
        s.raw.shift();
        s.fil.shift();
      }
    }
    const truth = room(s.p);
    const guess = room(s.est);
    if (t - s.pubAt > 0.25 && dt > 0) {
      s.pubAt = t;
      const pct = (a: boolean[]) => (a.length ? Math.round((a.filter(Boolean).length / a.length) * 100) : 0);
      setStat({ truth, guess, raw: pct(s.raw), fil: pct(s.fil), n: s.raw.length });
    }

    // --- draw ---
    ctx.font = `${Math.max(9, Math.round(sc * 2.6))}px ${pal.mono}`;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    for (let r = 0; r < COLS * ROWS; r++) {
      const x = X((r % COLS) * RW) + 3;
      const y = Y(Math.floor(r / COLS) * RH) + 3;
      const rw = RW * sc - 6;
      const rh = RH * sc - 6;
      rounded(ctx, x, y, rw, rh, 10);
      if (r === guess) {
        ctx.fillStyle = guess === truth ? pal.accent : pal.accent2;
        ctx.globalAlpha = 0.16;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = r === guess ? (guess === truth ? pal.accent : pal.accent2) : pal.line;
      ctx.lineWidth = r === guess ? 1.6 : 1;
      ctx.stroke();
      ctx.fillStyle = r === guess ? pal.fg : pal.dim;
      ctx.fillText(`A${r + 1}`, x + 9, y + 8);
    }
    ctx.fillStyle = pal.dim;
    ctx.fillText("OUTSIDE", X(-MARGIN) + 10, Y(-MARGIN) + 8);

    // raw fixes, fading with age
    ctx.fillStyle = pal.accent2;
    for (const f of s.fixes) {
      ctx.globalAlpha = Math.max(0, 0.8 - f.age * 0.18);
      ctx.beginPath();
      ctx.arc(X(f.x), Y(f.y), f.age < 0.12 ? 3.4 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // the filtered estimate
    const ex = X(s.est.x);
    const ey = Y(s.est.y);
    ctx.strokeStyle = pal.accent;
    ctx.fillStyle = pal.accent;
    ctx.globalAlpha = 0.14;
    ctx.beginPath();
    ctx.arc(ex, ey, sigmaRef.current * 0.3 * sc + 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(ex, ey, 7, 0, Math.PI * 2);
    ctx.stroke();

    // where the phone really is
    const px = X(s.p.x);
    const py = Y(s.p.y);
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.fillStyle = pal.fg;
    rounded(ctx, px - 5, py - 8, 10, 16, 3);
    ctx.fill();
  }, paused);

  const toWorld = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const v = view.current;
    return { x: (e.clientX - b.left - v.ox) / v.s, y: (e.clientY - b.top - v.oy) / v.s };
  };

  const right = stat.guess === stat.truth;
  return (
    <Demo
      slug="campus"
      from="Amphi Locator"
      claim="Noisy GPS in, the right room out."
      embedded={embedded}
      paused={paused}
      onPause={setPaused}
      stage={
        <canvas
          ref={ref}
          className="demo__canvas demo__canvas--touch"
          role="img"
          aria-label="A schematic of eight amphitheatres. Scattered GPS fixes surround a moving phone; a ring marks the filtered estimate."
          onPointerMove={(e) => (sim.current.pointer = toWorld(e))}
          onPointerDown={(e) => (sim.current.pointer = toWorld(e))}
          onPointerLeave={() => (sim.current.pointer = null)}
        />
      }
    >
      <p>
        Move your pointer over the plan: you are the phone. The apricot dots are raw GPS fixes, scattered around you. The ring is the estimate after smoothing, and the lit room is
        the model&rsquo;s answer.
      </p>
      <p className="demo__verdict" data-ok={right || undefined} aria-live="off">
        <span>Model says</span>
        <b>{name(stat.guess)}</b>
        <i>{right ? "correct" : `actually ${name(stat.truth).toLowerCase()}`}</i>
      </p>
      <label className="slider">
        <span>
          GPS noise <b>±{sigma} m</b>
        </span>
        <input type="range" min={2} max={14} step={1} value={sigma} onChange={(e) => setSigma(Number(e.target.value))} />
      </label>
      <div className="bars">
        <div>
          <span>Trusting a single fix</span>
          <b>{stat.raw}%</b>
          <i style={{ transform: `scaleX(${stat.raw / 100})` }} />
        </div>
        <div data-hot>
          <span>After filtering</span>
          <b>{stat.fil}%</b>
          <i style={{ transform: `scaleX(${stat.fil / 100})` }} />
        </div>
      </div>
      <p className="demo__fine">A schematic, not the real floor plan. Accuracy is measured live over the last {WINDOW / 10} seconds.</p>
    </Demo>
  );
}

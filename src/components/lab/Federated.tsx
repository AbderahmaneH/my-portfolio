"use client";

import { useEffect, useRef, useState } from "react";
import { Demo, Readout, Switch, ease, lerp, rounded, useCanvas, usePaused, type DemoProps } from "./kit";

/* A cartoon of federated training with only positive labels. Six devices each own one
   identity. Every round they pull their own embedding and features together, and the
   shared backbone drifts toward the trivial answer where everyone looks the same. The
   spreadout step on the server is what pushes identities apart again. */

const K = 6;
const TAU = Math.PI * 2;
const PHASES = ["Broadcast", "Train locally", "Return updates", "Aggregate"];
const DUR = [0.7, 0.95, 0.7, 0.95];
const DARK = ["#b9b0f0", "#f3c3a3", "#93cbe0", "#8fd3b6", "#e39bb4", "#e6d58a"];
const LIGHT = ["#5b4fc4", "#c7754e", "#3e7c93", "#3f8f6e", "#b0527a", "#96801f"];

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

type Sim = {
  e: number[];
  f: number[];
  e0: number[];
  f0: number[];
  eL: number[];
  fL: number[];
  sink: number;
  round: number;
  phase: number;
  pt: number;
  rng: () => number;
  noise: number[];
};

function makeSim(seed: number): Sim {
  let s = seed >>> 0;
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const base = rng() * TAU;
  const e: number[] = [];
  const f: number[] = [];
  for (let i = 0; i < K; i++) {
    e[i] = base + (i - (K - 1) / 2) * 0.1 + (rng() - 0.5) * 0.08;
    f[i] = e[i] + (rng() - 0.5) * 0.5;
  }
  // fixed offsets, so the accuracy read-out doesn't flicker between rounds
  const noise = Array.from({ length: 40 }, () => (rng() + rng() + rng() + rng() - 2) * 0.26);
  return { e, f, e0: [...e], f0: [...f], eL: [...e], fL: [...f], sink: base, round: 0, phase: 0, pt: 0, rng, noise };
}

function localStep(s: Sim) {
  s.fL = s.f.map((x, i) => x + 0.5 * wrap(s.e[i] - x));
  s.eL = s.e.map((x, i) => x + 0.2 * wrap(s.f[i] - x));
}

function aggregate(s: Sim, spread: boolean) {
  s.e0 = [...s.e];
  s.f0 = [...s.f];
  let sx = 0;
  let sy = 0;
  s.fL.forEach((a) => {
    sx += Math.cos(a);
    sy += Math.sin(a);
  });
  if (Math.hypot(sx, sy) / K > 0.15) s.sink = Math.atan2(sy, sx);
  const c = spread ? 0.04 : 0.3;
  s.f = s.fL.map((x) => x + c * wrap(s.sink - x) + (s.rng() - 0.5) * 0.04);
  let e = [...s.eL];
  if (spread) {
    const m = TAU / K;
    for (let it = 0; it < 4; it++) {
      const force = e.map((a, i) => {
        let F = 0;
        for (let j = 0; j < K; j++) {
          if (j === i) continue;
          const d = wrap(a - e[j]);
          if (Math.abs(d) < m) F += (d >= 0 ? 1 : -1) * (m - Math.abs(d));
        }
        return F;
      });
      e = e.map((a, i) => a + 0.3 * force[i]);
    }
  } else e = e.map((x) => x + 0.15 * wrap(s.sink - x));
  s.e = e;
}

function measure(s: Sim) {
  let min = 9;
  for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) min = Math.min(min, Math.abs(wrap(s.e[i] - s.e[j])));
  let ok = 0;
  for (let i = 0; i < K; i++)
    for (const g of s.noise) {
      const x = s.f[i] + g;
      let best = 0;
      let bd = 9;
      for (let j = 0; j < K; j++) {
        const d = Math.abs(wrap(x - s.e[j]));
        if (d < bd - 1e-9) {
          bd = d;
          best = j;
        }
      }
      if (best === i) ok++;
    }
  return { apart: Math.min(100, Math.round((min / (TAU / K)) * 100)), acc: Math.round((ok / (K * s.noise.length)) * 100) };
}

export default function Federated({ embedded }: DemoProps) {
  const [spread, setSpread] = useState(true);
  const [paused, setPaused] = usePaused();
  const sim = useRef<Sim | null>(null);
  const spreadRef = useRef(spread);
  const [stat, setStat] = useState({ round: 0, phase: 0, apart: 0, acc: 0 });

  const publish = () => {
    const s = sim.current!;
    setStat({ round: s.round, phase: s.phase, ...measure(s) });
  };
  const reset = () => {
    sim.current = makeSim((Math.random() * 1e9) | 0);
    publish();
    redraw();
  };

  useEffect(() => {
    sim.current = makeSim(20260);
    publish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    spreadRef.current = spread;
  }, [spread]);

  const { ref, redraw } = useCanvas((ctx, { w, h, dt, t, pal }) => {
    const s = sim.current;
    if (!s) return;
    // --- advance the round ---
    s.pt += dt;
    if (s.pt >= DUR[s.phase]) {
      s.pt = 0;
      if (s.phase === 1) localStep(s);
      if (s.phase === 3) s.round++;
      s.phase = (s.phase + 1) % 4;
      if (s.phase === 3) aggregate(s, spreadRef.current);
      publish();
    }
    const p = Math.min(1, s.pt / DUR[s.phase]);
    const k = ease(p);
    const hues = pal.light ? LIGHT : DARK;
    const cx = w / 2;
    const cy = h / 2;
    const m = Math.min(w, h);
    const R = m * 0.21;
    const rx = Math.min(w * 0.41, m * 0.74);
    const ry = h * 0.37;
    const pw = Math.max(24, Math.min(40, m * 0.085));
    const ph = pw * 1.4;

    const eNow = s.e.map((a, i) => (s.phase === 3 ? s.e0[i] + wrap(a - s.e0[i]) * k : a));
    const fNow = s.f.map((a, i) => (s.phase === 3 ? s.f0[i] + wrap(a - s.f0[i]) * k : a));

    for (let i = 0; i < K; i++) {
      const a = (i / K) * TAU - Math.PI / 2 + Math.PI / K;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const px = cx + dx * rx;
      const py = cy + dy * ry;
      const len = Math.hypot(px - cx, py - cy);
      const ux = (px - cx) / len;
      const uy = (py - cy) / len;
      const x0 = cx + ux * (R + 12);
      const y0 = cy + uy * (R + 12);
      const x1 = px - ux * (ph * 0.62);
      const y1 = py - uy * (ph * 0.62);

      // the link between server and device
      ctx.strokeStyle = pal.line;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.setLineDash([]);

      // what travels on it: the model going down, an update coming back
      if (s.phase === 0 || s.phase === 2) {
        const q = s.phase === 0 ? k : 1 - k;
        const x = lerp(x0, x1, q);
        const y = lerp(y0, y1, q);
        ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9 + 0.1;
        ctx.fillStyle = s.phase === 0 ? pal.accent : hues[i];
        ctx.beginPath();
        if (s.phase === 0) ctx.arc(x, y, 4, 0, TAU);
        else {
          ctx.moveTo(x, y - 5);
          ctx.lineTo(x + 5, y);
          ctx.lineTo(x, y + 5);
          ctx.lineTo(x - 5, y);
        }
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // the device, and the photos that never leave it
      const training = s.phase === 1;
      rounded(ctx, px - pw / 2, py - ph / 2, pw, ph, pw * 0.22);
      ctx.fillStyle = pal.surface;
      ctx.fill();
      ctx.strokeStyle = training ? hues[i] : pal.line;
      ctx.globalAlpha = training ? 0.55 + 0.45 * Math.sin(t * 9 + i) : 1;
      ctx.lineWidth = training ? 1.6 : 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
      const g = pw * 0.2;
      for (let n = 0; n < 6; n++) {
        const gx = px - g * 1.25 + (n % 2) * g * 1.5;
        const gy = py - g * 2 + Math.floor(n / 2) * g * 1.5;
        const lit = training && Math.floor(p * 6.99) === n;
        ctx.globalAlpha = lit ? 1 : 0.38 + 0.12 * ((n * 7 + i) % 3);
        ctx.fillStyle = hues[i];
        rounded(ctx, gx, gy, g, g, g * 0.3);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // the server: one ring, one point per identity
    if (s.phase === 3) {
      ctx.strokeStyle = pal.accent;
      ctx.globalAlpha = (1 - p) * 0.5;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 4 + p * 16, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.stroke();

    for (let i = 0; i < K; i++) {
      // features: where this identity's photos land in the shared space
      ctx.fillStyle = hues[i];
      for (let n = 0; n < 7; n++) {
        const a = fNow[i] + s.noise[(i * 7 + n) % s.noise.length] * 0.7;
        const r = R * (0.5 + ((n * 37 + i * 11) % 30) / 100);
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.8, 0, TAU);
        ctx.fill();
      }
      // its class embedding, on the ring
      const ex = cx + Math.cos(eNow[i]) * R;
      const ey = cy + Math.sin(eNow[i]) * R;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(ex, ey, 11, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(ex, ey, 5.5, 0, TAU);
      ctx.fill();
    }

    ctx.textAlign = "center";
    ctx.fillStyle = pal.fg;
    ctx.font = `italic 300 ${Math.round(R * 0.5)}px ${pal.display}`;
    ctx.textBaseline = "middle";
    ctx.fillText(String(s.round).padStart(2, "0"), cx, cy - R * 0.02);
    ctx.fillStyle = pal.dim;
    ctx.font = `${Math.max(9, Math.round(R * 0.11))}px ${pal.mono}`;
    ctx.fillText("ROUND", cx, cy + R * 0.34);
  }, paused);

  return (
    <Demo
      slug="federated"
      from="Private Faces"
      claim="Six phones train one model. No photo ever leaves a phone."
      embedded={embedded}
      paused={paused}
      onPause={setPaused}
      stage={
        <>
          <canvas ref={ref} className="demo__canvas" role="img" aria-label="Six devices around a server exchange model updates; coloured points on a ring show each identity's embedding." />
          <ol className="demo__phases" aria-hidden="true">
            {PHASES.map((n, i) => (
              <li key={n} data-on={stat.phase === i || undefined}>
                {n}
              </li>
            ))}
          </ol>
        </>
      }
    >
      <p>
        Each phone only ever sees its own face, so it can only learn &ldquo;this is me&rdquo;. Left alone, that drags every identity to the same point on the ring. The server&rsquo;s
        spreadout step pushes them apart again. Switch it off and watch the model forget who is who.
      </p>
      <div className="demo__controls">
        <Switch on={spread} onChange={setSpread} label="Spreadout regulariser" />
        <button type="button" className="chipbtn" onClick={reset}>
          Start over
        </button>
      </div>
      <Readout
        items={[
          { k: "Identities kept apart", v: `${stat.apart}%`, hot: stat.apart > 60 },
          { k: "Toy recognition accuracy", v: `${stat.acc}%`, hot: stat.acc > 80 },
          { k: "Photos sent to the server", v: "0" },
        ]}
      />
      <p className="demo__fine">A simplified model of the dynamics, computed live in your browser. The real system trains a FaceNet backbone with Flower.</p>
    </Demo>
  );
}

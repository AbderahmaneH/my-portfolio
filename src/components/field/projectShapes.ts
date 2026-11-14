/* One shape per project: what the points become while that project's card is on top of
   the stack. Each is drawn from a few weighted parts (lines, arcs, filled areas), so the
   density along a line is even and a shape stays legible at a few hundred pixels.
   All of them fit a unit circle, centred on the origin, facing the viewer, with a little
   real depth so the slow rocking of the field reads as three dimensions. */

import type { Rand } from "./shapes";

type V = [number, number, number];
type Part = { w: number; at: (r: Rand) => V };

const gauss = (r: Rand) => (r() + r() + r() + r() - 2) / 2;
const len = (a: V, b: V) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** A straight line. `w` defaults to its length, so lines of any size get the same density. */
const seg = (a: V, b: V, k = 1): Part => ({
  w: len(a, b) * k,
  at: (r) => {
    const t = r();
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  },
});
/** A run of lines through the given points. */
const path = (pts: V[], k = 1, closed = false): Part[] => {
  const out: Part[] = [];
  for (let i = 0; i < pts.length - 1; i++) out.push(seg(pts[i], pts[i + 1], k));
  if (closed) out.push(seg(pts[pts.length - 1], pts[0], k));
  return out;
};
/** An elliptical arc in the XY plane, angles in radians. */
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, z = 0, k = 1): Part => ({
  w: Math.abs(a1 - a0) * ((rx + ry) / 2) * k,
  at: (r) => {
    const a = a0 + (a1 - a0) * r();
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z];
  },
});
/** A filled disc; `w` is given outright because area and line density do not compare. */
const disc = (cx: number, cy: number, rad: number, z: number, w: number): Part => ({
  w,
  at: (r) => {
    const a = r() * Math.PI * 2;
    const q = Math.sqrt(r()) * rad;
    return [cx + Math.cos(a) * q, cy + Math.sin(a) * q, z];
  },
});
/** Anything else: a weight and a sampler. */
const area = (w: number, at: (r: Rand) => V): Part => ({ w, at });

/** A smooth closed or open curve through points (Catmull-Rom), as short straight runs. */
function smooth(pts: [number, number][], closed: boolean, steps = 8): [number, number][] {
  const n = pts.length;
  const get = (i: number) => (closed ? pts[((i % n) + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]);
  const out: [number, number][] = [];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

type Opts = {
  /** how far a point may sit off its line */
  jitter?: number;
  /** share of points left loose around the shape, as atmosphere */
  dust?: number;
  /** spread of that dust: x, y, z */
  spread?: V;
  /** applied to every point after sampling */
  map?: (p: V) => V;
};

/** Hands out N points across the parts in proportion to their weights. */
function compose(N: number, r: Rand, parts: Part[], { jitter = 0.006, dust = 0.05, spread = [0.85, 0.7, 0.35], map }: Opts = {}) {
  const out = new Float32Array(N * 3);
  const cum = new Float64Array(parts.length);
  let total = 0;
  parts.forEach((p, i) => (cum[i] = total += p.w));
  for (let i = 0; i < N; i++) {
    let p: V;
    if (r() < dust) p = [gauss(r) * spread[0], gauss(r) * spread[1], gauss(r) * spread[2]];
    else {
      const x = r() * total;
      let lo = 0, hi = parts.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] < x) lo = mid + 1;
        else hi = mid;
      }
      p = parts[lo].at(r);
      p = [p[0] + gauss(r) * jitter, p[1] + gauss(r) * jitter, p[2] + gauss(r) * jitter];
      if (map) p = map(p);
    }
    out[i * 3] = p[0];
    out[i * 3 + 1] = p[1];
    out[i * 3 + 2] = p[2];
  }
  return out;
}

/* 01 Private Faces: a face mesh. Landmarks joined to their neighbours, the features
   drawn a little heavier, the whole thing domed like a mask. */
export function faceShape(N: number, r: Rand) {
  // right half of the face (x > 0) and the midline; the left half is mirrored
  const outline: [number, number][] = [[0, -1], [0.22, -0.96], [0.42, -0.84], [0.56, -0.66], [0.65, -0.42], [0.7, -0.15], [0.72, 0.12], [0.7, 0.4], [0.63, 0.66], [0.5, 0.86], [0.3, 0.97], [0, 1]];
  const brow: [number, number][] = [[0.15, 0.37], [0.3, 0.44], [0.46, 0.41], [0.57, 0.33]];
  const eye: [number, number][] = [[0.17, 0.2], [0.25, 0.26], [0.34, 0.275], [0.43, 0.25], [0.48, 0.2], [0.4, 0.155], [0.32, 0.14], [0.24, 0.16]];
  const lipTop: [number, number][] = [[0, -0.455], [0.09, -0.435], [0.19, -0.47], [0.27, -0.51]];
  const lipLow: [number, number][] = [[0.27, -0.51], [0.16, -0.585], [0, -0.61]];
  const nose: [number, number][] = [[0.05, 0.24], [0.06, 0.02], [0.15, -0.16], [0.13, -0.24], [0, -0.275]];
  const inner: [number, number][] = [[0, 0.62], [0.26, 0.68], [0.5, 0.58], [0, 0.4], [0.58, 0.1], [0.42, -0.04], [0.26, 0.04], [0.4, -0.36], [0.56, -0.3], [0.25, -0.76], [0, -0.8], [0.22, -0.3], [0, -0.52], [0, 0.05], [0, -0.14], [0.32, 0.2]];

  // depth: a rounded mask, with the nose standing proud of it
  const depth = (x: number, y: number) => {
    const d = 1 - (x / 0.8) ** 2 - (y / 1.1) ** 2;
    const dome = 0.42 * Math.sqrt(Math.max(0, d));
    const noseBump = 0.16 * Math.exp(-((x / 0.14) ** 2) - ((y + 0.1) / 0.2) ** 2);
    return dome + noseBump - 0.2;
  };
  const lift = ([x, y]: [number, number]): V => [x, y, depth(x, y)];
  const mirror = (pts: [number, number][]) => pts.map(([x, y]) => [-x, y] as [number, number]);

  const parts: Part[] = [];
  const both = (pts: [number, number][], k: number, closed = false) => {
    parts.push(...path(pts.map(lift), k, closed), ...path(mirror(pts).map(lift), k, closed));
  };
  both(smooth(outline, false, 4), 1.5);
  both(smooth(brow, false, 4), 1.3);
  both(smooth(eye, true, 4), 1.7);
  both(smooth(lipTop, false, 4), 1.5);
  both(smooth(lipLow, false, 4), 1.5);
  both(smooth(nose, false, 4), 1.1);

  // the mesh: every landmark joined to its nearest neighbours
  const marks: [number, number][] = [];
  const add = (pts: [number, number][]) =>
    pts.forEach(([x, y]) => {
      marks.push([x, y]);
      if (x > 0.001) marks.push([-x, y]);
    });
  [outline, brow, eye.filter((_, i) => i % 2 === 0), lipTop, lipLow, nose, inner].forEach(add);
  const seen = new Set<string>();
  marks.forEach((a, i) => {
    const near = marks
      .map((b, j) => ({ j, d: Math.hypot(a[0] - b[0], a[1] - b[1]) }))
      .filter((o) => o.j !== i && o.d > 0.02)
      .sort((p, q) => p.d - q.d)
      .slice(0, 4);
    near.forEach(({ j }) => {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) return;
      seen.add(key);
      parts.push(seg(lift(a), lift(marks[j]), 0.55));
    });
  });
  // the landmarks themselves: small bright knots
  marks.forEach(([x, y]) => parts.push(disc(x, y, 0.014, depth(x, y) + 0.01, 0.05)));
  // pupils
  parts.push(disc(0.325, 0.207, 0.035, depth(0.325, 0.207), 0.1), disc(-0.325, 0.207, 0.035, depth(0.325, 0.207), 0.1));
  return compose(N, r, parts, { jitter: 0.005, dust: 0.05 });
}

/* 02 Urban Sprawl: a city read from orbit. A street grid, dense and tall at the core,
   thinning into sprawl along a few corridors. */
export function cityShape(N: number, r: Rand) {
  const g = 0.125; // one block and its share of street
  const half = 8;
  const cells: { x: number; y: number; d: number }[] = [];
  // deterministic noise per cell, independent of how many points are drawn
  const hash = (i: number, j: number) => {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  for (let i = -half; i <= half; i++)
    for (let j = -half; j <= half; j++) {
      const x = i * g, y = j * g;
      const th = Math.atan2(y, x);
      const dist = Math.hypot(x, y);
      // an irregular edge, pulled outward along three corridors
      const reach = 0.56 + 0.1 * Math.sin(3 * th + 1) + 0.08 * Math.sin(5 * th + 2.3) + 0.3 * Math.max(0, Math.cos(th - 0.5)) ** 8 + 0.26 * Math.max(0, Math.cos(th - 2.7)) ** 8 + 0.22 * Math.max(0, Math.cos(th + 1.5)) ** 8;
      let d = 1.1 - dist / reach;
      // sprawl: scattered blocks beyond the edge
      if (d <= 0 && dist < 0.98 && hash(i, j) > 0.84) d = 0.12;
      // a park, so it is a city and not a chessboard
      if (Math.hypot(x - 0.25, y - 0.13) < 0.1) d = 0;
      if (d > 0.02 && dist < 1.0) cells.push({ x, y, d: Math.min(1, d) });
    }
  const parts: Part[] = cells.map((c) =>
    area(c.d ** 0.8 + 0.06, (rr) => {
      const b = g * 0.36;
      const h = 0.02 + c.d ** 2 * 0.2; // the core stands taller
      const k = rr();
      const s = Math.floor(rr() * 4), t = (rr() * 2 - 1) * b;
      const px = s === 0 ? -b : s === 1 ? b : t, py = s === 2 ? -b : s === 3 ? b : t;
      if (k < 0.58) return [c.x + px, c.y + py, h]; // the roof line
      if (k < 0.74) return [c.x + px, c.y + py, 0]; // the footprint
      if (k < 0.86) return [c.x + (s < 2 ? -b : b), c.y + (s % 2 ? -b : b), rr() * h]; // corners
      return [c.x + (rr() * 2 - 1) * b, c.y + (rr() * 2 - 1) * b, h]; // the roof itself
    }),
  );
  // the corridors themselves: roads running out past the last blocks
  for (const th of [0.5, 2.7, -1.5]) parts.push(seg([Math.cos(th) * 0.2, Math.sin(th) * 0.2, 0], [Math.cos(th) * 1.0, Math.sin(th) * 1.0, 0], 1.1));
  return compose(N, r, parts, { jitter: 0.0025, dust: 0.04, spread: [0.9, 0.8, 0.15] });
}

/* 03 Amphi Locator: a location pin standing in the tiers of an amphitheatre. */
export function amphiShape(N: number, r: Rand) {
  const parts: Part[] = [];
  const y0 = -0.62;
  const rows = 6;
  // rows of seats fanning out and up from the stage, seen from above the stage
  for (let k = 0; k < rows; k++) {
    const rx = 0.36 + k * 0.128, ry = rx * 0.5;
    const a0 = 0.16, a1 = Math.PI - 0.16;
    // three wedges with two aisles between them
    const gap = 0.045;
    const cuts = [a0, a0 + (a1 - a0) / 3 - gap, a0 + (a1 - a0) / 3 + gap, a0 + ((a1 - a0) * 2) / 3 - gap, a0 + ((a1 - a0) * 2) / 3 + gap, a1];
    for (let c = 0; c < 6; c += 2) parts.push(arc(0, y0 + k * 0.03, rx, ry, cuts[c], cuts[c + 1], -k * 0.09, 1));
  }
  // the stage: a short desk line and a small apron
  parts.push(arc(0, y0, 0.2, 0.09, 0.2, Math.PI - 0.2, 0.05, 1.2), seg([-0.2, y0 + 0.012, 0.05], [0.2, y0 + 0.012, 0.05], 1.2));
  // the pin: its point lands among the seats, its head rises clear above the top row
  const tip: [number, number] = [0.08, -0.2];
  const hc: [number, number] = [0.08, 0.5];
  const hr = 0.27;
  const pin: [number, number][] = [];
  const open = 0.72; // half-angle of the head that merges into the tail
  for (let i = 0; i <= 28; i++) {
    const a = -Math.PI / 2 + open + ((2 * Math.PI - 2 * open) * i) / 28;
    pin.push([hc[0] + Math.cos(a) * hr, hc[1] + Math.sin(a) * hr]);
  }
  const body: V[] = [[tip[0], tip[1], 0.22], ...pin.map(([x, y]) => [x, y, 0.22] as V), [tip[0], tip[1], 0.22]];
  parts.push(...path(body, 2.2));
  parts.push(arc(hc[0], hc[1], 0.1, 0.1, 0, Math.PI * 2, 0.22, 2.2));
  // where it lands: a small ripple on the floor
  parts.push(arc(tip[0], tip[1], 0.1, 0.045, 0, Math.PI * 2, 0.1, 1.2), arc(tip[0], tip[1], 0.19, 0.085, 0, Math.PI * 2, 0.1, 0.6));
  return compose(N, r, parts, { jitter: 0.006, dust: 0.05, map: ([x, y, z]) => [x, y + 0.08, z] });
}

/* 04 No SQL, But Injection: a shield with a keyhole. */
export function shieldShape(N: number, r: Rand) {
  // the top edge and the flank are smoothed separately, so the shoulder stays a corner
  const top = smooth([[0, 0.94], [0.2, 0.9], [0.44, 0.8], [0.74, 0.74]], false, 6);
  const flank = smooth([[0.74, 0.74], [0.76, 0.42], [0.74, 0.1], [0.66, -0.26], [0.48, -0.6], [0.25, -0.84], [0, -1]], false, 6);
  const half: [number, number][] = [...top, ...flank.slice(1)];
  const full = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];
  const bulge = (x: number, y: number) => 0.28 * Math.sqrt(Math.max(0, 1 - (x / 0.85) ** 2 - (y / 1.1) ** 2)) - 0.12;
  const lift = (k: number) => ([x, y]: [number, number]): V => [x * k, y * k - (1 - k) * 0.03, bulge(x * k, y * k)];
  const edge = full;
  const parts: Part[] = [...path(edge.map(lift(1)), 2, true), ...path(edge.map(lift(0.84)), 0.8, true)];
  // the keyhole: a filled round with a flared stem
  const kc: [number, number] = [0, 0.14];
  parts.push(arc(kc[0], kc[1], 0.17, 0.17, 0, Math.PI * 2, 0.2, 2.2), disc(kc[0], kc[1], 0.17, 0.2, 0.55));
  const stem: V[] = [[-0.075, 0.02, 0.2], [-0.15, -0.4, 0.2], [0.15, -0.4, 0.2], [0.075, 0.02, 0.2]];
  parts.push(...path(stem, 2.2));
  parts.push(
    area(0.5, (rr) => {
      const t = rr();
      const wHalf = 0.075 + 0.075 * t;
      return [(rr() * 2 - 1) * wHalf, 0.02 - 0.42 * t, 0.2];
    }),
  );
  // a faint field of points across the face of the shield
  parts.push(
    area(1.1, (rr) => {
      for (let n = 0; n < 12; n++) {
        const x = (rr() * 2 - 1) * 0.6, y = rr() * 1.7 - 0.9;
        const lim = y > 0.14 ? 0.62 : 0.62 * Math.max(0, 1 - ((0.14 - y) / 1.1) ** 1.6);
        if (Math.abs(x) < lim) return [x, y, bulge(x, y)];
      }
      return [0, 0.6, bulge(0, 0.6)];
    }),
  );
  return compose(N, r, parts, { jitter: 0.006, dust: 0.05 });
}

/* 05 QNow: a queue. Five people in a line, the one at the front being served. */
export function queueShape(N: number, r: Rand) {
  const parts: Part[] = [];
  const base = -0.42;
  const people = [
    { x: -0.82, k: 0.5 },
    { x: -0.5, k: 0.6 },
    { x: -0.12, k: 0.72 },
    { x: 0.32, k: 0.86 },
  ];
  const person = (x: number, k: number, z: number, heavy: number) => {
    const hr = 0.13 * k, bw = 0.25 * k, bh = 0.42 * k;
    const head = base + bh + hr * 1.25;
    parts.push(arc(x, head, hr, hr, 0, Math.PI * 2, z, heavy), disc(x, head, hr, z, 0.12 * k * heavy));
    // shoulders: half an ellipse standing on the line
    parts.push(arc(x, base, bw, bh, 0, Math.PI, z, heavy), seg([x - bw, base, z], [x + bw, base, z], heavy));
    parts.push(
      area(0.3 * k * heavy, (rr) => {
        const a = rr() * Math.PI, q = Math.sqrt(rr());
        return [x + Math.cos(a) * bw * q, base + Math.sin(a) * bh * q, z];
      }),
    );
  };
  people.forEach((p) => person(p.x, p.k, -(1 - p.k) * 1.1, 1));
  // the front of the queue: nearer, drawn heavier, and ringed
  const fx = 0.78;
  person(fx, 0.92, 0.1, 1.6);
  parts.push(arc(fx, base + 0.24, 0.34, 0.5, 0, Math.PI * 2, 0.1, 1.3));
  // the line they stand on, fading toward the back
  parts.push(seg([-1, base - 0.07, -0.6], [0.46, base - 0.07, 0], 0.5));
  // ticks under the line: the places still to come
  for (let i = 0; i < 6; i++) parts.push(seg([-0.98 + i * 0.07, base - 0.07, -0.6], [-0.98 + i * 0.07, base - 0.12, -0.6], 0.6));
  return compose(N, r, parts, { jitter: 0.006, dust: 0.05, map: ([x, y, z]) => [x - 0.04, y - 0.02, z] });
}

/* 06 FPL Assistant: a line chart whose last stretch opens into a forecast band. */
export function chartShape(N: number, r: Rand) {
  const parts: Part[] = [];
  const x0 = -0.95, x1 = 0.95, yb = -0.7;
  // axes with ticks
  parts.push(seg([x0, yb, 0], [x1, yb, 0], 0.9), seg([x0, yb, 0], [x0, 0.78, 0], 0.9));
  for (let i = 1; i <= 9; i++) parts.push(seg([x0 + i * 0.19, yb, 0], [x0 + i * 0.19, yb - 0.035, 0], 0.9));
  for (let i = 1; i <= 4; i++) parts.push(seg([x0, yb + i * 0.34, 0], [x0 - 0.035, yb + i * 0.34, 0], 0.9));
  // faint gridlines
  for (let i = 1; i <= 4; i++) parts.push(seg([x0, yb + i * 0.34, -0.05], [x1, yb + i * 0.34, -0.05], 0.14));
  // the season so far
  const ys = [-0.5, -0.36, -0.44, -0.2, -0.27, -0.02, 0.06, -0.06, 0.2, 0.3];
  const pts: V[] = ys.map((y, i) => [x0 + 0.1 + i * 0.158, y, 0.1]);
  parts.push(...path(pts, 2.6));
  pts.forEach((p) => parts.push(disc(p[0], p[1], 0.026, 0.12, 0.09), arc(p[0], p[1], 0.04, 0.04, 0, Math.PI * 2, 0.12, 1)));
  // the forecast: the line carries on dashed, inside a band that widens
  const now = pts[pts.length - 1];
  const end: V = [x1 - 0.03, 0.56, 0.1];
  const dashes = 7;
  for (let i = 0; i < dashes; i++) {
    const a = i / dashes, b = (i + 0.55) / dashes;
    parts.push(seg([now[0] + (end[0] - now[0]) * a, now[1] + (end[1] - now[1]) * a, 0.1], [now[0] + (end[0] - now[0]) * b, now[1] + (end[1] - now[1]) * b, 0.1], 2.4));
  }
  const spread = 0.26;
  parts.push(seg(now, [end[0], end[1] + spread, 0.05], 1), seg(now, [end[0], end[1] - spread, 0.05], 1));
  parts.push(
    area(0.42, (rr) => {
      const t = Math.sqrt(rr());
      return [now[0] + (end[0] - now[0]) * t, now[1] + (end[1] - now[1]) * t + (rr() * 2 - 1) * spread * t, 0.03];
    }),
  );
  // "now": a dotted upright where the known part ends
  for (let i = 0; i < 12; i++) parts.push(seg([now[0], yb + i * 0.09, 0], [now[0], yb + i * 0.09 + 0.035, 0], 0.9));
  return compose(N, r, parts, { jitter: 0.005, dust: 0.045, map: ([x, y, z]) => [x, y + 0.02, z] });
}

/* 07 Yantic Pro: a signal that drops out and comes back, because the app keeps working
   when the network does not. */
export function signalShape(N: number, r: Rand) {
  const parts: Part[] = [];
  const bars = 43;
  const lost = (x: number) => x > 0.02 && x < 0.4;
  for (let i = 0; i < bars; i++) {
    const x = -0.96 + (1.92 * i) / (bars - 1);
    const env = 0.2 + 0.8 * Math.sin(((x + 1) / 2) * Math.PI) ** 0.8;
    const amp = lost(x) ? 0 : env * (0.26 + 0.5 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.61 + 1)) + 0.12 * Math.sin(i * 0.37) ** 2);
    const z = 0.12 * Math.sin(i * 0.4);
    if (amp < 0.02) parts.push(disc(x, 0, 0.012, 0, 0.035)); // no signal: just a mark on the line
    else parts.push(seg([x, -amp, z], [x, amp, z], 1.5), disc(x, amp, 0.014, z, 0.03), disc(x, -amp, 0.014, z, 0.03));
  }
  // the carrier line runs through, unbroken
  parts.push(seg([-1, 0, 0], [1, 0, 0], 0.45));
  // the outage, bracketed
  parts.push(seg([0.03, -0.2, 0], [0.03, 0.2, 0], 0.5), seg([0.39, -0.2, 0], [0.39, 0.2, 0], 0.5));
  return compose(N, r, parts, { jitter: 0.0045, dust: 0.045, spread: [0.95, 0.5, 0.3] });
}

/* 08 SmartStock: stock on the shelf, as an isometric stack of crates. Only the faces a
   viewer would see are drawn, so the pile reads as solid. */
export function crateShape(N: number, r: Rand) {
  // heights[i][j]: i runs away from the viewer on one side, j on the other; tallest at the back
  const heights = [
    [0, 1, 1],
    [1, 2, 2],
    [1, 2, 3],
  ];
  const s = 0.42; // crate edge
  const h = s / 2 - 0.012;
  const parts: Part[] = [];
  const at = (i: number, j: number) => heights[i]?.[j] ?? 0;
  heights.forEach((row, i) =>
    row.forEach((n, j) => {
      for (let k = 0; k < n; k++) {
        const cx = (j - 1) * s, cy = (k - 1) * s, cz = (1 - i) * s;
        const c = (dx: number, dy: number, dz: number): V => [cx + dx * h, cy + dy * h, cz + dz * h];
        const face = (corner: (a: number, b: number) => V) => {
          parts.push(...path([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], 1, true));
          parts.push(area(0.16, (rr) => corner(rr() * 2 - 1, rr() * 2 - 1)));
          // the slats of a crate
          parts.push(seg(corner(-1, -0.34), corner(1, -0.34), 0.45), seg(corner(-1, 0.34), corner(1, 0.34), 0.45));
        };
        if (k === n - 1) face((a, b) => c(a, 1, b)); // lid
        if (at(i, j - 1) <= k) face((a, b) => c(-1, b, a)); // the side facing left
        if (at(i - 1, j) <= k) face((a, b) => c(a, b, 1)); // the side facing right
      }
    }),
  );
  // turn it to the classic three-quarter view from above and fit it to the unit circle
  const yaw = Math.PI / 4, tilt = 0.62;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
  const k = 1.02;
  return compose(N, r, parts, {
    jitter: 0.004,
    dust: 0.05,
    map: ([x, y, z]) => {
      const X = x * cy + z * sy, Z = -x * sy + z * cy;
      return [X * k, (y * ct - Z * st) * k + 0.08, (y * st + Z * ct) * k];
    },
  });
}

export type ProjectShape = {
  make: (N: number, r: Rand) => Float32Array;
  /** how far it rocks from side to side, radians */
  sway: number;
  /** lean back from the viewer, radians */
  tilt: number;
};

/** Keyed by project slug (src/content/site.ts). */
export const PROJECT_SHAPES: Record<string, ProjectShape> = {
  federated: { make: faceShape, sway: 0.38, tilt: 0 },
  urban: { make: cityShape, sway: 0.22, tilt: -0.62 },
  campus: { make: amphiShape, sway: 0.2, tilt: 0 },
  nosql: { make: shieldShape, sway: 0.34, tilt: 0 },
  qnow: { make: queueShape, sway: 0.16, tilt: 0 },
  fpl: { make: chartShape, sway: 0.14, tilt: 0 },
  "yantic-pro": { make: signalShape, sway: 0.18, tilt: 0 },
  smartstock: { make: crateShape, sway: 0.3, tilt: 0 },
};

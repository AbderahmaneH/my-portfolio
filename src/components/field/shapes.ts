/* Point-cloud targets for the latent field. Every shape is generated once, centred on the
   origin at roughly unit size; the field scales and places them per viewport.
   Points are sampled in random order, so drawing only the first part of a shape (which the
   field does on slow devices) still shows the whole of it, just thinner. */

export type Rand = () => number;

export function mulberry(seed: number): Rand {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const gauss = (r: Rand) => (r() + r() + r() + r() - 2) / 2;

/** A word (the Arabic name, or whatever a visitor types), sampled from rasterised glyphs.
    x spans [-1, 1]; returns the height too. */
export function nameShape(N: number, text: string, family: string, r: Rand, style = "700", wordSpacingEm = 0) {
  const cw = 1800;
  const ch = 640;
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = /[֐-ࣿ]/.test(text) ? "rtl" : "ltr";
  // match CSS word-spacing where the browser's canvas can (it is only a nicety)
  const spaced = ctx as CanvasRenderingContext2D & { wordSpacing?: string };
  const setFont = (px: number) => {
    ctx.font = `${style} ${px}px ${family}`;
    if (wordSpacingEm && "wordSpacing" in spaced) spaced.wordSpacing = `${(px * wordSpacingEm).toFixed(1)}px`;
  };
  setFont(360);
  // long text shrinks to stay inside the canvas
  const tw = ctx.measureText(text).width;
  if (tw > cw * 0.92) setFont(Math.floor((360 * cw * 0.92) / tw));
  ctx.fillText(text, cw / 2, ch / 2);
  const data = ctx.getImageData(0, 0, cw, ch).data;
  const px: number[] = [];
  let x0 = cw, x1 = 0, y0 = ch, y1 = 0;
  for (let y = 0; y < ch; y += 2)
    for (let x = 0; x < cw; x += 2)
      if (data[(y * cw + x) * 4 + 3] > 140) {
        px.push(x, y);
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  const out = new Float32Array(N * 3);
  const w = Math.max(1, x1 - x0);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const count = px.length / 2;
  const dust = Math.floor(N * 0.06);
  for (let i = 0; i < N; i++) {
    if (i < dust || count === 0) {
      // a little atmosphere around the letters, thinning out with no edge
      out[i * 3] = gauss(r) * 1.15;
      out[i * 3 + 1] = gauss(r) * 0.62;
      out[i * 3 + 2] = gauss(r) * 0.5;
      continue;
    }
    const k = Math.floor(r() * count);
    out[i * 3] = ((px[k * 2] - cx + (r() - 0.5) * 2) / w) * 2;
    out[i * 3 + 1] = (-(px[k * 2 + 1] - cy + (r() - 0.5) * 2) / w) * 2;
    out[i * 3 + 2] = gauss(r) * 0.03;
  }
  return { points: out, height: ((y1 - y0) / w) * 2 };
}

/** A three-armed spiral galaxy in the XZ plane, radius ~1. */
export function galaxyShape(N: number, r: Rand) {
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const arm = i % 3;
    const rad = Math.pow(r(), 0.7);
    const a = (arm / 3) * Math.PI * 2 + rad * 3.4 + gauss(r) * 0.35 * (1 - rad * 0.5);
    const spread = gauss(r) * 0.08;
    out[i * 3] = Math.cos(a) * rad + spread;
    out[i * 3 + 1] = gauss(r) * 0.05 * (1.2 - rad);
    out[i * 3 + 2] = Math.sin(a) * rad + gauss(r) * 0.08;
  }
  return out;
}

/** A sheet of points; the shader makes it ripple. x in [-1.4, 1.4], z in [-1, 0.6]. */
export function waveShape(N: number, r: Rand) {
  const out = new Float32Array(N * 3);
  const side = Math.ceil(Math.sqrt(N * 1.6));
  const rows = Math.ceil(N / side);
  // visit the grid in a shuffled order, so any prefix of the points is an even sample
  const order = new Uint32Array(N);
  for (let i = 0; i < N; i++) order[i] = i;
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const t = order[i];
    order[i] = order[j];
    order[j] = t;
  }
  for (let i = 0; i < N; i++) {
    const gx = order[i] % side;
    const gz = Math.floor(order[i] / side);
    out[i * 3] = (gx / (side - 1) - 0.5) * 2.8 + (r() - 0.5) * 0.004;
    out[i * 3 + 1] = 0;
    out[i * 3 + 2] = (gz / Math.max(1, rows - 1)) * -1.6 + 0.6;
  }
  return out;
}

/** A globe of meridians, parallels and scattered surface points, radius 1. */
export function globeShape(N: number, r: Rand) {
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    let th: number, ph: number;
    const k = r();
    if (k < 0.32) {
      th = Math.floor(r() * 14) * (Math.PI / 7);
      ph = r() * Math.PI;
    } else if (k < 0.6) {
      ph = (Math.floor(r() * 9) + 1) * (Math.PI / 10);
      th = r() * Math.PI * 2;
    } else {
      th = r() * Math.PI * 2;
      ph = Math.acos(2 * r() - 1);
    }
    const rr = k < 0.6 ? 1 : 1 + gauss(r) * 0.015;
    out[i * 3] = Math.sin(ph) * Math.cos(th) * rr;
    out[i * 3 + 1] = Math.cos(ph) * rr;
    out[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * rr;
  }
  return out;
}

/** A federation: one server, eight clients, the links between them. Radius ~1. */
export function networkShape(N: number, r: Rand) {
  const out = new Float32Array(N * 3);
  const nodes: [number, number, number][] = [[0, 0, 0]];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    nodes.push([Math.cos(a) * 1, Math.sin(a) * 0.78, Math.sin(a * 2) * 0.25]);
  }
  for (let i = 0; i < N; i++) {
    const k = r();
    let x: number, y: number, z: number;
    if (k < 0.45) {
      // node clouds; the server is denser and bigger
      const n = r() < 0.3 ? 0 : 1 + Math.floor(r() * 8);
      const rad = n === 0 ? 0.17 : 0.085;
      const th = r() * Math.PI * 2;
      const ph = Math.acos(2 * r() - 1);
      const rr = rad * Math.cbrt(r());
      x = nodes[n][0] + Math.sin(ph) * Math.cos(th) * rr;
      y = nodes[n][1] + Math.cos(ph) * rr;
      z = nodes[n][2] + Math.sin(ph) * Math.sin(th) * rr;
    } else {
      // edges: spokes to the server, plus the outer ring
      const a = 1 + Math.floor(r() * 8);
      const b = k < 0.8 ? 0 : 1 + (a % 8);
      const t = r();
      x = nodes[a][0] + (nodes[b][0] - nodes[a][0]) * t + gauss(r) * 0.008;
      y = nodes[a][1] + (nodes[b][1] - nodes[a][1]) * t + gauss(r) * 0.008;
      z = nodes[a][2] + (nodes[b][2] - nodes[a][2]) * t + gauss(r) * 0.008;
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}

/** Raw data before it becomes form: a loose scatter that keeps to the edges of the frame,
    so whatever is being read in the middle of the page stays clean. Unit square, x and y in [-1, 1]. */
export function ambientShape(N: number, r: Rand) {
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2;
    // most points sit in a wide band near and beyond the edge; a few wander in
    const rad = r() < 0.16 ? Math.sqrt(r()) * 0.75 : 0.74 + Math.pow(r(), 1.6) * 0.75;
    out[i * 3] = Math.cos(a) * rad;
    out[i * 3 + 1] = Math.sin(a) * rad;
    out[i * 3 + 2] = (r() - 0.6) * 0.5;
  }
  return out;
}

/** The contact section: the points gather into a ring that closes around the headline and
    leaves its centre clear. It lies flat (in the XZ plane), radius 1, so turning it spins
    it in its own plane and tilting it opens it into an ellipse. */
export function ringShape(N: number, r: Rand) {
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const k = r();
    let a = r() * Math.PI * 2;
    // three soft clumps travel round the ring, so its turning can be seen
    if (r() < 0.35) a = Math.floor(r() * 3) * ((Math.PI * 2) / 3) + gauss(r) * 0.5;
    let rad: number, y: number;
    if (k < 0.5) {
      rad = 1 + gauss(r) * 0.008;
      y = gauss(r) * 0.006;
    } else if (k < 0.62) {
      rad = 0.94 + gauss(r) * 0.006;
      y = gauss(r) * 0.006;
    } else if (k < 0.92) {
      // the band of dust the ring travels in
      rad = 1.02 + gauss(r) * 0.07;
      y = gauss(r) * 0.03;
    } else {
      // strays, well outside
      rad = 1.25 + r() * 0.6;
      y = gauss(r) * 0.2;
    }
    out[i * 3] = Math.cos(a) * rad;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = Math.sin(a) * rad;
  }
  return out;
}

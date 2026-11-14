"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import * as THREE from "three";
import { FIELD } from "@/lib/motion";
import { ambientShape, galaxyShape, globeShape, mulberry, nameShape, ringShape, waveShape } from "./shapes";
import { PROJECT_SHAPES } from "./projectShapes";

/* The latent field: one persistent point cloud behind every page. The points are data,
   and they keep reorganising into meaning: the Arabic name, then whatever the section
   on screen is about.

   How it morphs. There are only two position attributes, `aFrom` and `position` (the
   target), and one progress uniform. To change shape the field writes the new target,
   and the vertex shader carries every point across with a staggered ease-out. If a
   morph is interrupted, the points' current positions are worked out on the CPU with
   the same formula (`bake`) and become the new starting cloud, so nothing ever pops.
   Each side has its own scale, tilt, turn and centre, so a shape can follow a DOM
   element while it scrolls. */

const vertex = /* glsl */ `
  attribute vec3 aFrom;
  attribute float aRand;
  attribute float aSize;
  uniform float uTime;
  uniform float uProg;
  uniform float uStagger;
  uniform float uArc;
  uniform vec4 uA;      // from: scale, tilt, turn, ripple
  uniform vec4 uB;      // to:   scale, tilt, turn, ripple
  uniform vec3 uCA;
  uniform vec3 uCB;
  uniform float uDrift;
  uniform float uPR;
  uniform float uSize;
  uniform float uCap;
  uniform float uAlpha;
  uniform vec2 uMouse;
  uniform float uMouseOn;
  uniform float uMouseR;
  uniform vec3 uShock;
  uniform vec3 uTint;
  uniform float uTintAmt;
  uniform vec3 uCa;
  uniform vec3 uCb;
  uniform vec3 uCc;
  varying vec3 vColor;
  varying float vAlpha;

  // keep in step with place() in the component: bake() repeats this on the CPU
  vec3 place(vec3 p, vec4 k, vec3 c) {
    p.y += k.w * (sin(p.x * 2.4 + uTime * 0.5) * 0.09 + cos(p.z * 3.0 + uTime * 0.4 + p.x) * 0.07);
    p *= k.x;
    float cy = cos(k.z), sy = sin(k.z);
    p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
    float ct = cos(k.y), st = sin(k.y);
    p = vec3(p.x, p.y * ct - p.z * st, p.y * st + p.z * ct);
    return p + c;
  }

  void main() {
    // every point leaves a little after the last one and eases out hard
    // (the order is scrambled so it does not follow colour, which also comes from aRand)
    float t = clamp(uProg * (1.0 + uStagger) - fract(aRand * 13.7) * uStagger, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - t, 4.0);
    vec3 pos = mix(place(aFrom, uA, uCA), place(position, uB, uCB), e);
    // travelling points swing out of the straight line, through depth
    float arc = 4.0 * e * (1.0 - e) * uArc;
    pos += vec3((fract(aRand * 7.31) - 0.5) * 0.35, (fract(aRand * 3.17) - 0.5) * 0.35, aRand - 0.5) * arc;

    // breathing drift
    pos += vec3(sin(uTime * 0.35 + aRand * 40.0), cos(uTime * 0.3 + aRand * 23.0), sin(uTime * 0.25 + aRand * 11.0)) * uDrift;

    // the cursor parts the points, gently
    vec2 d = pos.xy - uMouse;
    float l = length(d);
    float push = smoothstep(uMouseR, 0.0, l) * uMouseOn;
    pos.xy += normalize(d + 1e-4) * push * uMouseR * 0.26;
    pos.z += push * 0.6;

    // a click sends a ripple through the field
    float st = uTime - uShock.z;
    float glow = 0.0;
    if (st > 0.0 && st < 2.6) {
      vec2 sd = pos.xy - uShock.xy;
      float sl = length(sd);
      float band = exp(-pow((sl - st * 2.4) * 1.8, 2.0));
      float amp = band * (1.0 - st / 2.6);
      pos.xy += normalize(sd + 1e-4) * amp * 0.22;
      pos.z += amp * 0.6;
      glow = amp;
    }

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    // line drawings want even points; uCap trims the few large ones that give the name its grain
    float sz = min(aSize, uCap);
    gl_PointSize = min(uSize * sz * uPR * (10.0 / -mv.z) * (1.0 + glow * 0.6 + push * 0.4), 9.0 * uPR);

    vec3 col = aRand < 0.2 ? uCc : (aRand < 0.68 ? uCa : uCb);
    col = mix(col, uTint, uTintAmt * (aRand < 0.68 ? 0.85 : 0.4));
    vColor = col * (1.0 + glow * 0.5 + push * 0.2);
    float tw = 0.82 + 0.18 * sin(uTime * 0.9 + aRand * 60.0);
    // depth fog: points far from the focal plane soften
    tw *= clamp(1.0 - abs(-mv.z - 10.0) * 0.14, 0.4, 1.0);
    vAlpha = uAlpha * tw * (0.5 + 0.5 * smoothstep(0.4, 1.6, sz));
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d);
    a *= a;
    gl_FragColor = vec4(vColor, a * vAlpha);
  }
`;

/* A field of stars across the whole sky: fixed in the scene, so they never morph,
   drifting at different speeds by depth as the page scrolls. */
const starVertex = /* glsl */ `
  attribute float aRand;
  attribute float aSize;
  uniform float uTime;
  uniform float uPR;
  uniform float uSize;
  uniform float uScroll;
  uniform float uAlpha;
  uniform vec2 uSpan;
  uniform vec3 uCa;
  uniform vec3 uCb;
  uniform vec3 uCc;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float depth = (position.z + 1.0) * 0.5;            // 0 far · 1 near
    float z = mix(-9.0, 2.5, depth);
    float k = (10.0 - z) / 10.0;                        // fill the frustum at this depth
    vec2 xy = position.xy * uSpan * k * 1.15;
    float span = uSpan.y * k * 2.3;
    xy.y = mod(xy.y + uScroll * mix(0.5, 2.2, depth) * uSpan.y + span * 0.5, span) - span * 0.5;
    xy += vec2(sin(uTime * 0.05 + aRand * 20.0), cos(uTime * 0.04 + aRand * 13.0)) * 0.08;
    vec4 mv = modelViewMatrix * vec4(xy, z, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * aSize * uPR * (10.0 / -mv.z), 6.0 * uPR);
    vColor = aRand < 0.33 ? uCc : (aRand < 0.66 ? uCa : uCb);
    float tw = 0.5 + 0.5 * sin(uTime * (0.5 + aRand * 1.3) + aRand * 40.0);
    vAlpha = uAlpha * (0.35 + 0.65 * tw) * mix(0.35, 1.0, depth);
  }
`;

const FOV = 35;
const CAM_Z = 10;
/** How a shape sits in the frame. Lengths are world units at the focal plane. */
type Pose = {
  /** scale of the unit shape */
  s: number;
  x: number;
  y: number;
  z: number;
  /** lean back (+) or forward (-) about the horizontal axis, radians */
  tilt: number;
  /** steady turn about the vertical axis, radians per second */
  spin: number;
  /** slow rocking about the vertical axis, radians either way */
  sway: number;
  /** 1 makes a sheet ripple */
  wave: number;
  /** presence, 0 to 1 (the light theme is scaled down a little, on paper points read darker) */
  alpha: number;
  /** breathing, world units */
  drift: number;
  /** point size, as a share of the usual: small shapes need finer points to stay crisp */
  size: number;
  /** largest point allowed, in the units of the per-point size (most are 0.55 to 1.6, a few up to 4) */
  cap: number;
};
const POSE: Pose = { s: 1, x: 0, y: 0, z: 0, tilt: 0, spin: 0, sway: 0, wave: 0, alpha: 1, drift: 0.012, size: 1, cap: 4 };
/** presence of the shapes that sit behind running text */
const QUIET = 0.36;
const SWAY_RATE = 0.22;
const LIGHT_ALPHA = 0.8;
/** the name gives way to the scatter once this much of the first screen has scrolled by */
const NAME_UNTIL = 0.35;
/** a section owns the field once its top passes this far up the viewport */
const SECTION_LINE = 0.6;
/** the ring round the contact headline: how much wider than the text, how many px clear of
    it above and below, how fast it turns */
const RING = { roomX: 1.9, clear: 28, spin: 0.05, alpha: 0.85 };
/** the stage must be at least this big (px, each way) for a project shape to be worth drawing */
const STAGE_MIN = 56;
/** ... and from this size up its points are drawn at full size */
const STAGE_FULL = 320;

declare global {
  interface Window {
    __fieldReady?: boolean;
  }
}

export type FieldProps = { arabicFamily: string; latinFamily: string; nameAr: string; lastAr: string; fullAr: string };

export default function LatentField({ arabicFamily, latinFamily, nameAr, lastAr, fullAr }: FieldProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const onRoute = useRef<() => void>(() => {});

  useEffect(() => {
    pathRef.current = pathname;
    // the new page sets its accent on <main data-accent>; give it a frame to mount
    const id = window.setTimeout(() => onRoute.current(), 60);
    return () => window.clearTimeout(id);
  }, [pathname]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
    } catch {
      return; // no WebGL: the CSS atmosphere stays
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const small = window.innerWidth < 760;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const low = (nav.hardwareConcurrency ?? 8) <= 4 && (nav.deviceMemory ?? 8) <= 4;
    const tier = low ? "low" : small ? "small" : coarse ? "coarse" : "desktop";
    const N = FIELD.count[tier];
    const PR = Math.min(window.devicePixelRatio || 1, small || coarse ? FIELD.dprMobile : FIELD.dprDesktop);
    renderer.setPixelRatio(PR);
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    camera.position.set(0, 0, CAM_Z);

    const r = mulberry(1987);
    const geo = new THREE.BufferGeometry();
    const rand = new Float32Array(N);
    const size = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      rand[i] = r();
      const k = r();
      size[i] = k < 0.04 ? 2.6 + r() * 1.4 : 0.55 + r() * 1.05;
    }
    const aTo = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
    const aFrom = new THREE.BufferAttribute(new Float32Array(N * 3), 3);
    geo.setAttribute("position", aTo);
    geo.setAttribute("aFrom", aFrom);
    geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);

    const uniforms = {
      uTime: { value: 0 },
      uProg: { value: 1 },
      uStagger: { value: FIELD.stagger },
      uArc: { value: FIELD.arc },
      uA: { value: new THREE.Vector4(1, 0, 0, 0) },
      uB: { value: new THREE.Vector4(1, 0, 0, 0) },
      uCA: { value: new THREE.Vector3() },
      uCB: { value: new THREE.Vector3() },
      uDrift: { value: POSE.drift },
      uPR: { value: PR },
      uSize: { value: small ? 2.3 : 2.0 },
      uCap: { value: POSE.cap },
      uAlpha: { value: 0 },
      uMouse: { value: new THREE.Vector2(99, 99) },
      uMouseOn: { value: 0 },
      uMouseR: { value: 0.9 },
      uShock: { value: new THREE.Vector3(0, 0, -99) },
      uTint: { value: new THREE.Color("#b9b0f0") },
      uTintAmt: { value: 0 },
      uCa: { value: new THREE.Color("#b9b0f0") },
      uCb: { value: new THREE.Color("#f3c3a3") },
      uCc: { value: new THREE.Color("#93cbe0") },
    };
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const points = new THREE.Points(geo, material);
    scene.add(points);

    const S = FIELD.stars[tier];
    const sr = mulberry(424);
    const sPos = new Float32Array(S * 3);
    const sRand = new Float32Array(S);
    const sSize = new Float32Array(S);
    for (let i = 0; i < S; i++) {
      sPos[i * 3] = sr() * 2 - 1;
      sPos[i * 3 + 1] = sr() * 2 - 1;
      sPos[i * 3 + 2] = sr() * 2 - 1;
      sRand[i] = sr();
      sSize[i] = sr() < 0.06 ? 1.8 + sr() * 1.2 : 0.5 + sr() * 0.9;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
    starGeo.setAttribute("aRand", new THREE.BufferAttribute(sRand, 1));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(sSize, 1));
    starGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);
    const starUniforms = {
      uTime: uniforms.uTime,
      uPR: uniforms.uPR,
      uSize: { value: small ? 2.0 : 1.8 },
      uScroll: { value: 0 },
      uAlpha: { value: 0 },
      uSpan: { value: new THREE.Vector2(1, 1) },
      uCa: uniforms.uCa,
      uCb: uniforms.uCb,
      uCc: uniforms.uCc,
    };
    const starMat = new THREE.ShaderMaterial({
      vertexShader: starVertex,
      fragmentShader: fragment,
      uniforms: starUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const stars = new THREE.Points(starGeo, starMat);
    stars.renderOrder = -1;
    scene.add(stars);

    // one flag for "something changed": scene choice and, under reduced motion, rendering
    let dirty = true;
    const touch = () => (dirty = true);

    // colours and blending follow the page theme
    let light = false;
    const recolour = () => {
      const cs = getComputedStyle(document.documentElement);
      const get = (n: string, f: string) => cs.getPropertyValue(n).trim() || f;
      uniforms.uCa.value.set(get("--pa", "#b9b0f0"));
      uniforms.uCb.value.set(get("--pb", "#f3c3a3"));
      uniforms.uCc.value.set(get("--pc", "#93cbe0"));
      light = document.documentElement.dataset.theme === "light";
      material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
      starMat.blending = material.blending;
      starMat.needsUpdate = true;
      material.needsUpdate = true;
      touch();
    };
    recolour();

    // --- viewport ----------------------------------------------------------------
    let W = 1, H = 1, hw = 1, hh = 1, wide = true;
    const wx = (px: number) => ((px / W) * 2 - 1) * hw;
    const wy = (px: number) => -((px / H) * 2 - 1) * hh;
    const wl = (px: number) => (px / H) * 2 * hh;
    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      renderer.setSize(W, H, false);
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      hh = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z;
      hw = hh * camera.aspect;
      wide = W / H > 1.05;
      starUniforms.uSpan.value.set(hw, hh);
      uniforms.uMouseR.value = Math.min(hw, hh) * (coarse ? 0.3 : 0.24);
      touch();
    };
    resize();
    window.addEventListener("resize", resize);

    // --- shapes --------------------------------------------------------------------
    // generated the first time they are needed, so start-up only pays for the name
    const shapes = new Map<string, Float32Array>();
    const makers: Record<string, () => Float32Array> = {
      ambient: () => ambientShape(N, mulberry(31)),
      galaxy: () => galaxyShape(N, mulberry(41)),
      wave: () => waveShape(N, mulberry(43)),
      globe: () => globeShape(N, mulberry(47)),
      contact: () => ringShape(N, mulberry(53)),
    };
    const shapeOf = (key: string) => {
      let s = shapes.get(key);
      if (s) return s;
      const project = key.startsWith("project:") ? PROJECT_SHAPES[key.slice(8)] : undefined;
      if (project) s = project.make(N, mulberry(61));
      else if (makers[key]) s = makers[key]();
      if (s) shapes.set(key, s);
      return s;
    };

    let nameH = 0.4;
    let fullH = 0.2;
    let built = false;
    const buildName = async () => {
      const fam = `${arabicFamily}, "Noto Kufi Arabic", "Segoe UI", Tahoma, sans-serif`;
      try {
        await Promise.race([document.fonts.load(`700 120px ${arabicFamily}`, fullAr), new Promise((res) => setTimeout(res, 2500))]);
      } catch {}
      const first = nameShape(N, nameAr, fam, mulberry(7));
      const second = nameShape(N, lastAr, fam, mulberry(11));
      // both words share one frame: the taller one sets the scale
      const k = Math.min(1, (1.2 * first.height) / Math.max(second.height, 0.05));
      for (let i = 0; i < second.points.length; i++) second.points[i] *= k;
      nameH = Math.max(first.height, second.height * k);
      shapes.set("nameA", first.points);
      shapes.set("nameB", second.points);
      // the whole name, as the intro draws it; only needed while the intro is up
      if (!window.__introDone) {
        const full = nameShape(N, fullAr, fam, mulberry(13), "700", 0.3);
        fullH = full.height;
        shapes.set("full", full.points);
      }
      built = true;
      touch();
      window.__fieldReady = true;
      window.dispatchEvent(new Event("latent:ready"));
    };
    buildName();

    // --- a word written by the visitor (the contact section asks for their name) ---
    let customH = 0.4;
    let customText = "";
    const onWrite = (e: Event) => {
      const text = ((e as CustomEvent<{ text: string }>).detail?.text ?? "").slice(0, 24);
      if (text === customText) return;
      customText = text;
      if (text) {
        const arabicFirst = /[֐-ࣿ]/.test(text);
        const fam = arabicFirst ? `${arabicFamily}, ${latinFamily}, "Segoe UI", sans-serif` : `${latinFamily}, ${arabicFamily}, "Segoe UI", sans-serif`;
        const shape = nameShape(N, text, fam, mulberry(23), arabicFirst ? "700" : "italic 500");
        customH = Math.max(0.12, shape.height);
        shapes.set(`custom:${text}`, shape.points);
      }
      touch();
    };
    window.addEventListener("field:write", onWrite);

    // --- which shape, and where ------------------------------------------------------
    let introDone = !!window.__introDone;
    let flip = false; // false: first name, true: family name
    let sections: HTMLElement[] = [];
    let stage: HTMLElement | null = null;
    const findSections = () => {
      sections = [...document.querySelectorAll<HTMLElement>("[data-field]")];
      touch();
    };
    findSections();

    const choose = (): string => {
      const path = pathRef.current;
      if (path !== "/") return path.startsWith("/work/") ? "galaxy" : "globe";
      if (!introDone && shapes.has("full") && document.querySelector(".pre")) return "full";
      let key = "name";
      for (const el of sections) {
        if (el.getBoundingClientRect().top < H * SECTION_LINE) key = el.dataset.field || key;
        else break;
      }
      if (key === "name") return window.scrollY < H * NAME_UNTIL ? (flip ? "nameB" : "nameA") : "ambient";
      if (key === "contact" && customText) return `custom:${customText}`;
      if (key === "project") {
        // the work section names the card on top of the stack; its shape needs room on the stage
        stage = document.querySelector<HTMLElement>(".stage__shape");
        const slug = stage?.closest<HTMLElement>("[data-project]")?.dataset.project;
        const b = stage?.getBoundingClientRect();
        return slug && PROJECT_SHAPES[slug] && b && b.width >= STAGE_MIN && b.height >= STAGE_MIN ? `project:${slug}` : "ambient";
      }
      return key;
    };

    const HEADER = 84; // px kept clear under the fixed header
    const poseOf = (key: string): Pose => {
      const m = Math.min(hw, hh);
      if (key === "full") {
        // exactly on top of the name the intro has just drawn
        const b = document.querySelector(".pre__name")?.getBoundingClientRect();
        if (b && b.width) return { ...POSE, s: wl(b.width) / 2, x: wx(b.left + b.width / 2), y: wy(b.top + b.height / 2), drift: 0.004 };
        return { ...POSE, s: Math.min(hw * 0.5, (hh * 0.2) / fullH), drift: 0.004 };
      }
      if (key === "nameA" || key === "nameB") {
        const t = document.querySelector(".hero__title")?.getBoundingClientRect();
        if (wide) {
          // centred in the right half, level with the Latin name
          const s = Math.min(hw * 0.4, (hh * 0.46) / Math.max(0.2, nameH));
          return { ...POSE, s, x: hw * 0.5, y: wy(t ? t.top + t.height / 2 : H * 0.5), sway: 0.07, drift: 0.006 };
        }
        // tall screens: centred in the space between the header and the headline
        const top = HEADER - window.scrollY;
        const bottom = t ? t.top : H * 0.5;
        const room = Math.max(80, bottom - top);
        const s = Math.min(hw * 0.86, (wl(room) * 0.34) / Math.max(0.2, nameH));
        return { ...POSE, s, x: 0, y: wy(top + room * 0.56), sway: 0.07, drift: 0.006 };
      }
      if (key.startsWith("project:")) {
        const shape = PROJECT_SHAPES[key.slice(8)];
        const b = stage?.getBoundingClientRect();
        if (b && shape) {
          const box = Math.min(b.width, b.height);
          return { ...POSE, s: (wl(box) / 2) * 0.94, x: wx(b.left + b.width / 2), y: wy(b.top + b.height / 2), tilt: shape.tilt, sway: shape.sway, alpha: 0.96, drift: 0.005, size: Math.min(1, Math.max(0.5, box / STAGE_FULL)), cap: 1.5 };
        }
        return { ...POSE, alpha: 0 };
      }
      if (key.startsWith("custom:")) return { ...POSE, s: Math.min(hw * (wide ? 0.62 : 0.86), (hh * 0.3) / customH), y: hh * (wide ? 0.36 : 0.4), drift: 0.006 };
      switch (key) {
        case "galaxy":
          return { ...POSE, s: m, x: wide ? hw * 0.25 : 0, y: wide ? 0 : hh * 0.1, z: -1, tilt: -1.05, spin: 0.035, alpha: QUIET * 0.75, drift: 0.03 };
        case "wave":
          // on a phone the sheet is behind a full column of text: lower and fainter
          return { ...POSE, s: hw * 0.95, y: -hh * (wide ? 0.42 : 0.6), tilt: 0.38, wave: 1, alpha: wide ? QUIET : QUIET * 0.6, drift: 0.02 };
        case "globe":
          // on the portrait's side of the page, clear of the running text
          return { ...POSE, s: m * (wide ? 0.62 : 0.8), x: wide ? -hw * 0.56 : 0, y: wide ? -hh * 0.3 : hh * 0.3, z: -0.5, tilt: -0.38, spin: 0.07, alpha: wide ? QUIET : QUIET * 0.7, drift: 0.02 };
        case "contact": {
          // a ring round the headline and the line above it; the sentence and the address
          // sit just below, outside. Seen at an angle a ring is an ellipse, so the tilt is
          // chosen to fit the block.
          let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
          for (const el of document.querySelectorAll("#contact > .eyebrow, .contact__title")) {
            const k = el.getBoundingClientRect();
            l = Math.min(l, k.left);
            t = Math.min(t, k.top);
            r = Math.max(r, k.right);
            b = Math.max(b, k.bottom);
          }
          const ring = { ...POSE, spin: RING.spin, alpha: RING.alpha, drift: 0.008, cap: 1.6 };
          if (!isFinite(l)) return { ...ring, s: m * 0.9, tilt: 1 };
          // R is the ring's radius and half its width on screen; H is half the height it
          // should appear to have. The near half of a tilted ring looks bigger than the far
          // half, so the tilt and the centre are solved for the ellipse as it is seen:
          // top and bottom arcs the same distance above and below the text.
          const R = Math.min((wl(r - l) / 2) * RING.roomX, hw * 0.98);
          const half = Math.min(wl((b - t) / 2 + RING.clear), R);
          const cy = wy((t + b) / 2);
          // sin and cos of the tilt depend on each other once the block is off the middle
          // of the screen; a few rounds settle it to well under a pixel
          let sin = half / R, cos = Math.sqrt(1 - sin * sin);
          for (let n = 0; n < 6; n++) {
            sin = Math.min(1, Math.max(0.05, (half + (cy * R * cos) / CAM_Z) / R));
            cos = Math.sqrt(1 - sin * sin);
          }
          return { ...ring, s: R, x: wx((l + r) / 2), y: cy + (half * R * cos) / CAM_Z, tilt: Math.asin(sin) };
        }
        default: // ambient
          return { ...POSE, s: Math.max(hw, hh) * 1.15, z: -1.2, alpha: 0.5, drift: 0.05 };
      }
    };

    // --- the morph ---------------------------------------------------------------------
    let time = 0;
    let current = "";
    let pose: Pose = POSE;
    let t0 = 0; // when the current shape was set: its turn starts from zero
    let prog = 1;
    const turn = () => pose.spin * (time - t0) + pose.sway * Math.sin((time - t0) * SWAY_RATE);

    /** CPU twin of the shader's place() + mix: freezes what is on screen into aFrom. */
    const bake = () => {
      const from = aFrom.array as Float32Array;
      const to = aTo.array as Float32Array;
      const A = uniforms.uA.value, B = uniforms.uB.value, CA = uniforms.uCA.value, CB = uniforms.uCB.value;
      const st = FIELD.stagger, arcK = FIELD.arc;
      const cyA = Math.cos(A.z), syA = Math.sin(A.z), ctA = Math.cos(A.y), stA = Math.sin(A.y);
      const cyB = Math.cos(B.z), syB = Math.sin(B.z), ctB = Math.cos(B.y), stB = Math.sin(B.y);
      for (let i = 0; i < N; i++) {
        const j = i * 3;
        const rn = rand[i];
        const t = Math.min(1, Math.max(0, prog * (1 + st) - ((rn * 13.7) % 1) * st));
        const e = 1 - Math.pow(1 - t, 4);
        let ax = from[j], ay = from[j + 1], az = from[j + 2];
        if (A.w) ay += A.w * (Math.sin(ax * 2.4 + time * 0.5) * 0.09 + Math.cos(az * 3 + time * 0.4 + ax) * 0.07);
        ax *= A.x; ay *= A.x; az *= A.x;
        let x = ax * cyA + az * syA, z = -ax * syA + az * cyA, y = ay;
        ax = x + CA.x; ay = y * ctA - z * stA + CA.y; az = y * stA + z * ctA + CA.z;
        let bx = to[j], by = to[j + 1], bz = to[j + 2];
        if (B.w) by += B.w * (Math.sin(bx * 2.4 + time * 0.5) * 0.09 + Math.cos(bz * 3 + time * 0.4 + bx) * 0.07);
        bx *= B.x; by *= B.x; bz *= B.x;
        x = bx * cyB + bz * syB; z = -bx * syB + bz * cyB; y = by;
        bx = x + CB.x; by = y * ctB - z * stB + CB.y; bz = y * stB + z * ctB + CB.z;
        const arc = 4 * e * (1 - e) * arcK;
        from[j] = ax + (bx - ax) * e + (((rn * 7.31) % 1) - 0.5) * 0.35 * arc;
        from[j + 1] = ay + (by - ay) * e + (((rn * 3.17) % 1) - 0.5) * 0.35 * arc;
        from[j + 2] = az + (bz - az) * e + (rn - 0.5) * arc;
      }
      aFrom.needsUpdate = true;
      A.set(1, 0, 0, 0);
      CA.set(0, 0, 0);
    };

    const applyPose = () => {
      uniforms.uB.value.set(pose.s, pose.tilt, turn(), pose.wave);
      uniforms.uCB.value.set(pose.x, pose.y, pose.z);
    };

    const setScene = (key: string) => {
      const pts = shapeOf(key);
      if (!pts) return;
      const first = !current;
      if (!first) bake();
      (aTo.array as Float32Array).set(pts);
      aTo.needsUpdate = true;
      current = key;
      host.dataset.scene = key; // for the curious, and for the screenshot scripts
      t0 = time;
      pose = poseOf(key);
      applyPose();
      if (first || reduced) {
        // nothing to travel from: appear in place
        (aFrom.array as Float32Array).set(pts);
        aFrom.needsUpdate = true;
        uniforms.uA.value.copy(uniforms.uB.value);
        uniforms.uCA.value.copy(uniforms.uCB.value);
        prog = 1;
      } else prog = 0;
    };

    // --- pointer -------------------------------------------------------------------------
    const ndc = new THREE.Vector2();
    const target = new THREE.Vector2(99, 99);
    const v = new THREE.Vector3();
    let lastMove = -10;
    const toWorld = (cx: number, cy: number, out: THREE.Vector2) => {
      ndc.set((cx / W) * 2 - 1, -(cy / H) * 2 + 1);
      v.set(ndc.x, ndc.y, 0.5).unproject(camera).sub(camera.position).normalize();
      const t = -camera.position.z / v.z;
      out.set(camera.position.x + v.x * t, camera.position.y + v.y * t);
    };
    const look = new THREE.Vector2();
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") look.set((e.clientX / W) * 2 - 1, -(e.clientY / H) * 2 + 1);
      toWorld(e.clientX, e.clientY, target);
      lastMove = time;
    };
    const shock = new THREE.Vector2();
    const probe = new THREE.Vector2();
    let nameClock = 0;
    const overName = (cx: number, cy: number) => {
      if (!current.startsWith("name") || prog < 1) return false;
      toWorld(cx, cy, probe);
      return Math.abs(probe.x - pose.x) < pose.s * 1.05 && Math.abs(probe.y - pose.y) < pose.s * nameH * 0.5 + pose.s * 0.12;
    };
    let hoverName = false;
    const dropHover = () => {
      if (!hoverName) return;
      hoverName = false;
      document.documentElement.style.cursor = "";
    };
    const onDown = (e: PointerEvent) => {
      if (reduced) return;
      toWorld(e.clientX, e.clientY, shock);
      uniforms.uShock.value.set(shock.x, shock.y, time);
      // a tap on the name turns it to the other one straight away
      if (overName(e.clientX, e.clientY)) {
        flip = !flip;
        nameClock = 0;
        touch();
      }
    };
    const onHoverName = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const over = overName(e.clientX, e.clientY);
      if (over === hoverName) return;
      hoverName = over;
      document.documentElement.style.cursor = over ? "pointer" : "";
    };
    window.addEventListener("pointermove", onHoverName, { passive: true });
    window.addEventListener("scroll", touch, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });

    // --- tint per page -----------------------------------------------------------------------
    const tint = uniforms.uTint.value;
    const tintGoal = new THREE.Color().copy(tint);
    const INK = new THREE.Color("#1c1d33");
    let tintAmt = 0;
    let tinted = "";
    const tintWith = (hex: string | undefined, amount: number) => {
      const id = `${hex}|${amount}|${light}`;
      if (id === tinted) return;
      tinted = id;
      if (!hex) return void (tintAmt = 0);
      const coming = tintAmt === 0;
      tintGoal.set(hex);
      // soft accents disappear on paper: deepen them in the light theme
      if (light) tintGoal.lerp(INK, 0.38);
      // nothing to blend from when the tint was off
      if (coming) tint.copy(tintGoal);
      tintAmt = amount;
    };
    const retint = () => {
      tinted = "";
      touch();
    };
    retint();
    onRoute.current = () => {
      retint();
      findSections();
    };
    const onTheme = () => {
      recolour();
      retint();
    };
    window.addEventListener("themechange", onTheme);
    let warming = 0;
    const warm = () => {
      const next = Object.keys(PROJECT_SHAPES).find((slug) => !shapes.has(`project:${slug}`));
      if (!next || pathRef.current !== "/") return;
      shapeOf(`project:${next}`);
      warming = window.setTimeout(warm, 120);
    };
    const onIntro = () => {
      introDone = true;
      touch();
      window.clearTimeout(warming);
      warming = window.setTimeout(warm, 1800);
    };
    if (introDone) warming = window.setTimeout(warm, 1800);
    window.addEventListener("intro:done", onIntro);
    // anything that changes what the field should show without a scroll says so
    window.addEventListener("field:refresh", touch);

    // --- loop -------------------------------------------------------------------------------
    let last = performance.now();
    let shown = 0; // fades the field in once there is something to show
    let lean = 0; // the camera only starts following the pointer once the intro has let go
    let slowFrames = 0, frames = 0, shed = 0;
    let baseSize = uniforms.uSize.value;
    const ease = (rate: number, dt: number) => (reduced ? 1 : Math.min(1, dt * rate));

    const frame = () => {
      const now = performance.now();
      const raw = (now - last) / 1000;
      const dt = Math.min(raw, 0.05);
      last = now;
      const wasDirty = dirty;
      dirty = false;
      if (!reduced) time += dt;
      uniforms.uTime.value = time;

      // the name breathes between first name and family name while it is on screen
      if (!reduced && current.startsWith("name") && prog >= 1) {
        nameClock += dt;
        if (nameClock > FIELD.nameHold[flip ? 1 : 0]) {
          flip = !flip;
          nameClock = 0;
          dirty = true;
        }
      }

      if (built && (wasDirty || dirty || !current)) {
        const key = choose();
        if (key !== current) {
          setScene(key);
          if (!current.startsWith("name")) dropHover();
        }
      }
      if (current) {
        // follow whatever the shape is anchored to (cheap: at most one layout read)
        const p = poseOf(current);
        pose = p;
        applyPose();
        if (prog < 1) prog = Math.min(1, prog + dt / FIELD.morph);
        uniforms.uProg.value = prog;
        shown = Math.min(1, shown + dt * 2.2);
        if (reduced) shown = 1;
        const a = pose.alpha * (light ? LIGHT_ALPHA : 1) * shown;
        uniforms.uAlpha.value += (a - uniforms.uAlpha.value) * ease(3.5, dt);
        uniforms.uDrift.value += (pose.drift - uniforms.uDrift.value) * ease(2, dt);
        uniforms.uSize.value += (baseSize * pose.size - uniforms.uSize.value) * ease(3, dt);
        uniforms.uCap.value += (pose.cap - uniforms.uCap.value) * ease(3, dt);
      }

      // the camera leans toward the pointer; on touch it drifts on its own
      if (!reduced) {
        lean += ((introDone ? 1 : 0) - lean) * Math.min(1, dt * 1.5);
        const tx = (coarse ? Math.sin(time * 0.12) * 0.24 : look.x * 0.36) * lean;
        const ty = (coarse ? Math.cos(time * 0.09) * 0.12 : look.y * 0.22) * lean;
        camera.position.x += (tx - camera.position.x) * Math.min(1, dt * 1.6);
        camera.position.y += (ty - camera.position.y) * Math.min(1, dt * 1.6);
        camera.lookAt(0, 0, 0);
      }
      // a case page tints the field with its accent; on the stage each project brings its own
      if (wasDirty || dirty) {
        if (current.startsWith("project:")) tintWith(stage?.closest<HTMLElement>("[data-tint]")?.dataset.tint, 0.6);
        else tintWith(document.querySelector<HTMLElement>("[data-accent]")?.dataset.accent, 0.9);
      }
      tint.lerp(tintGoal, ease(3, dt));
      uniforms.uTintAmt.value += (tintAmt - uniforms.uTintAmt.value) * ease(2, dt);
      // pointer influence eases in and out
      const on = !reduced && time - lastMove < 2.5 ? 1 : 0;
      uniforms.uMouseOn.value += (on - uniforms.uMouseOn.value) * Math.min(1, dt * 3);
      uniforms.uMouse.value.lerp(target, Math.min(1, dt * 8));
      const sTarget = window.scrollY / H;
      starUniforms.uScroll.value += (sTarget - starUniforms.uScroll.value) * ease(6, dt);
      starUniforms.uAlpha.value += ((light ? 0.6 : 0.95) * shown - starUniforms.uAlpha.value) * ease(3, dt);

      // with motion reduced nothing moves on its own, so only draw when something changed
      if (!reduced || wasDirty || dirty) renderer.render(scene, camera);

      // a device that cannot keep up sheds points rather than frames (at most twice)
      if (!reduced && introDone && shed < 2) {
        frames++;
        if (raw * 1000 > FIELD.slowFrame) slowFrames++;
        if (frames >= 90) {
          if (slowFrames > 45) {
            shed++;
            geo.setDrawRange(0, Math.floor(N * (shed === 1 ? 0.6 : 0.36)));
            starGeo.setDrawRange(0, Math.floor(S * (shed === 1 ? 0.6 : 0.36)));
            baseSize *= 1.15; // fewer points, each a little larger
          }
          frames = slowFrames = 0;
        }
      }
    };

    // pause whenever nobody can see it: tab hidden, or the canvas out of view
    let hidden = document.hidden;
    let offscreen = false;
    let running = false;
    const sync = () => {
      const want = !hidden && !offscreen;
      if (want === running) return;
      running = want;
      if (want) {
        last = performance.now();
        frames = slowFrames = 0;
        touch();
        renderer.setAnimationLoop(frame);
      } else renderer.setAnimationLoop(null);
    };
    const onVis = () => {
      hidden = document.hidden;
      sync();
    };
    document.addEventListener("visibilitychange", onVis);
    const io = new IntersectionObserver(([e]) => {
      offscreen = !e.isIntersecting;
      sync();
    });
    io.observe(host);
    sync();

    return () => {
      renderer.setAnimationLoop(null);
      window.clearTimeout(warming);
      io.disconnect();
      dropHover();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onHoverName);
      window.removeEventListener("scroll", touch);
      window.removeEventListener("themechange", onTheme);
      window.removeEventListener("intro:done", onIntro);
      window.removeEventListener("field:refresh", touch);
      window.removeEventListener("field:write", onWrite);
      document.removeEventListener("visibilitychange", onVis);
      onRoute.current = () => {};
      geo.dispose();
      starGeo.dispose();
      starMat.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [arabicFamily, latinFamily, nameAr, lastAr, fullAr]);

  return <div ref={hostRef} className="field" aria-hidden="true" />;
}

"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import * as THREE from "three";
import { galaxyShape, globeShape, mulberry, nameShape, networkShape, waveShape } from "./shapes";

/* The latent field: one persistent point cloud behind every page. On the home page it
   morphs with the scroll: name → galaxy → signal → globe → federation. */

const vertex = /* glsl */ `
  attribute vec3 aP1;
  attribute vec3 aP2;
  attribute vec3 aP3;
  attribute vec3 aP4;
  attribute vec3 aP5;
  attribute vec3 aP6;
  attribute float aRand;
  attribute float aSize;
  uniform float uTime;
  uniform float uMorph;
  uniform float uNameMix;
  uniform float uCustom;
  uniform float uS6;
  uniform vec3 uO6;
  uniform float uPR;
  uniform float uSize;
  uniform float uAlpha;
  uniform vec4 uS;      // scale for shapes 1..4
  uniform float uS0;
  uniform vec3 uO0;
  uniform vec3 uO1;
  uniform vec3 uO2;
  uniform vec3 uO3;
  uniform vec3 uO4;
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

  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  float hat(float m, float i) { return clamp(1.0 - abs(m - i), 0.0, 1.0); }

  void main() {
    float f = fract(uMorph);
    float m = clamp(uMorph + (aRand - 0.5) * 0.8 * sin(3.14159 * f), 0.0, 4.0);

    // the name dissolves between first name and surname, swirling through depth
    float nm = smoothstep(0.0, 1.0, clamp(uNameMix * 1.7 - aRand * 0.7, 0.0, 1.0));
    float swirl = sin(nm * 3.14159);
    vec3 pn = mix(position, aP5, nm);
    pn.z += swirl * (aRand - 0.5) * 0.9;
    pn.x += swirl * (fract(aRand * 7.31) - 0.5) * 0.22;
    pn.y += swirl * (fract(aRand * 3.17) - 0.5) * 0.12;
    vec3 p0 = pn * uS0 + uO0;

    vec3 p1 = aP1;
    p1.xz = rot(uTime * 0.035 + aRand * 0.02) * p1.xz;
    p1.yz = rot(1.05) * p1.yz;
    p1.xy = rot(-0.35) * p1.xy;
    p1 = p1 * uS.x + uO1;

    vec3 p2 = aP2;
    p2.y += sin(p2.x * 2.4 + uTime * 0.5) * 0.09 + cos(p2.z * 3.0 + uTime * 0.4 + p2.x) * 0.07;
    p2.yz = rot(-0.38) * p2.yz;
    p2 = p2 * uS.y + uO2;

    vec3 p3 = aP3;
    p3.xz = rot(uTime * 0.07) * p3.xz;
    p3.yz = rot(0.38) * p3.yz;
    p3 = p3 * uS.z + uO3;

    vec3 p4 = aP4;
    p4.xz = rot(sin(uTime * 0.12) * 0.5) * p4.xz;
    p4 = p4 * uS.w + uO4;

    vec3 pos = p0 * hat(m, 0.0) + p1 * hat(m, 1.0) + p2 * hat(m, 2.0) + p3 * hat(m, 3.0) + p4 * hat(m, 4.0);

    // a visitor's word: the points leave whatever they were drawing and write it
    float cm = smoothstep(0.0, 1.0, clamp(uCustom * 1.6 - aRand * 0.6, 0.0, 1.0));
    vec3 p6 = aP6 * uS6 + uO6;
    p6.z += sin(cm * 3.14159) * (aRand - 0.5) * 2.2;
    pos = mix(pos, p6, cm);

    // breathing drift, calm on the name, looser elsewhere
    float drift = mix(0.006, 0.03, clamp(uMorph, 0.0, 1.0)) * (1.0 - 0.8 * cm);
    pos += vec3(sin(uTime * 0.35 + aRand * 40.0), cos(uTime * 0.3 + aRand * 23.0), sin(uTime * 0.25 + aRand * 11.0)) * drift;

    // the cursor parts the points
    vec2 d = pos.xy - uMouse;
    float l = length(d);
    float push = smoothstep(uMouseR, 0.0, l) * uMouseOn;
    pos.xy += normalize(d + 1e-4) * push * uMouseR * 0.36;
    pos.z += push * 0.9;

    // a click sends a shockwave through the field
    float st = uTime - uShock.z;
    float glow = 0.0;
    if (st > 0.0 && st < 2.6) {
      vec2 sd = pos.xy - uShock.xy;
      float sl = length(sd);
      float band = exp(-pow((sl - st * 2.4) * 1.8, 2.0));
      float amp = band * (1.0 - st / 2.6);
      pos.xy += normalize(sd + 1e-4) * amp * 0.35;
      pos.z += amp * 0.9;
      glow = amp;
    }

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(uSize * aSize * uPR * (10.0 / -mv.z) * (1.0 + glow * 0.8 + push * 0.6), 9.0 * uPR);

    vec3 col = aRand < 0.2 ? uCc : (aRand < 0.68 ? uCa : uCb);
    col = mix(col, uTint, uTintAmt * (aRand < 0.68 ? 0.85 : 0.4));
    vColor = col * (1.0 + glow * 0.5 + push * 0.2);
    float tw = 0.82 + 0.18 * sin(uTime * 0.9 + aRand * 60.0);
    // depth fog: points far from the focal plane soften
    tw *= clamp(1.0 - abs(-mv.z - 10.0) * 0.14, 0.4, 1.0);
    vAlpha = uAlpha * tw * (0.5 + 0.5 * smoothstep(0.4, 1.6, aSize));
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

export default function LatentField({ arabicFamily, latinFamily, nameAr, lastAr }: { arabicFamily: string; latinFamily: string; nameAr: string; lastAr: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const retint = useRef<() => void>(() => {});

  useEffect(() => {
    pathRef.current = pathname;
    // the new page sets its accent on <main data-accent>; give it a frame to mount
    const id = window.setTimeout(() => retint.current(), 60);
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
    const N = small ? 7000 : coarse ? 10000 : 16000;
    const PR = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75);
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
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("aP1", new THREE.BufferAttribute(galaxyShape(N, r), 3));
    geo.setAttribute("aP2", new THREE.BufferAttribute(waveShape(N, r), 3));
    geo.setAttribute("aP3", new THREE.BufferAttribute(globeShape(N, r), 3));
    geo.setAttribute("aP4", new THREE.BufferAttribute(networkShape(N, r), 3));
    geo.setAttribute("aP5", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("aP6", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 1));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);

    const uniforms = {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uNameMix: { value: 0 },
      uCustom: { value: 0 },
      uS6: { value: 1 },
      uO6: { value: new THREE.Vector3() },
      uPR: { value: PR },
      uSize: { value: small ? 2.3 : 2.0 },
      uAlpha: { value: 0 },
      uS0: { value: 1 },
      uS: { value: new THREE.Vector4(1, 1, 1, 1) },
      uO0: { value: new THREE.Vector3() },
      uO1: { value: new THREE.Vector3() },
      uO2: { value: new THREE.Vector3() },
      uO3: { value: new THREE.Vector3() },
      uO4: { value: new THREE.Vector3() },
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

    const S = small ? 1500 : coarse ? 2200 : 3400;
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
    };
    recolour();
    window.addEventListener("themechange", recolour);
    const onTheme = () => retint.current();
    window.addEventListener("themechange", onTheme);

    let nameH = 0.4;
    let built = false;
    const buildName = async () => {
      const fam = `${arabicFamily}, "Noto Kufi Arabic", "Segoe UI", Tahoma, sans-serif`;
      try {
        await Promise.race([document.fonts.load(`700 120px ${arabicFamily}`, nameAr + lastAr), new Promise((res) => setTimeout(res, 2500))]);
      } catch {}
      const first = nameShape(N, nameAr, fam, mulberry(7));
      const second = nameShape(N, lastAr, fam, mulberry(11));
      // both words share one frame: the taller one sets the scale
      const k = Math.min(1, (1.2 * first.height) / Math.max(second.height, 0.05));
      for (let i = 0; i < second.points.length; i++) second.points[i] *= k;
      nameH = Math.max(first.height, second.height * k);
      (geo.getAttribute("position") as THREE.BufferAttribute).copyArray(first.points);
      geo.getAttribute("position").needsUpdate = true;
      (geo.getAttribute("aP5") as THREE.BufferAttribute).copyArray(second.points);
      geo.getAttribute("aP5").needsUpdate = true;
      built = true;
      layout();
      window.__fieldReady = true;
      window.dispatchEvent(new Event("latent:ready"));
    };

    // --- a word written by the visitor (the contact section asks for their name) ---
    let customH = 0.4;
    let customText = "";
    let customShown = "";
    const writeCustom = (text: string) => {
      const arabicFirst = /[֐-ࣿ]/.test(text);
      const fam = arabicFirst ? `${arabicFamily}, ${latinFamily}, "Segoe UI", sans-serif` : `${latinFamily}, ${arabicFamily}, "Segoe UI", sans-serif`;
      const shape = nameShape(N, text, fam, mulberry(23), arabicFirst ? "700" : "italic 500");
      customH = Math.max(0.12, shape.height);
      (geo.getAttribute("aP6") as THREE.BufferAttribute).copyArray(shape.points);
      geo.getAttribute("aP6").needsUpdate = true;
      customShown = text;
      layout();
    };
    const onWrite = (e: Event) => {
      customText = ((e as CustomEvent<{ text: string }>).detail?.text ?? "").slice(0, 24);
    };
    window.addEventListener("field:write", onWrite);

    // --- layout: where each shape lives for this viewport -------------------
    let W = 1, H = 1, hw = 1, hh = 1;
    const layout = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      renderer.setSize(W, H, false);
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      hh = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z;
      hw = hh * camera.aspect;
      const wide = W / H > 1.05;
      // name: upper right on wide screens, top centre on tall ones
      let s0 = wide ? hw * 0.46 : hw * 0.84;
      s0 = Math.min(s0, (hh * (wide ? 0.5 : 0.42)) / Math.max(0.2, nameH));
      uniforms.uS0.value = s0;
      starUniforms.uSpan.value.set(hw, hh);
      uniforms.uO0.value.set(wide ? hw * 0.42 : 0, wide ? hh * 0.4 : hh * 0.5, 0);
      const m = Math.min(hw, hh);
      uniforms.uS.value.set(m * 1.0, hw * 0.95, m * 0.82, wide ? m * 1.25 : m * 0.95);
      uniforms.uO1.value.set(wide ? hw * 0.25 : 0, wide ? 0 : hh * 0.1, -1);
      uniforms.uO2.value.set(0, -hh * 0.42, 0);
      uniforms.uO3.value.set(wide ? hw * 0.52 : 0, wide ? -hh * 0.05 : hh * 0.3, -0.5);
      uniforms.uO4.value.set(0, wide ? 0 : hh * 0.12, -0.5);
      uniforms.uMouseR.value = m * (coarse ? 0.32 : 0.26);
      uniforms.uS6.value = Math.min(hw * (wide ? 0.62 : 0.86), (hh * 0.3) / customH);
      uniforms.uO6.value.set(0, hh * (wide ? 0.36 : 0.4), 0);
    };
    layout();
    window.addEventListener("resize", layout);
    buildName();

    // --- pointer -------------------------------------------------------------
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
      lastMove = uniforms.uTime.value;
    };
    const shock = new THREE.Vector2();
    const probe = new THREE.Vector2();
    let cycleOffset = 0;
    const cyclePos = () => (((uniforms.uTime.value + cycleOffset) % 11) + 11) % 11;
    const overName = (cx: number, cy: number) => {
      if (pathRef.current !== "/" || uniforms.uMorph.value > 0.3 || !built) return false;
      toWorld(cx, cy, probe);
      const o = uniforms.uO0.value;
      const s0 = uniforms.uS0.value;
      return Math.abs(probe.x - o.x) < s0 * 1.05 && Math.abs(probe.y - o.y) < s0 * nameH * 0.5 + s0 * 0.12;
    };
    let hoverName = false;
    const onDown = (e: PointerEvent) => {
      if (reduced) return;
      toWorld(e.clientX, e.clientY, shock);
      uniforms.uShock.value.set(shock.x, shock.y, uniforms.uTime.value);
      if (overName(e.clientX, e.clientY)) {
        // jump the 11 s cycle to the start of the morph toward the other name
        const c = cyclePos();
        const showingSurname = c >= 5 && c < 9.4;
        cycleOffset += (showingSurname ? 9.4 : 5) - c;
      }
    };
    const onHoverName = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const over = overName(e.clientX, e.clientY);
      if (over !== hoverName) {
        hoverName = over;
        document.documentElement.style.cursor = over ? "pointer" : "";
      }
    };
    window.addEventListener("pointermove", onHoverName, { passive: true });
    // scrolling away from the name drops the label even if the pointer stays still
    const onScrollName = () => {
      if (hoverName && (window.scrollY > H * 0.2 || pathRef.current !== "/")) {
        hoverName = false;
        document.documentElement.style.cursor = "";
      }
    };
    window.addEventListener("scroll", onScrollName, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });

    // --- tint per page ---------------------------------------------------------
    const tint = uniforms.uTint.value;
    let tintAmt = 0;
    retint.current = () => {
      const el = document.querySelector<HTMLElement>("[data-accent]");
      if (el?.dataset.accent) {
        tint.set(el.dataset.accent);
        // soft accents disappear on paper: deepen them in the light theme
        if (document.documentElement.dataset.theme === "light") tint.lerp(new THREE.Color("#1c1d33"), 0.38);
        tintAmt = 0.9;
      } else tintAmt = 0;
    };
    retint.current();

    // --- scroll → morph ---------------------------------------------------------
    const morphTarget = () => {
      const path = pathRef.current;
      if (path.startsWith("/work/")) return 1;
      if (path !== "/") return 3;
      const secs = document.querySelectorAll<HTMLElement>("[data-shape]");
      let m = 0;
      secs.forEach((s, i) => {
        if (i === 0) return;
        const top = s.getBoundingClientRect().top;
        m += Math.min(1, Math.max(0, (H * 0.85 - top) / (H * 0.6)));
      });
      return Math.min(4, m);
    };

    // --- loop ------------------------------------------------------------------
    let last = performance.now();
    let running = true;
    let intro = 0;
    const frame = () => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!reduced) uniforms.uTime.value += dt;
      const mt = morphTarget();
      const u = uniforms.uMorph;
      u.value += (mt - u.value) * (reduced ? 1 : Math.min(1, dt * 3.2));
      // fade in once the name exists, then dim away from the hero so text stays readable
      if (built) intro = Math.min(1, intro + dt * 0.8);
      const home = pathRef.current === "/";
      const away = home ? Math.min(1, Math.max(u.value, window.scrollY / (H * 0.9))) : 1;
      // first name, then surname, then back: an 11 s breath, only while the name is on screen
      if (!reduced && home && u.value < 0.3) {
        const c = cyclePos();
        const goal = c < 5 ? 0 : c < 6.6 ? (c - 5) / 1.6 : c < 9.4 ? 1 : 1 - (c - 9.4) / 1.6;
        uniforms.uNameMix.value += (goal - uniforms.uNameMix.value) * Math.min(1, dt * 6);
      } else uniforms.uNameMix.value += (0 - uniforms.uNameMix.value) * Math.min(1, dt * 2);
      // the camera leans toward the pointer; on touch it drifts on its own
      if (!reduced) {
        const tx = coarse ? Math.sin(uniforms.uTime.value * 0.12) * 0.3 : look.x * 0.5;
        const ty = coarse ? Math.cos(uniforms.uTime.value * 0.09) * 0.15 : look.y * 0.3;
        camera.position.x += (tx - camera.position.x) * Math.min(1, dt * 1.6);
        camera.position.y += (ty - camera.position.y) * Math.min(1, dt * 1.6);
        camera.lookAt(0, 0, 0);
      }
      // the visitor's word: dissolve the old one before the new one forms
      const uc = uniforms.uCustom;
      const want = home && built ? customText : "";
      let goal = want ? 1 : 0;
      if (want !== customShown) {
        if (uc.value < 0.3 || !customShown) {
          if (want) writeCustom(want);
          else customShown = "";
        } else goal = want ? 0.2 : 0;
      }
      uc.value += (goal - uc.value) * (reduced ? 1 : Math.min(1, dt * 3.4));
      let a = (1 - away * (light ? 0.68 : 0.62)) * intro * (light ? 0.78 : 1);
      a += ((light ? 0.9 : 1) * intro - a) * Math.min(1, uc.value * 1.4);
      uniforms.uAlpha.value += (a - uniforms.uAlpha.value) * Math.min(1, dt * 4);
      uniforms.uTintAmt.value += (tintAmt - uniforms.uTintAmt.value) * Math.min(1, dt * 2);
      // pointer influence eases in and out
      const on = uniforms.uTime.value - lastMove < 2.5 ? 1 : 0;
      uniforms.uMouseOn.value += (on - uniforms.uMouseOn.value) * Math.min(1, dt * 3);
      uniforms.uMouse.value.lerp(target, Math.min(1, dt * 8));
      const sTarget = window.scrollY / H;
      starUniforms.uScroll.value += (sTarget - starUniforms.uScroll.value) * Math.min(1, dt * 6);
      starUniforms.uAlpha.value += ((light ? 0.6 : 0.95) * intro - starUniforms.uAlpha.value) * Math.min(1, dt * 3);
      renderer.render(scene, camera);
    };
    renderer.setAnimationLoop(frame);
    const onVis = () => {
      if (document.hidden && running) {
        renderer.setAnimationLoop(null);
        running = false;
      } else if (!document.hidden && !running) {
        last = performance.now();
        renderer.setAnimationLoop(frame);
        running = true;
      }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", layout);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onHoverName);
      window.removeEventListener("scroll", onScrollName);
      window.removeEventListener("themechange", recolour);
      window.removeEventListener("themechange", onTheme);
      window.removeEventListener("field:write", onWrite);
      document.removeEventListener("visibilitychange", onVis);
      geo.dispose();
      starGeo.dispose();
      starMat.dispose();
      material.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [arabicFamily, latinFamily, nameAr, lastAr]);

  return <div ref={hostRef} className="field" aria-hidden="true" />;
}

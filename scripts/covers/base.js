/* Shared helpers for the cover boards.
   ?v=cover renders the title card; ?v=f1 / ?v=f2 renders the main / side window full-frame. */
const VIEW = new URLSearchParams(location.search).get("v") || "cover";

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NS = "http://www.w3.org/2000/svg";
function S(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
function svg(parent, w, h) {
  return S("svg", { viewBox: `0 0 ${w} ${h}`, width: "100%", height: "100%", preserveAspectRatio: "xMidYMid meet" }, parent);
}

const ICON = (slug) => `url(https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${slug}.svg)`;
function stack(el, items) {
  el.innerHTML = items
    .map((it) => (it.icon ? `<span><i style="--icon:${ICON(it.icon)}"></i></span>` : `<span><b>${it.text}</b></span>`))
    .join("");
}

function applyView() {
  document.body.classList.add(VIEW === "cover" ? "cover" : "fig");
  if (VIEW === "cover") return;
  document.querySelector(".copy")?.remove();
  const keep = VIEW === "f1" ? ".main" : ".side";
  document.querySelectorAll(".win").forEach((w) => {
    if (!w.matches(keep)) w.remove();
  });
  const w = document.querySelector(keep);
  const [ow, oh] = (window.FIG && window.FIG[VIEW]) || (VIEW === "f1" ? [1060, 700] : [560, 360]);
  const z = Math.min(1680 / ow, 912 / oh);
  w.style.width = ow + "px";
  w.style.height = oh + "px";
  w.style.zoom = z;
  w.style.left = (1800 / z - ow) / 2 + "px";
  w.style.top = (1012 / z - oh) / 2 + "px";
}

window.addEventListener("load", () => {
  applyView();
  document.fonts.ready.then(() => document.body.setAttribute("data-ready", "1"));
});

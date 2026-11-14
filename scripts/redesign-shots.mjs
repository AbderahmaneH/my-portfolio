// Review screenshots for the redesign, one folder per phase.
//
//   node scripts/redesign-shots.mjs phase-1            1440 + 390, light + dark
//   node scripts/redesign-shots.mjs phase-5 --tablet   adds 768
//   node scripts/redesign-shots.mjs phase-5 --widths=768 --themes=dark   one slice of it
//
// Needs the dev server (or `npm start`) running; override the address with SITE_URL.
// Playwright is not a project dependency: it is taken from the project if someone
// installs it, otherwise from the npx cache the Playwright MCP server leaves behind.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);

function loadPlaywright() {
  try {
    return require("playwright");
  } catch {}
  const npx = join(homedir(), "AppData/Local/npm-cache/_npx");
  const alt = join(homedir(), ".npm/_npx");
  for (const base of [npx, alt]) {
    if (!existsSync(base)) continue;
    for (const d of readdirSync(base)) {
      const p = join(base, d, "node_modules/playwright");
      if (existsSync(p)) return require(p);
    }
  }
  throw new Error("Playwright not found. Run `npx playwright --version` once, or install it.");
}

const { chromium } = loadPlaywright();
const phase = process.argv[2] || "phase-x";
const tablet = process.argv.includes("--tablet");
const URL = process.env.SITE_URL || "http://localhost:3210/";
const out = join(root, "redesign-screenshots", phase);
mkdirSync(out, { recursive: true });

// --widths=1440,390 and --themes=dark narrow a run (handy on a machine short of memory)
const pick = (flag) => process.argv.find((a) => a.startsWith(`--${flag}=`))?.split("=")[1].split(",");
const widths = pick("widths")?.map(Number);
const SIZES = [
  { w: 1440, h: 900 },
  ...(tablet || widths?.includes(768) ? [{ w: 768, h: 1024, touch: true }] : []),
  { w: 390, h: 844, touch: true, dpr: 2 },
].filter((s) => !widths || widths.includes(s.w));
const THEMES = ["light", "dark"].filter((t) => !pick("themes") || pick("themes").includes(t));

/* Where the viewport stops for the per-section shots. `at` is the fraction of the
   viewport height the element's top should sit at. */
const STOPS = [
  { name: "hero", sel: ".hero", at: 0 },
  { name: "places", sel: ".places", at: 0.45 },
  { name: "work-head", sel: "#work", at: 0.1 },
  { name: "work-card-1", sel: ".pcard:nth-of-type(1)", at: 0.12 },
  { name: "work-card-2", sel: ".pcard:nth-of-type(2)", at: 0.12 },
  { name: "work-card-4", sel: ".pcard:nth-of-type(4)", at: 0.12 },
  { name: "work-card-6", sel: ".pcard:nth-of-type(6)", at: 0.12 },
  { name: "work-card-8", sel: ".pcard:nth-of-type(8)", at: 0.12 },
  { name: "work-more", sel: ".more", at: 0.3 },
  { name: "lab", sel: "#lab", at: 0.08 },
  { name: "numbers", sel: ".numbers", at: 0.08 },
  { name: "experience", sel: "#experience", at: 0.08 },
  { name: "about", sel: "#about", at: 0.08 },
  { name: "about-portrait", sel: ".about__grid", at: 0.1 },
  { name: "contact", sel: "#contact", at: 0 },
  { name: "footer", sel: ".site-footer", at: 0.85 },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch() {
  for (const channel of ["chrome", "msedge"]) {
    try {
      return await chromium.launch({ channel });
    } catch {}
  }
  return chromium.launch();
}

const browser = await launch();
for (const size of SIZES) {
  for (const theme of THEMES) {
    const ctx = await browser.newContext({
      viewport: { width: size.w, height: size.h },
      deviceScaleFactor: size.dpr ?? 1,
      isMobile: !!size.touch,
      hasTouch: !!size.touch,
      colorScheme: theme,
    });
    await ctx.addInitScript((t) => {
      try {
        localStorage.setItem("theme", t);
        sessionStorage.setItem("seen-intro", "1");
      } catch {}
    }, theme);
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(URL, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
    await sleep(2600);

    const scrollTo = (y) =>
      page.evaluate((y) => {
        if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true });
        else window.scrollTo(0, y);
      }, y);
    const tag = `${size.w}-${theme}`;

    let i = 0;
    for (const stop of STOPS) {
      // sticky cards report their stuck position, so walk to them from their parent
      const y = await page.evaluate(
        ({ sel, at }) => {
          const el = document.querySelector(sel);
          if (!el) return null;
          let top = 0;
          for (let n = el; n; n = n.offsetParent) top += n.offsetTop;
          // a sticky card is shot at the moment it lands in its slot
          const cs = getComputedStyle(el);
          if (cs.position === "sticky") return Math.max(0, Math.round(top - (parseFloat(cs.top) || 0) + 2));
          return Math.max(0, Math.round(top - innerHeight * at));
        },
        stop,
      );
      i++;
      if (y === null) continue;
      await scrollTo(y);
      await sleep(2300); // long enough for a particle morph to settle
      await page.screenshot({ path: join(out, `${tag}-${String(i).padStart(2, "0")}-${stop.name}.png`) });
    }

    // every reveal has now fired; take the long page from the top
    await scrollTo(0);
    await sleep(1500);
    await page.screenshot({ path: join(out, `${tag}-full.png`), fullPage: true });
    console.log(`${tag}: ${i} stops + full page${errors.length ? ` · ${errors.length} console error(s): ${errors.slice(0, 3).join(" | ")}` : " · console clean"}`);
    await ctx.close();
  }
}
await browser.close();
console.log(`Saved to ${out}`);

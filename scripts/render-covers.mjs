// Renders every board in scripts/covers/*.html to public/work/<slug>/*.webp with a local
// headless Chrome/Edge, then frames real project material (diagrams, slides, the data
// collector) as figures. PNG -> WebP goes through Python Pillow (+ PyMuPDF for slides).
//
// A board picks its outputs with <meta name="views" content="cover=cover f1=fig-1 f2=fig-2">.
// Usage: node scripts/render-covers.mjs [slug ...]
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const boards = join(root, "scripts", "covers");
// the project sources live next to the portfolio on the author's machine
const projects = process.env.PROJECTS_DIR || resolve(root, "..");

const BROWSERS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const chrome = BROWSERS.find((p) => existsSync(p));
if (!chrome) throw new Error("No Chrome/Edge found. Set CHROME_PATH.");

const shoot = (url, png, w = 1800, h = 1012) =>
  execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${w},${h}`, "--virtual-time-budget=6000", `--screenshot=${png}`, url], { stdio: "ignore" });

const py = (code) => execFileSync("python", ["-c", code], { stdio: "inherit" });

/* Real material, framed on a calm paper card at 1800×1012. */
const REAL = {
  "federated/fig-2": { image: "Privacy-Preserving-Face-Recognition-using-Federated-Learning/assets/federated-learning-workflow.png" },
  "urban/fig-2": { pdf: "urban-sprawl-multidecadal-analysis/urban_sprawl_presentation.pdf", page: 6 },
  "nosql/fig-1": { image: "NoSQL-Injection/Docs/architecture.png" },
  "nosql/fig-2": { image: "NoSQL-Injection/Docs/flow.png" },
  "campus/fig-1": { html: "mldatagathering/index.html", w: 1200, h: 720, css: "#httpsWarning{display:none!important}" },
};

function frame(src, out) {
  py(`
from PIL import Image, ImageDraw, ImageFilter
W, H, PAD = 1800, 1012, 70
im = Image.open(r"${src}").convert("RGB")
bg = Image.new("RGB", (W, H), "#EFECE5")
im.thumbnail((W - 2 * PAD, H - 2 * PAD), Image.LANCZOS)
x, y = (W - im.width) // 2, (H - im.height) // 2
sh = Image.new("L", (W, H), 0)
ImageDraw.Draw(sh).rounded_rectangle((x + 6, y + 18, x + im.width + 6, y + im.height + 18), 22, fill=70)
bg.paste(Image.new("RGB", (W, H), "#B9B2A5"), (0, 0), sh.filter(ImageFilter.GaussianBlur(26)))
m = Image.new("L", im.size, 0)
ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), 16, fill=255)
bg.paste(im, (x, y), m)
bg.save(r"${out}", "WEBP", quality=90, method=6)
`);
}

const only = process.argv.slice(2);
const slugs = readdirSync(boards)
  .filter((f) => f.endsWith(".html"))
  .map((f) => f.replace(/\.html$/, ""))
  .filter((s) => !only.length || only.includes(s));

for (const slug of slugs) {
  const out = join(root, "public", "work", slug);
  mkdirSync(out, { recursive: true });
  const html = readFileSync(join(boards, slug + ".html"), "utf8");
  const meta = html.match(/<meta name="views" content="([^"]+)"/)?.[1] ?? "cover=cover f1=fig-1 f2=fig-2";
  for (const pair of meta.split(/\s+/)) {
    const [v, name] = pair.split("=");
    const png = join(out, `${name}.png`);
    shoot(`${pathToFileURL(join(boards, slug + ".html")).href}?v=${v}`, png);
    py(`from PIL import Image; Image.open(r"${png}").convert("RGB").save(r"${png.replace(/\.png$/, ".webp")}", "WEBP", quality=88, method=6)`);
    rmSync(png);
    console.log(`✓ ${slug}/${name}.webp`);
  }
  for (const [key, spec] of Object.entries(REAL)) {
    const [s, name] = key.split("/");
    if (s !== slug) continue;
    const dest = join(out, `${name}.webp`);
    const tmp = join(out, `${name}.src.png`);
    if (spec.image) {
      const p = join(projects, spec.image);
      if (!existsSync(p)) { console.warn(`! missing ${p}`); continue; }
      frame(p, dest);
    } else if (spec.pdf) {
      const p = join(projects, spec.pdf);
      if (!existsSync(p)) { console.warn(`! missing ${p}`); continue; }
      py(`import pymupdf; d = pymupdf.open(r"${p}"); d[${spec.page - 1}].get_pixmap(dpi=200).save(r"${tmp}")`);
      frame(tmp, dest);
    } else if (spec.html) {
      const p = join(projects, spec.html);
      if (!existsSync(p)) { console.warn(`! missing ${p}`); continue; }
      // a local copy with any cosmetic overrides (e.g. a "served over HTTP" banner)
      const copy = join(tmpdir(), `board-${slug}-${name}.html`);
      writeFileSync(copy, readFileSync(p, "utf8").replace("</head>", `<style>${spec.css ?? ""}</style></head>`));
      shoot(pathToFileURL(copy).href, tmp, spec.w, spec.h);
      rmSync(copy);
      frame(tmp, dest);
    }
    if (existsSync(tmp)) rmSync(tmp);
    console.log(`✓ ${slug}/${name}.webp (real)`);
  }
}

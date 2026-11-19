// Builds the CV and prints it to public/Abderrahmane-Hababela-CV.pdf with a local headless
// Chrome/Edge. Run: npm run cv
//
// One A4 page, on purpose. Contact details, education, skills and languages come from
// src/content/site.ts; the wording of the CV itself lives here, because a CV is written
// shorter and more factual than the site. Projects are ordered data and ML first.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { PERSON, PROJECTS, LANGUAGES } = await import(pathToFileURL(join(root, "src/content/site.ts")).href);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const host = (u) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");
const repo = (slug) => PROJECTS.find((p) => p.slug === slug)?.links?.[0]?.href;

/* ---------------------------------------------------------------- content */

const PROFILE =
  "AI engineering student at ENSIA and software developer at Yantic. I take data from raw to useful: collecting and cleaning it, building pipelines and features, training and evaluating models, and shipping the software around them.";

const EXPERIENCE = [
  {
    org: "Yantic Technology",
    role: "Software Developer",
    when: "Jul 2026 – present",
    where: "Algiers",
    points: [
      "Co-develop <b>Yantic Pro</b>, the company's offline-first Flutter app for security installers: a local cache and an ordered write queue that syncs on reconnect, PostgreSQL row-level security, push notifications raised by database triggers.",
      "On <b>SmartStock</b>, the company's ERP: built the single export engine that streams any table or business document to PDF and Excel (Arabic included), and daily AES-256-GCM encrypted backups with rolling retention and an off-machine copy.",
    ],
  },
  {
    org: "Sonatrach, RIZ Arzew",
    role: "IT Intern",
    when: "Sep – Oct 2026",
    where: "Arzew",
    points: ["IT service of the industrial-zone directorate: user support, workstation preparation, and account and access-rights management. Rated « Très bien » by my supervisor."],
  },
];

const PROJECTS_CV = [
  {
    name: "Urban Sprawl in Four Algerian Cities",
    tag: "Remote sensing · co-author, team of 4",
    year: "2026",
    link: repo("urban"),
    points: [
      "Landsat pipeline on Google Earth Engine for Algiers, Oran, Sétif and Ghardaïa at four epochs (2000–2024): cloud-filtered composites, spectral indices (NDBI, NDVI, SWIR, thermal), GHSL built-up labels.",
      "One global XGBoost classifier trained on <b>1.49 M labelled pixels</b>: <b>88.6% test accuracy</b>, F1 0.89. Maps cleaned by morphological filtering and temporal persistence, then turned into growth and fragmentation metrics.",
    ],
    stack: "Python · Earth Engine · XGBoost · Pandas",
  },
  {
    name: "FPL Assistant",
    tag: "Sports analytics · data and models",
    year: "2026",
    link: PROJECTS.find((p) => p.slug === "fpl")?.links?.[0]?.href,
    points: [
      "Built the data pipeline: <b>nine seasons</b> of Fantasy Premier League history merged with FBref statistics into one player-by-gameweek table.",
      "Trained and tuned the tree ensembles (Random Forest, XGBoost, LightGBM) that forecast every player's points; a linear program turns the forecasts into a squad.",
    ],
    stack: "Python · LightGBM · XGBoost · PuLP",
  },
  {
    name: "Amphi Locator",
    tag: "Indoor positioning · built the data collection",
    year: "2026",
    link: "https://github.com/AbderahmaneH/mldatagathering",
    points: [
      "Built the web tool the team used to collect a labelled dataset in ENSIA's amphitheatres (GPS fix and accuracy, room or outside, Wi-Fi RSSI from four access points), the data behind a model that places a phone in one of eight stacked amphitheatres, with GPS-noise handling and outside detection.",
    ],
    stack: "JavaScript · Geolocation · Python",
  },
  {
    name: "Private Faces",
    tag: "Federated learning · team of 5",
    year: "2026",
    link: repo("federated"),
    points: ["Face recognition trained across devices without ever centralising a photo: FaceNet backbone, positive-only local loss, weighted FedAvg and a spreadout regulariser that keeps identities apart."],
    stack: "PyTorch · Flower",
  },
];

const ALSO = [
  { name: "QNow", what: "Flutter queue app with live waiting lists; main contributor in a team of four.", stack: "Flutter · Supabase · FCM", link: repo("qnow") },
  { name: "No SQL, But Injection", what: "Python scanner that finds NoSQL injections, with a MongoDB testbed.", stack: "Python · Node.js · MongoDB", link: repo("nosql") },
];

const SKILLS = [
  { group: "Data & ML", items: ["Python", "Pandas", "scikit-learn", "XGBoost", "LightGBM", "PyTorch", "Flower", "Google Earth Engine", "Time series (ARIMA)", "Jupyter"] },
  { group: "Databases", items: ["SQL", "PostgreSQL", "SQLite", "MongoDB", "Supabase", "Prisma"] },
  { group: "Software", items: ["TypeScript", "Node.js", "NestJS", "Next.js", "Flutter / Dart", "C / C++", "R"] },
  { group: "Tools", items: ["Git", "Docker", "Linux", "LaTeX"] },
];

const COURSEWORK = ["Machine Learning", "Data Mining", "Time Series Analysis", "Operational Research", "Relational Algebra", "Network Security"];

/* ---------------------------------------------------------------- layout */

const icon = {
  mail: '<path d="M3 6h18v12H3z"/><path d="m3 7 9 6 9-6"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  gh: '<path d="M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5a3 3 0 0 0-.9-2.4c3-.3 6-1.5 6-6.6a5 5 0 0 0-1.4-3.6 4.7 4.7 0 0 0-.1-3.6s-1.1-.3-3.7 1.4a12.8 12.8 0 0 0-6.6 0C5.7 1 4.6 1.3 4.6 1.3a4.7 4.7 0 0 0-.1 3.6A5 5 0 0 0 3 8.5c0 5 3 6.3 6 6.6a3 3 0 0 0-.9 2.4V21"/>',
  in: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
};
const ic = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icon[k]}</svg>`;
const h2 = (t) => `<h2>${esc(t)}</h2>`;
const link = (href, text) => `<a href="${href}">${esc(text ?? host(href))}</a>`;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<title>${esc(PERSON.name)}, CV</title>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..700,0..100;1,9..144,300..700,0..100&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&family=Reem+Kufi:wght@600&display=block" rel="stylesheet" />
<style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
:root { --ink:#1C1D33; --muted:#53556C; --dim:#6E7088; --acc:#5B4FC4; --acc2:#A35A37; --line:#E3DFEA; --soft:#F5F2F8; }
html, body { width: 210mm; }
body { font-family: "Geist", sans-serif; font-size: 8.5pt; line-height: 1.42; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
a { color: inherit; text-decoration: none; }
b { font-weight: 600; }
.page { width: 210mm; height: 297mm; padding: 12mm 12.5mm 10mm; display: flex; flex-direction: column; overflow: hidden; }

/* header */
header { display: grid; grid-template-columns: 25mm 1fr; gap: 6mm; align-items: center; }
.photo { width: 25mm; height: 25mm; border-radius: 3mm; overflow: hidden; background: var(--soft); }
.photo img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 30%; }
.name { font-family: "Fraunces", serif; font-variation-settings: "SOFT" 100, "opsz" 144; font-weight: 420; font-size: 25pt; line-height: 1; letter-spacing: -.025em; display: flex; align-items: baseline; gap: 3.5mm; flex-wrap: wrap; }
.name em { font-weight: 320; color: var(--acc); }
.name .ar { font-family: "Reem Kufi", sans-serif; font-style: normal; font-weight: 600; font-size: 11pt; letter-spacing: 0; color: var(--acc); word-spacing: .3em; }
.role { margin-top: 1.6mm; font-size: 9.6pt; font-weight: 500; color: var(--muted); }
.contact { margin-top: 2.6mm; display: flex; flex-wrap: wrap; gap: 1.2mm 4.2mm; font-size: 7.7pt; }
.contact span { display: inline-flex; align-items: center; gap: 1.3mm; white-space: nowrap; }
.contact svg { width: 3.1mm; height: 3.1mm; color: var(--acc); flex: none; }
.profile { margin-top: 5.5mm; font-size: 9pt; line-height: 1.5; color: #2A2B45; padding: 2.6mm 0 2.6mm 3.6mm; border-left: 1.3pt solid var(--acc); }

/* body */
.cols { margin-top: 5.5mm; flex: 1; display: grid; grid-template-columns: 1fr 52mm; gap: 8mm; }
h2 { font-family: "Geist Mono", monospace; font-weight: 500; font-size: 6.9pt; letter-spacing: .18em; text-transform: uppercase; color: var(--acc); margin-bottom: 2.4mm; display: flex; align-items: center; gap: 2.4mm; }
h2::after { content: ""; flex: 1; height: .6pt; background: var(--line); }
section + section { margin-top: 5mm; }

.item { break-inside: avoid; }
.item + .item { margin-top: 3.4mm; }
.top { display: flex; justify-content: space-between; align-items: baseline; gap: 3mm; }
.what { font-family: "Fraunces", serif; font-variation-settings: "SOFT" 100; font-weight: 560; font-size: 10.4pt; line-height: 1.2; }
.what em { font-family: "Geist", sans-serif; font-style: normal; font-weight: 500; font-size: 8.3pt; color: var(--muted); }
.when { font-family: "Geist Mono", monospace; font-size: 6.9pt; color: var(--muted); white-space: nowrap; }
.tag { font-size: 7.4pt; color: var(--acc2); margin-top: .3mm; }
.tag a { color: var(--acc); }
.item ul { margin-top: 1.1mm; padding-left: 3.3mm; }
.item li { margin-top: .6mm; }
.item li::marker { color: var(--acc); }
.stack { font-family: "Geist Mono", monospace; font-size: 6.7pt; color: var(--dim); }
.when a, .go { color: var(--acc); font-family: "Geist Mono", monospace; font-size: 6.7pt; font-weight: 400; }
.also li { list-style: none; display: grid; grid-template-columns: 30mm 1fr; gap: 3mm; padding: 1.1mm 0; border-top: .6pt solid var(--line); }
.also li:last-child { border-bottom: .6pt solid var(--line); }
.also b { font-weight: 600; }
.also small { font-family: "Geist Mono", monospace; font-size: 6.7pt; color: var(--dim); }

aside { font-size: 8pt; }
.edu + .edu { margin-top: 2.6mm; }
.edu b { display: block; font-family: "Fraunces", serif; font-variation-settings: "SOFT" 100; font-weight: 560; font-size: 9.2pt; line-height: 1.25; }
.edu span { display: block; color: var(--muted); font-size: 7.8pt; }
.edu small { display: block; font-family: "Geist Mono", monospace; font-size: 6.8pt; color: var(--acc2); margin-top: .4mm; }
.course { margin-top: 2.6mm; color: var(--muted); font-size: 7.6pt; line-height: 1.5; }
.course b { color: var(--ink); font-weight: 600; }
.sk + .sk { margin-top: 2.2mm; }
.sk b { display: block; font-size: 7.6pt; margin-bottom: .4mm; }
.sk p { color: var(--muted); font-size: 7.6pt; line-height: 1.5; }
.langs li { list-style: none; display: flex; justify-content: space-between; padding: .9mm 0; border-bottom: .5pt solid var(--line); }
.langs li span { color: var(--muted); font-size: 7.4pt; }

footer { margin-top: auto; padding-top: 3mm; display: flex; justify-content: space-between; font-family: "Geist Mono", monospace; font-size: 6.5pt; color: var(--dim); }
</style></head>
<body><div class="page">
  <header>
    <div class="photo"><img src="../../public${PERSON.portrait}" alt="" /></div>
    <div>
      <h1 class="name"><span>${esc(PERSON.first)} <em>${esc(PERSON.last)}</em></span><span class="ar" lang="ar" dir="rtl">${esc(PERSON.fullAr)}</span></h1>
      <p class="role">AI Engineering Student · Machine Learning &amp; Data · Software Developer</p>
      <p class="contact">
        <span>${ic("mail")}${link(`mailto:${PERSON.email}`, PERSON.email)}</span>
        <span>${ic("phone")}${esc(PERSON.phone)}</span>
        <span>${ic("pin")}${esc(PERSON.location)}</span>
        <span>${ic("web")}${link(PERSON.site, "abderahmaneh.github.io/my-portfolio")}</span>
        <span>${ic("gh")}${link(PERSON.github)}</span>
        <span>${ic("in")}${link(PERSON.linkedin)}</span>
      </p>
    </div>
  </header>
  <p class="profile">${esc(PROFILE)}</p>

  <div class="cols">
    <main>
      <section>
        ${h2("Experience")}
        ${EXPERIENCE.map((e) => `<div class="item">
          <div class="top"><div class="what">${esc(e.org)} <em>· ${esc(e.role)}</em></div><div class="when">${esc(e.when)} · ${esc(e.where)}</div></div>
          <ul>${e.points.map((p) => `<li>${p}</li>`).join("")}</ul>
        </div>`).join("")}
      </section>
      <section>
        ${h2("Projects")}
        ${PROJECTS_CV.map((p) => `<div class="item">
          <div class="top"><div class="what">${esc(p.name)}</div><div class="when">${p.link ? `${link(p.link, p.link.includes("github.com") ? "code ↗" : "live ↗")} · ` : ""}${esc(p.year)}</div></div>
          <div class="tag">${esc(p.tag)} <span class="stack">· ${esc(p.stack)}</span></div>
          <ul>${p.points.map((x) => `<li>${x}</li>`).join("")}</ul>
        </div>`).join("")}
      </section>
    </main>

    <aside>
      <section>
        ${h2("Education")}
        <div class="edu"><b>ENSIA, Higher School of Artificial Intelligence</b><span>State Engineer degree in AI · Algiers</span><small>2023 – 2028</small></div>
        <div class="edu"><b>Baccalaureate in Mathematics</b><span>With distinction (Très Bien) · Lycée Mohamed Abdou, Miliana</span><small>2023</small></div>
        <p class="course"><b>Coursework:</b> ${esc(COURSEWORK.join(", "))}.</p>
      </section>
      <section>
        ${h2("Skills")}
        ${SKILLS.map((g) => `<div class="sk"><b>${esc(g.group)}</b><p>${esc(g.items.join(" · "))}</p></div>`).join("")}
      </section>
      <section>
        ${h2("Also built")}
        ${ALSO.map((a) => `<div class="sk"><b>${esc(a.name)}${a.link ? ` <a class="go" href="${a.link}">code ↗</a>` : ""}</b><p>${esc(a.what)}</p><p class="stack">${esc(a.stack)}</p></div>`).join("")}
      </section>
      <section>
        ${h2("Languages")}
        <ul class="langs">${LANGUAGES.map((l) => `<li>${esc(l.name)}<span>${esc(l.level)}</span></li>`).join("")}</ul>
      </section>
    </aside>
  </div>
  <footer><span>${esc(PERSON.name)}</span><span>Updated ${new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</span></footer>
</div></body></html>`;

const dir = join(root, "scripts", "cv");
mkdirSync(dir, { recursive: true });
const file = join(dir, "cv.html");
writeFileSync(file, html);

const BROWSERS = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].filter(Boolean);
const chrome = BROWSERS.find((p) => existsSync(p));
if (!chrome) throw new Error("No Chrome/Edge found. Set CHROME_PATH.");
const pdf = join(root, "public", "Abderrahmane-Hababela-CV.pdf");
execFileSync(chrome, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files", "--virtual-time-budget=8000", `--print-to-pdf=${pdf}`, pathToFileURL(file).href], { stdio: "ignore" });
console.log("✓ " + pdf);

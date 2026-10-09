// Builds the CV from src/content/site.ts and prints it to public/Abderrahmane-Hababela-CV.pdf
// with a local headless Chrome/Edge. Run: npm run cv
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { PERSON, EXPERIENCE, PROJECTS, MORE, SKILLS, COURSEWORK, LANGUAGES } = await import(pathToFileURL(join(root, "src/content/site.ts")).href);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const v = (s) => (String(s).startsWith("TODO:") ? `<mark>${esc(String(s).replace(/^TODO:\s*/, ""))}</mark>` : esc(s));
const host = (u) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");
const todo = (s) => String(s).startsWith("TODO:");

// on the CV, Yantic's products live under the Yantic role
// on the CV Yantic stays short: two lines, not the centre of the page
const YANTIC_CV = [
  "Co-develop Yantic Pro, the company's offline-first Flutter app for security installers (Supabase, PostgreSQL row-level security, Edge Functions, push notifications).",
  "On SmartStock, the company's ERP: built the print/export engine (PDF and Excel, Arabic included) and encrypted daily backups.",
];
const projects = PROJECTS.filter((p) => !["yantic-pro", "smartstock"].includes(p.slug));

const icon = {
  mail: '<path d="M3 6h18v12H3z"/><path d="m3 7 9 6 9-6"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  gh: '<path d="M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5a3 3 0 0 0-.9-2.4c3-.3 6-1.5 6-6.6a5 5 0 0 0-1.4-3.6 4.7 4.7 0 0 0-.1-3.6s-1.1-.3-3.7 1.4a12.8 12.8 0 0 0-6.6 0C5.7 1 4.6 1.3 4.6 1.3a4.7 4.7 0 0 0-.1 3.6A5 5 0 0 0 3 8.5c0 5 3 6.3 6 6.6a3 3 0 0 0-.9 2.4V21"/>',
  in: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
};
const ic = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon[k]}</svg>`;
const h2 = (t) => `<h2>${esc(t)}</h2>`;

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<title>${PERSON.name} — CV</title>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..700,0..100;1,9..144,300..700,0..100&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&family=Reem+Kufi:wght@600;700&display=block" rel="stylesheet" />
<style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
:root { --ink:#1C1D33; --muted:#575970; --dim:#8E8FA6; --acc:#5B4FC4; --acc2:#B86A45; --line:#E4E0EA; --soft:#F4F1F8; --soft2:#E7E2F0; }
html, body { width: 210mm; }
body { font-family: "Geist", sans-serif; font-size: 8.7pt; line-height: 1.42; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
a { color: inherit; text-decoration: none; }
mark { background: #F6ECDF; color: #8A5C38; border: 1px dashed #C9A27E; border-radius: 3px; padding: 0 4px; font-family: "Geist Mono", monospace; font-size: .85em; }
h2 { font-family: "Geist Mono", monospace; font-weight: 500; font-size: 6.9pt; letter-spacing: .2em; text-transform: uppercase; color: var(--acc); margin-bottom: 2.4mm; display: flex; align-items: center; gap: 2.5mm; }
main h2::after, .wide h2::after { content: ""; flex: 1; height: .6pt; background: var(--line); }

/* page one: sidebar + main, exactly one A4 sheet */
.sheet { display: grid; grid-template-columns: 63mm 1fr; height: 297mm; overflow: hidden; }
aside { background: var(--soft); padding: 13mm 7mm 10mm 9mm; display: flex; flex-direction: column; gap: 5.6mm; }
.photo { width: 100%; aspect-ratio: 1 / 1.05; border-radius: 4mm; overflow: hidden; background: var(--soft2); }
.photo img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 35%; }
.contact li { list-style: none; display: grid; grid-template-columns: 4.2mm 1fr; gap: 2mm; align-items: start; font-size: 7.9pt; margin-bottom: 1.3mm; word-break: break-word; }
.contact svg { width: 3.5mm; height: 3.5mm; color: var(--acc); margin-top: .25mm; }
.edu { margin-bottom: 2.6mm; }
.edu b { display: block; font-family: "Fraunces", serif; font-variation-settings: "SOFT" 100; font-weight: 540; font-size: 9pt; line-height: 1.25; }
.edu span { display: block; font-size: 7.8pt; color: var(--muted); }
.edu small { display: block; font-family: "Geist Mono", monospace; font-size: 6.9pt; color: var(--acc2); margin-top: .5mm; }
.sk { margin-bottom: 2.2mm; }
.sk b { display: block; font-size: 7.5pt; font-weight: 600; margin-bottom: .6mm; }
.sk p { font-size: 7.6pt; color: var(--muted); line-height: 1.45; }
.langs li { list-style: none; display: flex; justify-content: space-between; font-size: 7.9pt; padding: .7mm 0; border-bottom: .5pt solid var(--soft2); }
.langs li span { color: var(--muted); font-size: 7.4pt; }

main { padding: 13mm 11mm 10mm 10mm; }
.name { font-family: "Fraunces", serif; font-variation-settings: "SOFT" 100, "opsz" 144; font-weight: 400; font-size: 29pt; line-height: .95; letter-spacing: -.03em; }
.name em { font-weight: 320; color: var(--acc); }
.ar { font-family: "Reem Kufi", sans-serif; font-weight: 600; color: var(--acc); font-size: 12.5pt; margin-top: 2mm; word-spacing: .35em; }
.role { margin-top: 1.6mm; font-size: 9.6pt; font-weight: 500; color: var(--muted); }
.lede { margin: 4.5mm 0 5.5mm; font-family: "Fraunces", serif; font-variation-settings: "SOFT" 100; font-size: 10pt; line-height: 1.45; color: #2A2B45; padding-left: 3.5mm; border-left: 1.4pt solid var(--acc); }
.lede em { color: var(--acc); }

.job { padding: 0 0 3.2mm; break-inside: avoid; }
.job + .job { padding-top: 3.2mm; border-top: .6pt solid var(--line); }
.job__top { display: flex; justify-content: space-between; align-items: baseline; gap: 3mm; }
.job__org { font-family: "Fraunces", serif; font-variation-settings: "SOFT" 100; font-weight: 540; font-size: 11.5pt; }
.job__org em { font-family: "Geist", sans-serif; font-style: normal; font-weight: 500; font-size: 8.8pt; }
.job__when { font-family: "Geist Mono", monospace; font-size: 7pt; color: var(--muted); white-space: nowrap; }
.job__note { font-size: 7.4pt; color: var(--dim); margin-top: .4mm; }
.job ul { margin-top: 1.5mm; padding-left: 3.4mm; }
.job li { margin-top: .7mm; }
.job li::marker { color: var(--acc); }
.tags { display: flex; flex-wrap: wrap; gap: 1mm; margin-top: 1.8mm; }
.tags span { font-family: "Geist Mono", monospace; font-size: 6.5pt; color: var(--muted); border: .5pt solid var(--line); border-radius: 99px; padding: .2mm 1.9mm; }

/* page two: full width */
.wide { padding: 13mm 12mm 12mm; break-before: page; }
.projects { display: grid; grid-template-columns: 1fr 1fr; gap: 3.6mm; }
.pj { border: .6pt solid var(--line); border-radius: 3mm; padding: 3.4mm 4mm; break-inside: avoid; }
.pj__top { display: flex; justify-content: space-between; align-items: baseline; gap: 3mm; }
.pj__name { font-family: "Fraunces", serif; font-variation-settings: "SOFT" 100; font-weight: 540; font-size: 11pt; }
.pj__year { font-family: "Geist Mono", monospace; font-size: 6.9pt; color: var(--muted); white-space: nowrap; }
.pj__meta { font-size: 7.5pt; color: var(--acc2); margin-top: .4mm; }
.pj p { margin-top: 1.5mm; font-size: 8.3pt; }
.pj__foot { margin-top: 1.8mm; display: flex; justify-content: space-between; gap: 3mm; font-family: "Geist Mono", monospace; font-size: 6.7pt; color: var(--muted); }
.pj__foot a { color: var(--acc); white-space: nowrap; }
.more { margin-top: 6mm; }
.more li { list-style: none; display: grid; grid-template-columns: 40mm 1fr auto; gap: 4mm; padding: 1.7mm 0; border-bottom: .6pt solid var(--line); font-size: 8.3pt; }
.more li b { font-weight: 600; }
.more li span:last-child { font-family: "Geist Mono", monospace; font-size: 6.9pt; color: var(--muted); }
.foot { margin-top: 7mm; display: flex; justify-content: space-between; font-family: "Geist Mono", monospace; font-size: 6.7pt; color: var(--dim); }
.foot .arf { font-family: "Reem Kufi", sans-serif; font-size: 8pt; color: var(--acc); word-spacing: .35em; }
</style></head>
<body>
<div class="sheet">
  <aside>
    <div class="photo"><img src="../../public${PERSON.portrait}" alt="" /></div>
    <div>
      ${h2("Contact")}
      <ul class="contact">
        <li>${ic("mail")}<a href="mailto:${PERSON.email}">${esc(PERSON.email)}</a></li>
        <li>${ic("phone")}<span>${esc(PERSON.phone)}</span></li>
        <li>${ic("pin")}<span>${esc(PERSON.location)}</span></li>
        <li>${ic("gh")}<a href="${PERSON.github}">${esc(host(PERSON.github))}</a></li>
        <li>${ic("in")}<a href="${PERSON.linkedin}">${esc(host(PERSON.linkedin))}</a></li>
        <li>${ic("web")}${todo(PERSON.site) ? v(PERSON.site) : `<a href="${PERSON.site}">${esc(host(PERSON.site))}</a>`}</li>
      </ul>
    </div>
    <div>
      ${h2("Education")}
      <div class="edu"><b>ENSIA, Higher School of Artificial Intelligence</b><span>State Engineer degree in AI · Algiers</span><small>2023 – 2028</small></div>
      <div class="edu"><b>Lycée Mohamed Abdou</b><span>Baccalaureate in Mathematics, with distinction (Très Bien) · Miliana</span><small>2023</small></div>
    </div>
    <div>
      ${h2("Skills")}
      ${SKILLS.map((g) => `<div class="sk"><b>${esc(g.group[0].toUpperCase() + g.group.slice(1))}</b><p>${esc(g.items.join(" · "))}</p></div>`).join("")}
    </div>
    <div>
      ${h2("Languages")}
      <ul class="langs">${LANGUAGES.map((l) => `<li>${esc(l.name)}<span>${esc(l.level)}</span></li>`).join("")}</ul>
    </div>
  </aside>

  <main>
    <h1 class="name">${esc(PERSON.first)} <em>${esc(PERSON.last)}</em></h1>
    <p class="ar" dir="rtl" style="text-align:left">${esc(PERSON.fullAr)}</p>
    <p class="role">AI Engineering Student · ENSIA, Higher School of Artificial Intelligence</p>
    <p class="lede">Artificial-intelligence engineering student at ENSIA. My work spans <em>federated learning</em>, remote sensing, indoor positioning and web security, with a bias for systems that <em>respect privacy</em> and hold up on messy, real-world data, and for shipping them as software people can use.</p>
    <section>
      ${h2("Projects")}
      ${projects.map((p) => `<div class="job">
        <div class="job__top"><div class="job__org">${esc(p.name)} <em>· ${esc(p.role)}</em></div><div class="job__when">${esc(p.year)}</div></div>
        <div class="job__note">${esc(p.team)} · ${esc(p.stack.slice(0, 4).join(", "))}${p.links[0] ? ` · <a href="${p.links[0].href}" style="color:var(--acc)">${esc(p.links[0].label)} ↗</a>` : ""}</div>
        <ul>${p.cv.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      </div>`).join("")}
    </section>
  </main>
</div>

<div class="wide">
  <section>
    ${h2("Experience")}
    ${[...EXPERIENCE].reverse().map((e) => `<div class="job">
      <div class="job__top"><div class="job__org">${esc(e.org)} <em>· ${v(e.role)}</em></div><div class="job__when">${v(e.period)} · ${v(e.place)}</div></div>
      <div class="job__note">${esc(e.orgNote)} · ${v(e.kind)}</div>
      <ul>${(e.org === "Yantic" ? YANTIC_CV : e.points).map((p) => `<li>${v(p)}</li>`).join("")}</ul>
    </div>`).join("")}
  </section>
  <section class="more">
    ${h2("Also built")}
    <ul>${MORE.map((m) => `<li><b>${esc(m.name)}</b><span>${esc(m.what)}</span><span>${esc(m.stack)}</span></li>`).join("")}</ul>
  </section>
  <section class="more">
    ${h2("Coursework")}
    <p style="font-size:8.3pt;color:var(--muted)">${esc(COURSEWORK.join(" · "))}</p>
  </section>
  <div class="foot"><span>${esc(PERSON.name)} · <span class="arf">${esc(PERSON.fullAr)}</span></span><span>Updated ${new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</span></div>
</div>
</body></html>`;

const dir = join(root, "scripts", "cv");
mkdirSync(dir, { recursive: true });
const file = join(dir, "cv.html");
writeFileSync(file, html);

const BROWSERS = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].filter(Boolean);
const chrome = BROWSERS.find((p) => existsSync(p));
if (!chrome) throw new Error("No Chrome/Edge found. Set CHROME_PATH.");
const pdf = join(root, "public", "Abderrahmane-Hababela-CV.pdf");
execFileSync(chrome, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--allow-file-access-from-files", "--virtual-time-budget=6000", `--print-to-pdf=${pdf}`, pathToFileURL(file).href], { stdio: "ignore" });
console.log("✓ " + pdf);

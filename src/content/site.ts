/* Single source of truth for the site (and the CV).
   Any string starting with "TODO:" renders as a visible placeholder until it is filled in. */

/** Where the site is served from: "" locally, "/my-portfolio" on GitHub Pages.
    Raw file paths (images, the CV) need it; links go through Next, which adds it. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const PERSON = {
  name: "Abderrahmane Hababela",
  first: "Abderrahmane",
  last: "Hababela",
  nameAr: "عبد الرحمن",
  lastAr: "هبابلة",
  fullAr: "عبد الرحمن هبابلة",
  role: "AI Engineering Student",
  school: "ENSIA, Higher School of Artificial Intelligence",
  location: "Algiers, Algeria",
  email: "abderahmane.hababela@ensia.edu.dz",
  phone: "+213 540 213 491",
  github: "https://github.com/AbderahmaneH",
  linkedin: "https://linkedin.com/in/abderahmane-hababela",
  cv: `${BASE}/Abderrahmane-Hababela-CV.pdf`,
  site: "https://abderahmaneh.github.io/my-portfolio/",
  portrait: `${BASE}/img/portrait.webp`,
};

export type Experience = {
  org: string;
  orgNote: string;
  role: string;
  period: string;
  place: string;
  kind: string;
  points: string[];
  tags: string[];
  links?: { label: string; href: string }[];
};

export const EXPERIENCE: Experience[] = [
  {
    org: "Yantic",
    orgNote: "Yantic Technology · security & network equipment, Algiers",
    role: "Software Developer",
    period: "Jul 2026 – present",
    place: "Algiers",
    kind: "Production apps",
    points: [
      "Co-develop Yantic Pro, the company's offline-first Flutter app for security installers, with more than half of its commits: push notifications driven by Postgres triggers, an encrypted credentials vault with server-derived keys, an AI troubleshooting assistant on Supabase Edge Functions, signed intervention reports and proforma invoices as PDFs.",
      "Built the app's release channel: a version check at launch, optional or forced updates, and a download page on the company website, so APK installs stay current without the Play Store.",
      "On SmartStock, the company's ERP, built the single print-and-export engine (PDF and Excel, correct Arabic shaping) and scheduled encrypted backups: AES-256-GCM, rolling retention, a second destination on an external disk, and alerts.",
      "Built the company website in Next.js in French, Arabic and English, with the product catalogue published straight from the app.",
    ],
    tags: ["Flutter", "Riverpod", "Supabase", "PostgreSQL · RLS", "Edge Functions", "TypeScript", "Next.js", "Prisma"],
  },
  {
    org: "Sonatrach",
    orgNote: "Direction Régionale Zone Industrielle d'Arzew (RIZ) · Service Informatique",
    role: "IT Intern",
    period: "Sep 20 – Oct 1, 2026",
    place: "Arzew, Oran",
    kind: "Internship · 2 weeks",
    points: [
      "Joined the IT service of the Arzew industrial-zone directorate, which runs the network, databases, user accounts and equipment for the whole site.",
      "Took part in daily operations: user support, preparing and tracking workstations, and managing accounts and access rights so each person reaches only what their job needs.",
      "Saw cybersecurity at a strategic national company from the inside: protecting workstations and data, enforcing security rules, and training staff against phishing.",
      "Rated « Très bien » overall by my supervisor, M. Madani Mohamed Amine.",
    ],
    tags: ["IT operations", "Access management", "Cybersecurity", "User support"],
  },
];

export type Step = { title: string; text: string };
export type Figure = { src: string; caption: string; light?: boolean; w?: number; h?: number };

export type Project = {
  slug: string;
  name: string;
  title: string;
  descriptor: string;
  domain: string;
  tagline: string;
  role: string;
  team: string;
  year: string;
  stack: string[];
  summary: string[];
  myPart?: string[];
  steps: Step[];
  accent: string;
  cover: string;
  figures: Figure[];
  links: { label: string; href: string }[];
  /** Short, action-first bullets for the CV. */
  cv: string[];
};

const w = (slug: string, f: string) => `${BASE}/work/${slug}/${f}`;

export const PROJECTS: Project[] = [
  {
    slug: "federated",
    name: "Private Faces",
    title: "Privacy-Preserving Face Recognition using Federated Learning",
    descriptor: "Face recognition trained on faces it never sees",
    domain: "Federated learning",
    tagline: "A shared model, trained on faces it never sees.",
    role: "Team member",
    team: "Five ENSIA students",
    year: "2026",
    stack: ["PyTorch", "Flower", "FaceNet", "FedAvg", "Python"],
    summary: [
      "Face data is the most sensitive kind: a password can be changed after a breach, a face cannot. This research prototype trains one shared face-recognition model across many devices while every raw image stays on the device that owns it.",
      "Each participant is one identity and trains a FaceNet backbone (InceptionResnetV1, VGGFace2 weights) on its own photos with a positive-only loss, so it never needs anyone else's face as a negative example. Clients send back the updated backbone and a single embedding row; a Flower server averages them with weighted FedAvg and applies a spreadout regulariser that keeps identities apart.",
    ],
    steps: [
      { title: "Broadcast", text: "The server sends the shared backbone and the class-embedding matrix to each client." },
      { title: "Initialise", text: "A client sets its own embedding row to the mean of its local face features." },
      { title: "Train locally", text: "It fine-tunes on its own images with a positive-only hinge loss on cosine similarity." },
      { title: "Return updates", text: "Backbone tensors and one embedding row go back. Never images." },
      { title: "Aggregate", text: "Weighted FedAvg, then spreadout regularisation pushes identities apart." },
    ],
    accent: "#8FB8AE",
    cover: w("federated", "cover.webp"),
    figures: [
      { src: w("federated", "fig-1.webp"), caption: "Why spreadout matters: without it identities collapse together; with it they stay apart." },
      { src: w("federated", "fig-2.webp"), caption: "The project's own workflow diagram: global model down, model updates up, data stays put.", light: true },
    ],
    links: [{ label: "Repository", href: "https://github.com/akrambel2115/Privacy-Preserving-Face-Recognition-using-Federated-Learning" }],
    cv: [
      "Federated face recognition on Flower: a FaceNet backbone trained with a positive-only loss on each device, weighted FedAvg, and a spreadout regulariser that stops identity embeddings collapsing.",
    ],
  },
  {
    slug: "urban",
    name: "Urban Sprawl",
    title: "Urban Sprawl Analysis of Four Algerian Cities",
    descriptor: "Twenty-four years of four Algerian cities, read from orbit",
    domain: "Remote sensing",
    tagline: "Algiers, Oran, Sétif and Ghardaïa, 2000 to 2024.",
    role: "Team member, co-author",
    team: "Four ENSIA students",
    year: "2026",
    stack: ["Google Earth Engine", "XGBoost", "Landsat 5 · 8 · 9", "GHSL", "Python"],
    summary: [
      "Algeria urbanised faster than it was measured, and most remote-sensing work covers only Algiers, Oran and Constantine. This study compares four very different cities with one method: two on the coast, Sétif on the high plateau and Ghardaïa in the Sahara, at four epochs from 2000 to 2024.",
      "Landsat composites from Google Earth Engine feed one global XGBoost classifier trained on GHSL built-up labels, so every difference in the results comes from the cities, not the method. The maps are cleaned, kept consistent over time and turned into growth and fragmentation metrics. Ghardaïa grew fastest, more than doubling, and is the only city fragmenting as it grows. Sétif added the most land, while Algiers and Oran mostly filled in.",
    ],
    steps: [
      { title: "Acquire", text: "Landsat composites and GHSL labels for 4 cities × 4 epochs in Earth Engine." },
      { title: "Features", text: "Spectral bands and indices: SWIR, thermal, NDBI, NDVI." },
      { title: "Train", text: "One global XGBoost for all cities, inside a fixed spatial mask." },
      { title: "Clean", text: "Morphological filtering, then temporal persistence: once built, stays built." },
      { title: "Measure", text: "Built-up area, annual growth rate, compactness and fragmentation." },
    ],
    accent: "#D49A7A",
    cover: w("urban", "cover.webp"),
    figures: [
      { src: w("urban", "fig-1.webp"), caption: "Growth, 2000 to 2024: two cities expanding, two consolidating." },
      { src: w("urban", "fig-2.webp"), caption: "From the team's presentation: built-up area and sprawl metrics per city.", light: true },
    ],
    links: [{ label: "Repository", href: "https://github.com/OuassimKacher/urban-sprawl-multidecadal-analysis" }],
    cv: [
      "Mapped urban growth in Algiers, Oran, Sétif and Ghardaïa (2000–2024) with Landsat on Google Earth Engine and one global XGBoost classifier (88.6% test accuracy), then measured growth and fragmentation.",
    ],
  },
  {
    slug: "campus",
    name: "Amphi Locator",
    title: "ENSIA Amphitheatre Localization System",
    descriptor: "Which amphitheatre is this phone in, or is it outside?",
    domain: "Indoor positioning",
    tagline: "Noisy GPS in, the right room out.",
    role: "Team member, built the data collector",
    team: "ENSIA team",
    year: "2026",
    stack: ["Python", "Machine learning", "GPS", "JavaScript"],
    summary: [
      "ENSIA's eight amphitheatres sit close together on two levels, and GPS near and inside them is noisy enough to put you in the wrong room or outside the building altogether. This end-to-end machine-learning system works out which amphitheatre a phone is in from its GPS data, handling the noise and detecting when the phone is actually outside.",
      "A model is only as good as its data, so I built the data collector: a web tool the team ran on their phones in every amphitheatre. Each sample records the GPS fix, whether the phone is inside or outside, which amphitheatre it is in, and the signal strength of four campus access points, then exports the whole set for training.",
    ],
    steps: [
      { title: "Collect", text: "Walk all eight amphitheatres with the collector and save labelled GPS samples." },
      { title: "Label", text: "Every sample is tagged with its amphitheatre, or as outside." },
      { title: "Handle noise", text: "Clean the jitter and drift in raw GPS fixes before they reach the model." },
      { title: "Detect outside", text: "Recognise when the phone isn't in any amphitheatre at all." },
      { title: "Locate", text: "Predict the amphitheatre from the cleaned position." },
    ],
    accent: "#A9A6D6",
    cover: w("campus", "cover.webp"),
    figures: [
      { src: w("campus", "fig-1.webp"), caption: "The data collector I built, as the team used it in the amphitheatres.", light: true },
      { src: w("campus", "fig-2.webp"), caption: "Two levels, eight amphitheatres, one noisy GPS fix filtered into an answer." },
    ],
    links: [
      { label: "Repository", href: "https://github.com/OuassimKacher/ensia-amphitheater-localization-system" },
      { label: "Data collector", href: "https://github.com/AbderahmaneH/mldatagathering" },
    ],
    cv: [
      "Built the web data collector (GPS fix, inside/outside label, room, plus RSSI from 4 access points) behind an end-to-end model that locates phones across ENSIA's eight stacked amphitheatres, with GPS noise handling and outside detection.",
    ],
  },
  {
    slug: "nosql",
    name: "No SQL, But Injection",
    title: "No SQL But Injection? A NoSQL injection scanner and testbed",
    descriptor: "Proving NoSQL databases are not immune to injection",
    domain: "Security",
    tagline: "No SQL doesn't mean no injection.",
    role: "Team member",
    team: "Five ENSIA students",
    year: "2026",
    stack: ["Python", "Node.js", "Express", "MongoDB", "Mongoose"],
    summary: [
      "A common belief says that leaving SQL behind leaves injection behind too. This project proves otherwise. MongoDB queries built straight from user input can be bent with operator objects like $ne, $gt and $regex into logging in as someone else, reading other people's records, or promoting yourself to admin.",
      "It has two halves. A Python scanner crawls a target, finds its forms and endpoints, records a baseline, fires a catalogue of payloads in URL-encoded and JSON form, and reports what changed. A Node.js and MongoDB site serves every feature twice, once vulnerable and once secured with type checks, allow-lists and ownership rules, so the attack and its fix can be compared side by side.",
    ],
    steps: [
      { title: "Discover", text: "Validate the target, crawl same-origin pages, extract forms and endpoints." },
      { title: "Baseline", text: "Send benign requests to learn each endpoint's normal status, size and timing." },
      { title: "Inject", text: "Operator, logic, regex, timing and auth-bypass payloads, as form data or JSON." },
      { title: "Analyse", text: "Compare against the baseline and score severity and confidence." },
      { title: "Report", text: "Deduplicate the findings into a JSON report and a console summary." },
    ],
    accent: "#9CB8CF",
    cover: w("nosql", "cover.webp"),
    figures: [
      { src: w("nosql", "fig-1.webp"), caption: "End-to-end architecture: the scanner, the target app, MongoDB and the report.", light: true },
      { src: w("nosql", "fig-2.webp"), caption: "The same request, vulnerable and secure: what changes between the two modes.", light: true },
    ],
    links: [{ label: "Repository", href: "https://github.com/akrambel2115/NoSQL-Injection" }],
    cv: [
      "Built a Python NoSQL-injection scanner (crawl, baseline, payload injection, heuristic scoring, JSON report) and a Node.js/MongoDB testbed with vulnerable and secured routes side by side.",
    ],
  },
  {
    slug: "qnow",
    name: "QNow",
    title: "QNow, virtual queues for businesses and customers",
    descriptor: "Virtual queues for businesses and their customers",
    domain: "Mobile · full-stack",
    tagline: "Skip the line, keep your place.",
    role: "Main contributor, most commits",
    team: "Four ENSIA students",
    year: "2025 – 2026",
    stack: ["Flutter", "Dart", "Bloc", "Supabase", "Node.js", "Express", "FCM"],
    summary: [
      "QNow replaces the physical line. A business owner creates queues, sees the waiting list live and serves customers one by one, adding walk-ins by hand. Customers find queues nearby on a map, join from their phone, watch their position move and get a notification when their turn comes.",
      "The Flutter app uses Bloc for state and Supabase for the database, auth and realtime updates, with an Express backend for password resets and Firebase Cloud Messaging for push. The whole app runs in English, French and Arabic, right to left included.",
    ],
    myPart: [
      "Created the repository and wrote the largest share of the app on a team of four, from the first screens to the working MVP and the final fixes.",
      "Queue logic on both sides: the business owner's waiting list and serve flow, and the customer's join, position and leave flow.",
      "Addresses and locations, with a map picker so businesses can be found nearby.",
    ],
    steps: [
      { title: "Create", text: "A business owner opens a queue for a counter or a service." },
      { title: "Find", text: "Customers browse available queues on a map and join one." },
      { title: "Wait anywhere", text: "Position and people ahead update in real time through Supabase." },
      { title: "Serve", text: "The owner serves the next person; their phone gets a push." },
    ],
    accent: "#4ECDC4",
    cover: w("qnow", "cover.webp"),
    figures: [
      { src: w("qnow", "fig-1.webp"), caption: "The customer's place in line, and the business owner's live waiting list." },
      { src: w("qnow", "fig-2.webp"), caption: "Queues nearby, on the map." },
    ],
    links: [{ label: "Repository", href: "https://github.com/AbderahmaneH/MobDevProject" }],
    cv: [
      "Main contributor on a team of four building a Flutter queue app (Bloc, Supabase realtime, Express, FCM) in English, French and Arabic: live waiting lists, nearby queues on a map, and a push when it's your turn.",
    ],
  },
  {
    slug: "fpl",
    name: "FPL Assistant",
    title: "FPL Assistant, a Fantasy Premier League prediction desk",
    descriptor: "Every Fantasy Premier League decision, backed by a model",
    domain: "Sports analytics · live",
    tagline: "Every FPL decision, backed by a model.",
    role: "Co-developer, data and models",
    team: "Built with Yahia Kerroum",
    year: "2026",
    stack: ["Python", "LightGBM", "XGBoost", "scikit-learn", "Flask", "Next.js", "PuLP"],
    summary: [
      "A decision desk for Fantasy Premier League managers. Models forecast every player's points for the coming gameweeks, and an optimiser turns those forecasts into a starting eleven, captain picks and transfer options, all on live data from the official FPL API.",
      "Around it sit the tools a manager reaches for each week: a transfer studio that checks moves against the budget and squad rules, a captaincy shortlist, head-to-head player comparison, an eight-week fixture matrix and a news wire ordered by how much each story affects your squad.",
    ],
    myPart: [
      "The data pipeline: nine seasons of FPL history merged with advanced defensive statistics from FBref into one player-by-gameweek table.",
      "The forecasting models: tree ensembles (Random Forest, XGBoost, LightGBM) trained and tuned to project each player's future points.",
    ],
    steps: [
      { title: "Merge", text: "Nine seasons of FPL history joined with FBref defensive statistics." },
      { title: "Forecast", text: "Gradient-boosted models project every player's points per gameweek." },
      { title: "Optimise", text: "A linear program picks the best eleven, captain and bench under the rules." },
      { title: "Advise", text: "Transfers, captaincy, fixtures and news, all on live FPL data." },
    ],
    accent: "#38E1A0",
    cover: w("fpl", "cover.webp"),
    figures: [
      { src: w("fpl", "fig-1.webp"), caption: "Starting XI: the model's best eleven, with captain, vice-captain and bench order.", w: 1600, h: 1100 },
      { src: w("fpl", "fig-2.webp"), caption: "Transfer Studio: stage moves and check them against the budget and squad rules.", w: 1600, h: 1100 },
      { src: w("fpl", "fig-3.webp"), caption: "Fixture difficulty for every club across the next eight gameweeks.", w: 1600, h: 1100 },
    ],
    links: [{ label: "Live site", href: "https://fpl-assistant-ten.vercel.app" }],
    cv: [
      "Co-built a live Fantasy Premier League prediction desk: merged nine seasons of FPL data with FBref statistics and trained the tree-ensemble models (RF, XGBoost, LightGBM) behind its squad optimiser.",
    ],
  },
  {
    slug: "yantic-pro",
    name: "Yantic Pro",
    title: "Yantic Pro, the field app for security installers",
    descriptor: "An offline-first field-service app for security installers",
    domain: "Mobile · in production",
    tagline: "Every job, client and warranty, even with no signal.",
    role: "Developer at Yantic, main contributor",
    team: "Yantic team",
    year: "2026",
    stack: ["Flutter", "Dart", "Riverpod", "Supabase", "PostgreSQL · RLS", "Edge Functions", "FCM"],
    summary: [
      "Yantic Pro is the app Yantic's installers and admins use to run CCTV, alarm and fire-safety jobs: clients, installations and maintenance visits, equipment, warranties, payments, and site notes with photos. It is Arabic-first, right to left, and switches live to French and English.",
      "It is built for job sites, where the network often isn't. Every read and write goes through a local cache and an ordered write queue that syncs when the phone reconnects, and photos queue offline too. Security lives in the database: Postgres row-level security decides what each admin or installer can see, device passwords sit in an encrypted vault behind biometric re-authentication, and push notifications carry an id and nothing else.",
    ],
    myPart: [
      "Notifications end to end: Postgres triggers write the event, an Edge Function delivers it through FCM, and the app builds the text in the reader's language.",
      "The credentials vault, moved to a key derived on the server per job so an admin's entry can be opened on the installer's phone.",
      "An AI troubleshooting assistant for the fault library, behind an Edge Function with a daily cap. Only the question and the curated library reach the model, never client data.",
      "Proforma invoices rebuilt as Algerian commercial invoices, signed intervention reports and warranty certificates, all as PDFs with right-to-left Arabic.",
      "Release management for an app installed outside the Play Store, an app lock, dark mode, crews on a job, follow-ups, an in-app catalogue and a security-audit follow-up.",
    ],
    steps: [
      { title: "Work offline", text: "The UI reads from a local cache that every table streams into at sign-in." },
      { title: "Queue writes", text: "Changes get ids on the device and wait in an ordered queue, photos included." },
      { title: "Sync", text: "On reconnect the queue drains, and un-synced local writes outrank server rows." },
      { title: "Enforce", text: "Row-level security in Postgres decides who sees what. The app mirrors it." },
      { title: "Notify", text: "Triggers raise events; an Edge Function pushes them, carrying ids only." },
    ],
    accent: "#B58BA8",
    cover: w("yantic-pro", "cover.webp"),
    figures: [
      { src: w("yantic-pro", "fig-1.webp"), caption: "The dashboard, a job and the vault, in Arabic, right to left." },
      { src: w("yantic-pro", "fig-2.webp"), caption: "How a write travels: device cache, ordered queue, Postgres with RLS, then the push." },
    ],
    links: [],
    cv: [
      "Co-develop the company's offline-first Flutter app (Supabase, Postgres RLS): FCM push via Postgres triggers, an encrypted vault with server-derived keys, an AI assistant on Edge Functions, and Arabic RTL PDF invoices.",
    ],
  },
  {
    slug: "smartstock",
    name: "SmartStock",
    title: "SmartStock ERP: export engine and encrypted backups",
    descriptor: "Commercial management and point of sale for Algerian businesses",
    domain: "ERP · desktop & web",
    tagline: "Every document printable, every day backed up.",
    role: "Developer at Yantic: export engine and backups",
    team: "Company team",
    year: "2026",
    stack: ["TypeScript", "NestJS", "Prisma", "SQLite · PostgreSQL", "Tauri", "pdfkit", "exceljs"],
    summary: [
      "SmartStock is Yantic's commercial-management, inventory and point-of-sale platform for Algerian shops and companies. It runs fully offline on one machine, as a local hub, or online, from a single codebase.",
      "I own two parts of it. Printing and exporting used to be a disabled button and a stub; they are now one engine, because printing is just an export whose destination is a printer. And backups, which used to exist only for updates, now run every day on their own: encrypted, kept on a rolling window, copied to a second disk, with alerts when something is off. I also wrote the full specification for backup and self-service restore.",
    ],
    myPart: [
      "One export engine for every grid and every business document: PDF and Excel, streamed rather than held in memory, with company headers, totals and amounts in words.",
      "Arabic that actually renders: shaping, font coverage and right-to-left layout, checked by reading the generated PDFs back.",
      "Scheduled backups encrypted with AES-256-GCM, a rolling retention window, a user-chosen second destination such as an external disk, and two alerts when something is wrong.",
      "A generated backup password the customer never has to see or type, and a technical specification for backup and restore.",
    ],
    steps: [
      { title: "Snapshot", text: "A verified, compacted copy of the database, even while it is open." },
      { title: "Encrypt", text: "AES-256-GCM with a generated key the customer never handles." },
      { title: "Keep", text: "A rolling retention window, plus a copy on a second disk." },
      { title: "Alert", text: "Warn when no second destination is set or a day was missed." },
      { title: "Specify restore", text: "A build-ready spec for self-service restore, without calling a technician." },
    ],
    accent: "#B58BA8",
    cover: w("smartstock", "cover.webp"),
    figures: [
      { src: w("smartstock", "fig-1.webp"), caption: "The backup screen: last run, encryption, rolling history and the second destination." },
      { src: w("smartstock", "fig-2.webp"), caption: "One engine: the same pipeline renders a grid, an invoice or a print job." },
    ],
    links: [],
    cv: [
      "Built SmartStock ERP's single print/export engine (streamed PDF and Excel with correct Arabic shaping) and daily AES-256-GCM encrypted backups with rolling retention, external-disk copies and alerts.",
    ],
  },
];

/** Smaller things, listed without a case page. */
export const MORE: { name: string; what: string; stack: string; href?: string }[] = [
  { name: "Yantic website", what: "The company's trilingual site, with the product catalogue published from the app", stack: "Next.js · Tailwind · Supabase" },
  { name: "Amphi data collector", what: "The web tool behind the amphitheatre-localization dataset", stack: "JavaScript · Geolocation", href: "https://github.com/AbderahmaneH/mldatagathering" },
  { name: "QNow backend", what: "Express API for accounts, password resets and push notifications", stack: "Node.js · Express · Firebase Admin", href: "https://github.com/AbderahmaneH/MobDevProject" },
];

export function getProject(slug: string) {
  const i = PROJECTS.findIndex((p) => p.slug === slug);
  if (i < 0) return null;
  return { project: PROJECTS[i], next: PROJECTS[(i + 1) % PROJECTS.length], index: i };
}

export const SKILLS: { group: string; items: string[] }[] = [
  { group: "Machine learning & data", items: ["PyTorch", "Flower (federated learning)", "Scikit-Learn", "XGBoost", "LightGBM", "Computer vision", "Remote sensing", "Google Earth Engine", "Pandas", "ARIMA"] },
  { group: "Software", items: ["Flutter", "Dart", "TypeScript", "Next.js", "NestJS", "Node.js", "Python", "SQL", "C / C++", "R"] },
  { group: "Data & backend", items: ["PostgreSQL", "Supabase", "Row-level security", "Edge Functions", "Prisma", "SQLite", "MongoDB", "Firebase Cloud Messaging"] },
  { group: "Tools", items: ["Git / GitHub", "Docker", "Linux", "Tauri", "LaTeX", "Arduino"] },
];

export const COURSEWORK = ["Machine Learning", "Time Series Analysis", "Operational Research & Optimization", "Data Mining", "Computer & Network Security", "Relational Algebra"];

export const LANGUAGES = [
  { name: "Arabic", level: "Native" },
  { name: "English", level: "Fluent / professional" },
  { name: "French", level: "Intermediate" },
];

export const isTodo = (s: string) => s.startsWith("TODO:");

import type { Metadata, Viewport } from "next";
import { Fraunces, Geist, Geist_Mono, Reem_Kufi } from "next/font/google";
import SmoothScroll from "@/components/SmoothScroll";
import Curtain from "@/components/Curtain";
import Header from "@/components/Header";
import Aurora from "@/components/Aurora";
import Preloader from "@/components/Preloader";
import Pointer from "@/components/Pointer";
import LatentField from "@/components/field/LatentField";
import { BASE, PERSON } from "@/content/site";
import "./globals.css";

/* Fraunces (soft axis up) for the voice, Geist to read, Geist Mono for labels,
   Reem Kufi for the Arabic name. */
const display = Fraunces({ variable: "--font-display", subsets: ["latin"], style: ["normal", "italic"], axes: ["SOFT", "opsz"], display: "swap" });
const text = Geist({ variable: "--font-text", subsets: ["latin"], display: "swap" });
const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"], display: "swap" });
const arabic = Reem_Kufi({ variable: "--font-arabic", subsets: ["arabic"], weight: ["700"], display: "swap" });

const description =
  "Abderrahmane Hababela is an AI engineering student at ENSIA in Algiers and a developer at Yantic, building machine-learning systems and the production software around them.";

export const metadata: Metadata = {
  metadataBase: new URL("https://abderahmaneh.github.io"),
  title: `${PERSON.name}, AI engineering student & developer`,
  description,
  authors: [{ name: PERSON.name }],
  openGraph: {
    title: PERSON.name,
    description,
    type: "website",
    url: PERSON.site,
    images: [{ url: `${BASE}/work/federated/cover.webp`, width: 1800, height: 1012 }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0c0f1d" },
    { media: "(prefers-color-scheme: light)", color: "#f6f2ec" },
  ],
};

// runs before paint so the page never flashes the wrong theme, and so a visitor who has
// already seen the intro in this session never sees the name being drawn again
const themeScript = `(function(){var d=document.documentElement;try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";d.dataset.theme=t}catch(e){d.dataset.theme="dark"}try{if(sessionStorage.getItem("seen-intro")==="1")d.classList.add("intro-seen");else sessionStorage.setItem("seen-intro","1")}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${text.variable} ${mono.variable} ${arabic.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip" href="#top">
          Skip to content
        </a>
        <div className="atmos" aria-hidden="true" />
        <Aurora className="aurora--page" />
        <LatentField arabicFamily={arabic.style.fontFamily} latinFamily={display.style.fontFamily} nameAr={PERSON.nameAr} lastAr={PERSON.lastAr} fullAr={PERSON.fullAr} />
        <SmoothScroll />
        <Header />
        {children}
        <div className="grain" aria-hidden="true" />
        <Curtain />
        <Pointer />
        <Preloader />
      </body>
    </html>
  );
}

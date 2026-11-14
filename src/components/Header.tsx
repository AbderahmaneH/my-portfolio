"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { TLink } from "./Curtain";
import Icon from "./Icon";
import ThemeToggle from "./ThemeToggle";
import { PERSON } from "@/content/site";

const LINKS = [
  { id: "work", label: "Work" },
  { id: "lab", label: "Lab" },
  { id: "experience", label: "Experience" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

export default function Header() {
  const pathname = usePathname();
  const home = pathname === "/";
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("menu-open", open);
    if (open) window.__lenis?.stop();
    else window.__lenis?.start();
  }, [open]);

  const href = (id: string) => (home ? `#${id}` : `/#${id}`);

  return (
    <>
      <header className="site-header" data-scrolled={scrolled || undefined}>
        <TLink href="/" className="mark" aria-label={`${PERSON.name}, home`} label={PERSON.first}>
          <span className="mark__glyph" lang="ar">
            ع
          </span>
          <span className="mark__name">
            {PERSON.first} <i>{PERSON.last}</i>
          </span>
        </TLink>
        <nav className="site-nav" aria-label="Main">
          {LINKS.map((l) => (
            <TLink key={l.id} href={href(l.id)} label={l.label}>
              {l.label}
            </TLink>
          ))}
          <a className="site-nav__cv" href={PERSON.cv} download data-magnet>
            CV <Icon name="down" />
          </a>
        </nav>
        <div className="header-tools">
          <ThemeToggle />
          <button className="menu-btn" aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
            <span />
            <span />
          </button>
        </div>
      </header>
      <div id="menu" className="menu" data-open={open || undefined} aria-hidden={!open}>
        <nav aria-label="Mobile">
          {LINKS.map((l, i) => (
            <TLink key={l.id} href={href(l.id)} label={l.label} onClick={() => setOpen(false)} tabIndex={open ? 0 : -1} style={{ transitionDelay: `${0.08 + i * 0.05}s` }}>
              <span className="menu__ix">0{i + 1}</span>
              {l.label}
            </TLink>
          ))}
          <a href={PERSON.cv} download tabIndex={open ? 0 : -1} style={{ transitionDelay: "0.3s" }}>
            <span className="menu__ix">↓</span>Download CV
          </a>
        </nav>
        <p className="menu__foot" lang="ar" dir="rtl">
          {PERSON.nameAr}
        </p>
      </div>
    </>
  );
}

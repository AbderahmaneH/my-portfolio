"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const SECTIONS = [
  { id: "top", label: "Intro" },
  { id: "work", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
];

/* A hairline of reading progress on every page, and on the home page a quiet
   rail that names the section you're in and takes you to any other. */
export default function ScrollRail() {
  const bar = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const home = pathname === "/";
  const [active, setActive] = useState("top");

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      if (!home) return;
      let current = "top";
      for (const s of SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.45) current = s.id;
      }
      setActive(current);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, [home, pathname]);

  const go = (id: string) => {
    const el = id === "top" ? null : document.getElementById(id);
    if (window.__lenis) window.__lenis.scrollTo(el ?? 0, { offset: -80, duration: 1.6 });
    else (el ?? document.body).scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <div className="progress" aria-hidden="true">
        <i ref={bar} />
      </div>
      {home && (
        <nav className="rail" aria-label="Sections">
          {SECTIONS.map((s, i) => (
            <button key={s.id} type="button" className="rail__item" data-on={active === s.id || undefined} onClick={() => go(s.id)}>
              <span className="rail__label">
                <span className="rail__ix">0{i + 1}</span> {s.label}
              </span>
              <span className="rail__dot" />
            </button>
          ))}
        </nav>
      )}
    </>
  );
}

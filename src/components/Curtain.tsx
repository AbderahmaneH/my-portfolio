"use client";

import Link from "next/link";
import { useEffect, useRef, type ComponentProps } from "react";
import { usePathname, useRouter } from "next/navigation";
import { gsap } from "gsap";
import { EASE } from "@/lib/motion";

type GoDetail = { href: string; label?: string };

/** A Link that sweeps the page away behind a liquid curtain before navigating. */
export function TLink({ href, label, onClick, ...rest }: ComponentProps<typeof Link> & { href: string; label?: string }) {
  return (
    <Link
      href={href}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        const url = new URL(href, window.location.href);
        e.preventDefault();
        const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
        const strip = (p: string) => (p.startsWith(base) ? p.slice(base.length) : p).replace(/\/+$/, "") || "/";
        if (strip(url.pathname) === strip(window.location.pathname) || href.startsWith("#")) {
          // same page: glide to the anchor instead of reloading the route
          const el = url.hash ? document.querySelector<HTMLElement>(url.hash) : null;
          if (window.__lenis) window.__lenis.scrollTo(el ?? 0, { offset: -80, force: true, duration: 1.4 });
          else (el ?? document.body).scrollIntoView({ behavior: "smooth" });
          return;
        }
        window.dispatchEvent(new CustomEvent<GoDetail>("curtain:go", { detail: { href, label } }));
      }}
    />
  );
}

/* Rising: the edge leads in the middle. Lifting away: the middle lags behind.
   Both drawn in a 100×100 box stretched over the viewport. */
const rise = (y: number, b: number) => `M0 100 L0 ${y} Q50 ${y - b} 100 ${y} L100 100 Z`;
const lift = (y: number, b: number) => `M0 0 L0 ${y} Q50 ${y + b} 100 ${y} L100 0 Z`;

export default function Curtain() {
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<SVGPathElement>(null);
  const front = useRef<SVGPathElement>(null);
  const txt = useRef<HTMLSpanElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const busy = useRef(false);
  const first = useRef(true);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onGo = (e: Event) => {
      const { href, label } = (e as CustomEvent<GoDetail>).detail;
      if (busy.current) return;
      if (reduced) return router.push(href);
      busy.current = true;
      txt.current!.textContent = label ?? "";
      const a = { y: 100, b: 0 };
      const c = { y: 100, b: 0 };
      gsap.set(root.current, { visibility: "visible" });
      gsap
        .timeline({ onComplete: () => router.push(href) })
        .to(a, { y: 0, duration: 0.85, ease: EASE.inOut, onUpdate: () => back.current!.setAttribute("d", rise(a.y, a.b)) }, 0)
        .to(a, { b: 22, duration: 0.42, ease: EASE.out, yoyo: true, repeat: 1 }, 0)
        .to(c, { y: 0, duration: 0.85, ease: EASE.inOut, onUpdate: () => front.current!.setAttribute("d", rise(c.y, c.b)) }, 0.1)
        .to(c, { b: 22, duration: 0.42, ease: EASE.out, yoyo: true, repeat: 1 }, 0.1)
        .fromTo(txt.current, { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: EASE.out }, 0.55);
    };
    window.addEventListener("curtain:go", onGo);
    return () => window.removeEventListener("curtain:go", onGo);
  }, [router]);

  // the new page has mounted: lift the curtain away
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!busy.current) return;
    const id = requestAnimationFrame(() => {
      const a = { y: 100, b: 0 };
      const c = { y: 100, b: 0 };
      gsap
        .timeline({
          onComplete: () => {
            busy.current = false;
            gsap.set(root.current, { visibility: "hidden" });
            back.current!.setAttribute("d", rise(100, 0));
            front.current!.setAttribute("d", rise(100, 0));
          },
        })
        .to(txt.current, { yPercent: -60, opacity: 0, duration: 0.4, ease: EASE.inOut }, 0.05)
        .to(c, { y: 0, duration: 0.95, ease: EASE.inOut, onUpdate: () => front.current!.setAttribute("d", lift(c.y, c.b)) }, 0.15)
        .to(c, { b: 22, duration: 0.47, ease: EASE.out, yoyo: true, repeat: 1 }, 0.15)
        .to(a, { y: 0, duration: 0.95, ease: EASE.inOut, onUpdate: () => back.current!.setAttribute("d", lift(a.y, a.b)) }, 0.27)
        .to(a, { b: 22, duration: 0.47, ease: EASE.out, yoyo: true, repeat: 1 }, 0.27);
      window.dispatchEvent(new Event("page:enter"));
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return (
    <div ref={root} className="curtain" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <path ref={back} className="curtain__back" d={rise(100, 0)} />
        <path ref={front} className="curtain__front" d={rise(100, 0)} />
      </svg>
      <span ref={txt} className="curtain__label" />
    </div>
  );
}

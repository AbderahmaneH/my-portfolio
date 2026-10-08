"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TLink } from "../Curtain";
import Icon from "../Icon";
import { Chars } from "../ui";
import { MORE, PROJECTS } from "@/content/site";

gsap.registerPlugin(ScrollTrigger);

/* Cards stack as you scroll: each one settles on the pile, and the one beneath
   eases back and fades a little, like pages laid on a desk. */
export default function Work() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const mm = gsap.matchMedia();
    // the text of a card arrives in a short cascade once the card has landed
    const cascade = (card: HTMLElement, start: string) =>
      gsap.from(card.querySelectorAll(".pcard__meta, .pcard__name, .pcard__desc, .pcard__role, .chips li"), {
        y: 28,
        opacity: 0,
        duration: 1,
        ease: "expo.out",
        stagger: 0.06,
        scrollTrigger: { trigger: card, start, once: true },
      });

    mm.add("(min-width: 960px) and (min-height: 700px)", () => {
      const cards = gsap.utils.toArray<HTMLElement>(".pcard", root.current);
      cards.forEach((card, i) => {
        const link = card.querySelector<HTMLElement>(".pcard__link")!;
        const img = card.querySelector<HTMLElement>(".pcard__media img")!;
        const big = card.querySelector<HTMLElement>(".pcard__big");
        // arriving: the card swings up out of depth and settles flat
        gsap.fromTo(
          card,
          { rotateX: 24, y: 140, scale: 0.86, opacity: 0.25, transformOrigin: "50% 100%" },
          { rotateX: 0, y: 0, scale: 1, opacity: 1, ease: "power2.out", scrollTrigger: { trigger: card, start: "top bottom", end: "top 35%", scrub: 0.8 } },
        );
        // the cover pulls focus as it lands, then keeps drifting
        gsap.fromTo(img, { scale: 1.22, yPercent: -3 }, { scale: 1.03, yPercent: 2, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true } });
        if (big) gsap.fromTo(big, { yPercent: 40 }, { yPercent: -40, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true } });
        cascade(card, "top 55%");
        // leaving: tilt back under the next card and dim
        const next = cards[i + 1];
        if (next)
          gsap.to(link, {
            scale: 0.92 + i * 0.006,
            rotateX: -7,
            y: -24,
            "--shade": 0.6,
            transformOrigin: "50% 0%",
            ease: "none",
            scrollTrigger: { trigger: next, start: "top bottom", end: "top 18%", scrub: true },
          });
      });
    });

    mm.add("(max-width: 959px), (max-height: 699px)", () => {
      gsap.utils.toArray<HTMLElement>(".pcard", root.current).forEach((card) => {
        gsap.fromTo(
          card,
          { rotateX: 14, y: 70, scale: 0.94, opacity: 0.3, transformOrigin: "50% 100%" },
          { rotateX: 0, y: 0, scale: 1, opacity: 1, ease: "power2.out", scrollTrigger: { trigger: card, start: "top bottom", end: "top 55%", scrub: 0.6 } },
        );
        const img = card.querySelector<HTMLElement>(".pcard__media img")!;
        gsap.fromTo(img, { scale: 1.2 }, { scale: 1, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "top 30%", scrub: true } });
        cascade(card, "top 70%");
      });
    });
    // a soft light follows the pointer around each card's edge
    const off: (() => void)[] = [];
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches)
      gsap.utils.toArray<HTMLElement>(".pcard__link", root.current).forEach((c) => {
        const body = c.querySelector<HTMLElement>(".pcard__body")!;
        const move = (e: PointerEvent) => {
          const b = c.getBoundingClientRect();
          const bb = body.getBoundingClientRect();
          c.style.setProperty("--mx", `${e.clientX - b.left}px`);
          c.style.setProperty("--my", `${e.clientY - b.top}px`);
          body.style.setProperty("--bx", `${e.clientX - bb.left}px`);
          body.style.setProperty("--by", `${e.clientY - bb.top}px`);
        };
        c.addEventListener("pointermove", move);
        off.push(() => c.removeEventListener("pointermove", move));
      });
    return () => {
      mm.revert();
      off.forEach((f) => f());
    };
  }, []);

  return (
    <section ref={root} id="work" className="work" data-shape="1" aria-labelledby="work-title">
      <div className="section-head">
        <p className="eyebrow">Selected work</p>
        <h2 id="work-title" className="section-title" data-m="chars" aria-label="Things I've built.">
          <Chars text="Things I've" /> <Chars text="built." className="grad-chars" />
        </h2>
        <p className="section-note" data-m="rise">
          First the work from my studies at ENSIA: privacy, satellites, signals, security and mobile. Then a live prediction desk and the production apps I build at Yantic. Every page says exactly what my part was.
        </p>
      </div>

      <div className="stack">
        {PROJECTS.map((p, i) => (
          <article key={p.slug} className="pcard" style={{ "--i": i, "--pacc": p.accent } as CSSProperties}>
            <TLink href={`/work/${p.slug}`} label={p.name} className="pcard__link" data-cursor="Open">
              <div className="pcard__media">
                <img src={p.cover} alt={`${p.name}: ${p.tagline}`} width={1800} height={1012} loading={i < 2 ? "eager" : "lazy"} decoding="async" />
              </div>
              <div className="pcard__body">
                <span className="pcard__big" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="pcard__meta">
                  <span className="pcard__ix">{String(i + 1).padStart(2, "0")}</span>
                  <span>{p.domain}</span>
                </div>
                <h3 className="pcard__name">
                  {p.name}
                  <Icon name="out" />
                </h3>
                <p className="pcard__desc">{p.descriptor}</p>
                <p className="pcard__role">
                  {p.role} <span>· {p.year}</span>
                </p>
                <ul className="chips">
                  {p.stack.slice(0, 4).map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </TLink>
          </article>
        ))}
      </div>

      <div className="more" data-m="stagger">
        <h3 className="more__title">
          Also <em>built</em>
        </h3>
        {MORE.map((m) =>
          m.href ? (
            <a key={m.name} className="more__row" href={m.href} target="_blank" rel="noreferrer">
              <span className="more__name">
                {m.name} <Icon name="out" />
              </span>
              <span className="more__what">{m.what}</span>
              <span className="more__stack">{m.stack}</span>
            </a>
          ) : (
            <div key={m.name} className="more__row">
              <span className="more__name">{m.name}</span>
              <span className="more__what">{m.what}</span>
              <span className="more__stack">{m.stack}</span>
            </div>
          ),
        )}
      </div>
    </section>
  );
}

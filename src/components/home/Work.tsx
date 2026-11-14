"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TLink } from "../Curtain";
import Icon from "../Icon";
import { Chars } from "../ui";
import { DUR, EASE, STAGGER, TRAVEL } from "@/lib/motion";
import { MORE, PROJECTS } from "@/content/site";

gsap.registerPlugin(ScrollTrigger);

const two = (n: number) => String(n).padStart(2, "0");
/** a card counts as the one on top once it is within this share of the viewport of where it sticks */
const LEAD = 0.3;
/** px before the next card touches it at which a card starts to settle back */
const COVER_LEAD = 80;

/* Cards stack as you scroll: each one settles on the pile, and the one beneath
   eases back and fades a little, like pages laid on a desk.

   Beside the pile (above it on narrow screens) is the stage: a counter, and an empty
   box. The particle field reads which project is on top from `data-project` and forms
   that project's shape inside the box. */
export default function Work() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  // the field only looks at the page when something tells it to
  useEffect(() => {
    window.dispatchEvent(new Event("field:refresh"));
  }, [active]);

  useEffect(() => {
    const el = root.current!;
    const grid = el.querySelector<HTMLElement>(".work__grid")!;
    const stack = el.querySelector<HTMLElement>(".stack")!;
    const cards = gsap.utils.toArray<HTMLElement>(".pcard", el);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* Where each card sits in the flow, where it sticks, and how tall it is. Sticky
       positioning and the cards' own transforms both lie about this to anything that
       measures boxes, so it is added up from layout heights, which neither changes. */
    let tops: number[] = [];
    let slots: number[] = [];
    let heights: number[] = [];
    const measure = () => {
      const gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
      let y = stack.getBoundingClientRect().top + window.scrollY;
      heights = cards.map((c) => c.offsetHeight);
      slots = cards.map((c) => parseFloat(getComputedStyle(c).top) || 0);
      tops = heights.map((h) => {
        const t = y;
        y += h + gap;
        return t;
      });
      // when the stage sits above the pile it must let go exactly when the pile does:
      // a sticky box is released by its bottom margin, so give it the room the last
      // card still needs (see .stage in globals.css)
      const n = cards.length - 1;
      const exit = `${Math.round(heights[n] + slots[n] - slots[0])}px`;
      if (grid.style.getPropertyValue("--exit") !== exit) grid.style.setProperty("--exit", exit);
    };
    const vh = () => window.innerHeight;
    /** scroll position at which card i enters from the bottom / reaches its slot */
    const enters = (i: number) => tops[i] - vh();
    const lands = (i: number) => tops[i] - slots[i];
    /** ... and at which card i + 1 is about to start covering card i */
    const covers = (i: number) => Math.max(enters(i + 1), tops[i + 1] - slots[i] - heights[i] - COVER_LEAD);

    // the text of a card arrives in a short cascade once the card is the one on top
    const cascades = reduced
      ? []
      : cards.map((card) =>
          gsap.from(card.querySelectorAll(".pcard__meta, .pcard__name, .pcard__desc, .pcard__role, .chips"), {
            y: TRAVEL.rise,
            opacity: 0,
            duration: DUR.reveal,
            ease: EASE.out,
            stagger: STAGGER.item,
            paused: true,
          }),
        );

    // which card is on top: plain arithmetic on the scroll position, so it also works
    // with motion reduced and never depends on an animation having run
    const update = () => {
      const y = window.scrollY;
      let top = 0;
      for (let i = 1; i < cards.length; i++) if (y >= lands(i) - vh() * LEAD) top = i;
      setActive(top);
      for (let i = 0; i < cascades.length; i++) if (y >= lands(i) - vh() * LEAD && cascades[i].paused()) cascades[i].play();
    };
    const remeasure = () => {
      measure();
      update();
    };
    remeasure();
    window.addEventListener("scroll", update, { passive: true });
    ScrollTrigger.addEventListener("refreshInit", remeasure);
    const ro = new ResizeObserver(() => ScrollTrigger.refresh());
    ro.observe(stack);

    const mm = gsap.matchMedia();
    if (!reduced) {
      mm.add("(min-height: 600px)", () => {
        cards.forEach((card, i) => {
          const link = card.querySelector<HTMLElement>(".pcard__link")!;
          const img = card.querySelector<HTMLElement>(".pcard__media img")!;
          const big = card.querySelector<HTMLElement>(".pcard__big");
          const through = { start: () => enters(i), end: () => tops[i] + heights[i], scrub: true };
          // arriving: the card swings up out of depth and is flat by the time it sticks
          gsap.fromTo(
            card,
            { rotateX: 24, y: 140, scale: 0.86, opacity: 0.7, transformOrigin: "50% 100%" },
            { rotateX: 0, y: 0, scale: 1, opacity: 1, ease: EASE.out, scrollTrigger: { start: () => enters(i), end: () => lands(i), scrub: 0.8 } },
          );
          // the cover pulls focus as it lands, then keeps drifting
          gsap.fromTo(img, { scale: 1.22, yPercent: -3 }, { scale: 1.03, yPercent: 2, ease: "none", scrollTrigger: through });
          if (big) gsap.fromTo(big, { yPercent: 40 }, { yPercent: -40, ease: "none", scrollTrigger: through });
          // leaving: tilt back under the next card and dim
          if (i < cards.length - 1)
            gsap.to(link, {
              scale: 0.92 + i * 0.006,
              rotateX: -7,
              y: -24,
              "--shade": 0.6,
              transformOrigin: "50% 0%",
              ease: "none",
              // the card on top stays crisp until the next one actually reaches it
              scrollTrigger: { start: () => covers(i), end: () => lands(i + 1), scrub: true },
            });
        });
      });

      // short screens: nothing sticks, the cards simply rise into place
      mm.add("(max-height: 599px)", () => {
        cards.forEach((card, i) => {
          const img = card.querySelector<HTMLElement>(".pcard__media img")!;
          gsap.fromTo(
            card,
            { rotateX: 14, y: 70, scale: 0.94, opacity: 0.3, transformOrigin: "50% 100%" },
            { rotateX: 0, y: 0, scale: 1, opacity: 1, ease: EASE.out, scrollTrigger: { start: () => enters(i), end: () => tops[i] - vh() * 0.55, scrub: 0.6 } },
          );
          gsap.fromTo(img, { scale: 1.2 }, { scale: 1, ease: "none", scrollTrigger: { start: () => enters(i), end: () => tops[i] - vh() * 0.3, scrub: true } });
        });
      });
    }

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
      window.removeEventListener("scroll", update);
      ScrollTrigger.removeEventListener("refreshInit", remeasure);
      ro.disconnect();
      mm.revert();
      cascades.forEach((c) => c.revert());
      off.forEach((f) => f());
    };
  }, []);

  return (
    <section ref={root} id="work" className="work" data-field="ambient" aria-labelledby="work-title">
      <div className="section-head">
        <p className="eyebrow">Selected work</p>
        <h2 id="work-title" className="section-title" data-m="chars" aria-label="Things I've built.">
          <Chars text="Things I've" /> <Chars text="built." className="grad-chars" />
        </h2>
        <p className="section-note" data-m="rise">
          First the work from my studies at ENSIA: privacy, satellites, signals, security and mobile. Then a live prediction desk and the production apps I build at Yantic. Every page says exactly what my part was.
        </p>
      </div>

      <div className="work__grid" data-field="project" data-project={PROJECTS[active].slug} data-tint={PROJECTS[active].accent}>
        {/* decorative: the same number and name are on the card itself */}
        <div className="stage" aria-hidden="true" style={{ "--pacc": PROJECTS[active].accent } as CSSProperties}>
          <div className="stage__shape" />
          <div className="stage__meta">
            <p className="stage__count">
              <span className="stage__now">
                <span key={active}>{two(active + 1)}</span>
              </span>
              <span className="stage__of">/ {two(PROJECTS.length)}</span>
            </p>
            <p className="stage__name">
              <span key={active}>{PROJECTS[active].name}</span>
            </p>
            <span className="stage__bar">
              <i style={{ transform: `scaleX(${(active + 1) / PROJECTS.length})` }} />
            </span>
          </div>
        </div>
        <div className="stack">
          {PROJECTS.map((p, i) => (
            <article key={p.slug} className="pcard" style={{ "--i": i, "--pacc": p.accent } as CSSProperties}>
              <TLink href={`/work/${p.slug}`} label={p.name} className="pcard__link">
                <div className="pcard__media">
                  <img src={p.cover} alt={`${p.name}: ${p.tagline}`} width={1800} height={1012} loading={i < 2 ? "eager" : "lazy"} decoding="async" />
                </div>
                <div className="pcard__body">
                  <span className="pcard__big" aria-hidden="true">
                    {two(i + 1)}
                  </span>
                  <div className="pcard__meta">
                    <span className="pcard__ix">{two(i + 1)}</span>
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
      </div>

      <div className="more" data-field="ambient" data-m="stagger">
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

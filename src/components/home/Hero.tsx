"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { TLink } from "../Curtain";
import Icon from "../Icon";
import { Chars, Clock } from "../ui";
import { PERSON } from "@/content/site";

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  // the intro waits for the preloader to lift
  useEffect(() => {
    const el = root.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.set(".hero__title .char", { yPercent: 110, opacity: 0, filter: "blur(10px)" });
      gsap.set(".hero [data-intro]", { y: 20, opacity: 0 });
    }, el);
    const play = () =>
      ctx.add(() => {
        gsap
          .timeline({ delay: 0.1 })
          .to(".hero__title .char", { yPercent: 0, opacity: 1, filter: "blur(0px)", duration: 1.6, ease: "expo.out", stagger: 0.03, clearProps: "transform,filter" })
          .to(".hero [data-intro]", { y: 0, opacity: 1, duration: 1.4, ease: "expo.out", stagger: 0.1 }, 0.3);
      });
    if (window.__introDone) play();
    else window.addEventListener("intro:done", play, { once: true });
    return () => {
      window.removeEventListener("intro:done", play);
      ctx.revert();
    };
  }, []);

  return (
    <section ref={root} className="hero" data-shape="0" aria-labelledby="hero-title">
      <div className="hero__meta" aria-hidden="true" data-intro>
        <span>AI engineering · ENSIA</span>
        <span>
          Algiers · <Clock />
        </span>
      </div>

      <p className="hero__hint" data-intro>
        That&rsquo;s <b lang="ar">{PERSON.fullAr}</b>, my name, drawn in points. Tap it to switch between my first and family name, or move through it.
      </p>

      <div className="hero__copy">
        <p className="status" data-intro>
          <span className="breath" aria-hidden="true" />
          <span>
            Currently building <b>Yantic Pro</b> &amp; <b>SmartStock</b> at Yantic
          </span>
        </p>
        <h1 id="hero-title" className="hero__title" aria-label={PERSON.name}>
          <Chars text={PERSON.first} className="line" />
          <Chars text={PERSON.last} className="line line--accent" />
        </h1>
        <p className="hero__lede" data-intro>
          AI engineering student at ENSIA and developer at Yantic. I build <b>machine-learning systems</b> and the <b>production software</b> around them: apps that work offline, data that stays private, models that read cities from orbit.
        </p>
        <div className="hero__cta" data-intro>
          <TLink href="#work" className="btn btn--solid" data-magnetic="0.25">
            See the work <Icon name="right" />
          </TLink>
          <a href={PERSON.cv} download className="btn" data-magnetic="0.25">
            Download CV <Icon name="down" />
          </a>
        </div>
      </div>

      <div className="hero__scroll" aria-hidden="true" data-intro>
        <i />
      </div>
    </section>
  );
}

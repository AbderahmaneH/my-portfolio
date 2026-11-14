"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TLink } from "../Curtain";
import Icon from "../Icon";
import { Chars } from "../ui";
import { PERSON } from "@/content/site";

gsap.registerPlugin(ScrollTrigger);

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  // the intro waits for the preloader to lift
  useEffect(() => {
    const el = root.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.set(".hero__title .char", { yPercent: 110, opacity: 0, filter: "blur(10px)" });
      gsap.set(".hero [data-intro]", { y: 20, opacity: 0 });
      // leaving: the copy lifts and thins out as the field takes over
      gsap.to(".hero__copy", { yPercent: -14, opacity: 0, ease: "none", scrollTrigger: { trigger: el, start: "8% top", end: "62% top", scrub: 0.4 } });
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
      <div className="hero__copy">
        <h1 id="hero-title" className="hero__title" aria-label={PERSON.name}>
          <Chars text={PERSON.first} className="line" />
          <Chars text={PERSON.last} className="line line--accent" />
        </h1>
        <p className="hero__lede" data-intro>
          AI engineering student at ENSIA and developer at Yantic. I build <b>machine-learning systems</b> and the <b>production software</b> around them: apps that work offline, data that stays private, models that read cities from orbit.
        </p>
        <div className="hero__cta" data-intro>
          <TLink href="#work" className="btn btn--solid" data-magnet>
            See the work <Icon name="right" />
          </TLink>
          <a href={PERSON.cv} download className="btn" data-magnet>
            Download CV <Icon name="down" />
          </a>
        </div>
      </div>

    </section>
  );
}

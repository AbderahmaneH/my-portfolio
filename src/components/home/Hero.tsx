"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { TLink } from "../Curtain";
import Icon from "../Icon";
import { Chars } from "../ui";
import type { IntroDetail } from "../Preloader";
import { DUR, EASE, INTRO, STAGGER, TRAVEL } from "@/lib/motion";
import { introTimeLeft } from "@/lib/intro";
import { PERSON } from "@/content/site";

gsap.registerPlugin(ScrollTrigger, SplitText);

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  // the hero waits for the intro to hand over, then arrives line by line:
  // the name leads, the paragraph follows, the buttons come last and quietest
  useEffect(() => {
    const el = root.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // arrived after the intro's deadline: the text is already being read, so nothing is
    // hidden and nothing is replayed
    const late = !window.__introDone && introTimeLeft() <= 0;
    let played = late;
    let rate = 1;
    let ledeTween: gsap.core.Tween | undefined;
    let split: SplitText | undefined;

    const ctx = gsap.context(() => {
      if (!late) {
        gsap.set(".hero__title .line", { yPercent: TRAVEL.mask });
        gsap.set(".hero__cta", { y: TRAVEL.rise * 0.6, opacity: 0 });
      }
      // the paragraph is cut into the lines it actually wraps to, and cut again on resize
      if (!late) split = SplitText.create(".hero__lede", {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        aria: "none",
        linesClass: "hero__lede-line",
        onSplit: (self) => {
          // a re-split after the reveal has started must not hide the text again
          ledeTween = gsap.from(self.lines, { yPercent: TRAVEL.mask, duration: DUR.reveal, ease: EASE.out, stagger: STAGGER.line, paused: !played });
          if (played) ledeTween.progress(1);
          return ledeTween;
        },
      });
      // leaving: the copy lifts and thins out as the page moves on
      gsap.to(".hero__copy", { yPercent: -14, opacity: 0, ease: "none", scrollTrigger: { trigger: el, start: "8% top", end: "62% top", scrub: 0.4 } });
    }, el);

    const play = (e?: Event) => {
      if (played) return;
      played = true;
      if ((e as CustomEvent<IntroDetail> | undefined)?.detail?.skipped) rate = INTRO.skipRate;
      ctx.add(() => {
        const tl = gsap.timeline({ delay: INTRO.heroDelay });
        tl.to(".hero__title .line", { yPercent: 0, duration: DUR.reveal, ease: EASE.out, stagger: STAGGER.line }, 0);
        if (ledeTween) tl.add(ledeTween.play(), STAGGER.line * 2.5);
        tl.to(".hero__cta", { y: 0, opacity: 1, duration: DUR.revealShort, ease: EASE.out }, STAGGER.line * 5);
        tl.timeScale(rate);
      });
    };
    if (window.__introDone) play();
    else window.addEventListener("intro:done", play, { once: true });
    return () => {
      window.removeEventListener("intro:done", play);
      split?.revert();
      ctx.revert();
    };
  }, []);

  return (
    <section ref={root} className="hero" data-field="name" aria-labelledby="hero-title">
      <div className="hero__copy">
        <h1 id="hero-title" className="hero__title" aria-label={PERSON.name}>
          <span className="mask">
            <Chars text={PERSON.first} className="line" />
          </span>
          <span className="mask">
            <Chars text={PERSON.last} className="line line--accent" />
          </span>
        </h1>
        <p className="hero__lede">
          AI engineering student at ENSIA and developer at Yantic. I build <b>machine-learning systems</b> and the <b>production software</b> around them: apps that work offline, data that stays private, models that read cities from orbit.
        </p>
        <div className="hero__cta">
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

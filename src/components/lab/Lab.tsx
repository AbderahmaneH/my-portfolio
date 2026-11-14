"use client";

import { useEffect, useRef, useState, type ComponentType, type KeyboardEvent } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Chars } from "../ui";
import Federated from "./Federated";
import Injection from "./Injection";
import Locator from "./Locator";
import OfflineQueue from "./OfflineQueue";
import type { DemoProps } from "./kit";

/* The lab: four ideas from the case studies, small enough to run on the page.
   Each one computes what it shows; none of them is a recording. */

const DEMOS: { slug: string; tab: string; from: string; C: ComponentType<DemoProps> }[] = [
  { slug: "federated", tab: "Train without seeing", from: "Private Faces", C: Federated },
  { slug: "campus", tab: "Find the room", from: "Amphi Locator", C: Locator },
  { slug: "nosql", tab: "Break the login", from: "No SQL, But Injection", C: Injection },
  { slug: "yantic-pro", tab: "Lose the signal", from: "Yantic Pro", C: OfflineQueue },
];

export default function Lab() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const Current = DEMOS[active].C;

  // experiments differ in height; everything below needs its scroll positions re-measured
  useEffect(() => {
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 80);
    // on phones the tab strip scrolls sideways: keep the chosen tab in view
    const strip = tabs.current[active]?.parentElement;
    const tab = tabs.current[active];
    if (strip && tab && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: tab.offsetLeft - 24, behavior: "smooth" });
    return () => window.clearTimeout(id);
  }, [active]);

  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (active + d + DEMOS.length) % DEMOS.length;
    setActive(n);
    tabs.current[n]?.focus();
  };

  return (
    <section id="lab" className="lab" data-field="ambient" aria-labelledby="lab-title">
      <div className="section-head">
        <p className="eyebrow">The lab</p>
        <h2 id="lab-title" className="section-title" data-m="chars" aria-label="Small enough to run here.">
          <Chars text="Small enough to" /> <Chars text="run here." className="grad-chars" />
        </h2>
        <p className="section-note" data-m="rise">
          Four ideas from the projects above, rebuilt as miniatures that run in your browser. They are not recordings: flip a switch, move your pointer, send a payload, and the
          numbers change.
        </p>
      </div>

      <div className="lab__frame" data-m="rise">
        <div className="lab__tabs" role="tablist" aria-label="Experiments" onKeyDown={onKey}>
          {DEMOS.map((d, i) => (
            <button
              key={d.slug}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`lab-tab-${d.slug}`}
              aria-selected={active === i}
              aria-controls="lab-panel"
              tabIndex={active === i ? 0 : -1}
              className="lab__tab"
              onClick={() => setActive(i)}
            >
              <span className="lab__ix">{String(i + 1).padStart(2, "0")}</span>
              <span className="lab__name">{d.tab}</span>
              <span className="lab__from">{d.from}</span>
            </button>
          ))}
        </div>
        <div id="lab-panel" role="tabpanel" aria-labelledby={`lab-tab-${DEMOS[active].slug}`} className="lab__panel" key={active}>
          <Current />
        </div>
      </div>
    </section>
  );
}

const BY_SLUG = Object.fromEntries(DEMOS.map((d) => [d.slug, d.C]));

/** The same experiment, shown on its own case page. */
export function CaseDemo({ slug }: { slug: string }) {
  const C = BY_SLUG[slug];
  if (!C) return null;
  return (
    <section className="case__try" aria-labelledby="try-title">
      <p className="eyebrow">Try it</p>
      <h2 id="try-title" className="case__h2" data-m="chars" aria-label="The idea, running">
        <Chars text="The idea, running" />
      </h2>
      <div className="lab__frame" data-m="rise">
        <div className="lab__panel">
          <C embedded />
        </div>
      </div>
    </section>
  );
}

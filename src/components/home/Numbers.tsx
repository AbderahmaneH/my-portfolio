import type { CSSProperties } from "react";
import { TLink } from "../Curtain";
import { Chars } from "../ui";

/* The work, counted. Every figure comes from a case study and links back to it. */
const FIGURES: { value: string; unit?: string; text: string; slug: string; from: string }[] = [
  { value: "0", text: "face photos leave a device while the shared model trains.", slug: "federated", from: "Private Faces" },
  { value: "88.6", unit: "%", text: "test accuracy from one classifier, used unchanged on four cities.", slug: "urban", from: "Urban Sprawl" },
  { value: "24", unit: "years", text: "of Landsat imagery, 2000 to 2024, turned into growth maps.", slug: "urban", from: "Urban Sprawl" },
  { value: "9", unit: "seasons", text: "of Fantasy Premier League data behind every points forecast.", slug: "fpl", from: "FPL Assistant" },
  { value: "3", unit: "languages", text: "in the app installers use every day: Arabic first, then French and English.", slug: "yantic-pro", from: "Yantic Pro" },
  { value: "256", unit: "bit", text: "AES-GCM encryption on every scheduled backup.", slug: "smartstock", from: "SmartStock" },
];

/** Digits that roll into place like a counter. Without JavaScript they simply read as the number. */
function Roll({ value }: { value: string }) {
  let k = 0;
  return (
    <span className="roll" data-m="roll" aria-hidden="true">
      {[...value].map((c, i) =>
        /\d/.test(c) ? (
          <span key={i} className="roll__col">
            <span className="roll__strip" style={{ "--d": Number(c), "--k": k++ } as CSSProperties}>
              {Array.from({ length: 10 }, (_, n) => (
                <span key={n}>{n}</span>
              ))}
            </span>
          </span>
        ) : (
          <span key={i}>{c}</span>
        ),
      )}
    </span>
  );
}

export default function Numbers() {
  return (
    <section className="numbers" data-field="ambient" aria-labelledby="numbers-title">
      <div className="section-head">
        <p className="eyebrow">In numbers</p>
        <h2 id="numbers-title" className="section-title" data-m="chars" aria-label="The work, counted.">
          <Chars text="The work," /> <Chars text="counted." className="grad-chars" />
        </h2>
      </div>
      <ul className="numbers__grid" data-m="stagger">
        {FIGURES.map((f) => (
          <li key={f.text}>
            <TLink href={`/work/${f.slug}`} label={f.from} className="figure">
              <span className="figure__value">
                <span className="sr-only">
                  {f.value}
                  {f.unit === "%" ? "%" : f.unit ? ` ${f.unit}` : ""}
                </span>
                <Roll value={f.value} />
                {f.unit && (
                  <span className={f.unit === "%" ? "figure__pct" : "figure__unit"} aria-hidden="true">
                    {f.unit}
                  </span>
                )}
              </span>
              <span className="figure__text">{f.text}</span>
              <span className="figure__from">{f.from}</span>
            </TLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

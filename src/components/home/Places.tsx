import { TLink } from "../Curtain";

const PLACES = [
  { org: "ENSIA", what: "State Engineer in AI", note: "Higher School of AI · Algiers", when: "2023 – 2028", href: "#about" },
  { org: "Yantic", what: "Software Developer", note: "Production apps · Algiers", when: "Jul 2026 – now", href: "#experience" },
  { org: "Sonatrach", what: "IT Intern", note: "RIZ Arzew · Service Informatique", when: "Sep – Oct 2026", href: "#experience" },
];

/* Where the work happened, at a glance: three names, three roles. */
export default function Places() {
  return (
    <section className="places" data-field="ambient" aria-label="Where I work and study">
      <ul className="places__list" data-m="stagger">
        {PLACES.map((p) => (
          <li key={p.org}>
            <TLink href={p.href} label={p.org} className="place">
              <span className="place__when mono">{p.when}</span>
              <span className="place__org">{p.org}</span>
              <span className="place__what">{p.what}</span>
              <span className="place__note">{p.note}</span>
            </TLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

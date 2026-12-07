import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { TLink } from "@/components/Curtain";
import Icon from "@/components/Icon";
import Motion from "@/components/Motion";
import Pipeline from "@/components/case/Pipeline";
import { CaseDemo } from "@/components/lab/Lab";
import { Footer } from "@/components/home/Sections";
import { Chars, Fill } from "@/components/ui";
import { PERSON, PROJECTS, getProject, isTodo } from "@/content/site";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = getProject(slug);
  if (!data) return {};
  const { project: p } = data;
  return {
    title: `${p.name}: ${p.descriptor} · ${PERSON.name}`,
    description: p.summary[0],
    openGraph: { images: [{ url: p.cover, width: 1800, height: 1012 }] },
  };
}

export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const data = getProject(slug);
  if (!data) notFound();
  const { project: p, next, index } = data;

  return (
    <>
      <main id="top" className="case" data-accent={p.accent} style={{ "--pacc": p.accent } as CSSProperties}>
        <TLink href="/#work" label="Work" className="back-link">
          <Icon name="left" /> All work
        </TLink>

        <header className="case__head">
          <p className="eyebrow">
            {p.domain} · case {String(index + 1).padStart(2, "0")}/{String(PROJECTS.length).padStart(2, "0")}
          </p>
          <h1 className="case__title" data-m="chars" aria-label={p.name}>
            <Chars text={p.name} />
          </h1>
          <p className="case__tagline" data-m="rise">
            {p.tagline}
          </p>
        </header>

        <figure className="case__cover" data-m="grow">
          <img src={p.cover} alt={`${p.name}: ${p.tagline}`} width={1800} height={1012} />
        </figure>

        <div className="case__body">
          <div className="case__text" data-m="rise">
            <p className="case__full">{p.title}</p>
            {p.summary.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
            {p.myPart && (
              <>
                <h2 className="case__sub">My part</h2>
                <ul className="case__part">
                  {p.myPart.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <dl className="facts" data-m="stagger">
            <div>
              <dt>Role</dt>
              <dd>
                <Fill v={p.role} />
              </dd>
            </div>
            <div>
              <dt>Team</dt>
              <dd>{p.team}</dd>
            </div>
            <div>
              <dt>Year</dt>
              <dd>
                <Fill v={p.year} />
              </dd>
            </div>
            <div>
              <dt>Built with</dt>
              <dd>{p.stack.join(", ")}</dd>
            </div>
            <div>
              <dt>Links</dt>
              <dd className="facts__links">
                {p.links.length === 0 && <span style={{ color: "var(--muted)" }}>{/Yantic/.test(p.role) ? "Company code, private" : "Repository is private"}</span>}
                {p.links.map((l) =>
                  isTodo(l.href) ? (
                    <Fill key={l.label} v={l.href} />
                  ) : (
                    <a key={l.href} className="arrow-link" href={l.href} target="_blank" rel="noreferrer">
                      {l.label} <Icon name="out" />
                    </a>
                  ),
                )}
              </dd>
            </div>
          </dl>
        </div>

        <section className="case__how" aria-labelledby="how-title">
          <p className="eyebrow">Pipeline</p>
          <h2 id="how-title" className="case__h2" data-m="chars" aria-label="How it works">
            <Chars text="How it works" />
          </h2>
          <Pipeline steps={p.steps} />
        </section>

        <CaseDemo slug={p.slug} />

        <section className="figs" aria-label={`${p.name} figures`}>
          {p.figures.map((f, i) => (
            <figure key={f.src} className="fig">
              <div className="fig__frame" data-m="clip">
                <img src={f.src} alt={f.caption} width={f.w ?? 1800} height={f.h ?? 1012} loading="lazy" data-m="parallax" />
              </div>
              <figcaption>
                <span className="mono">fig. {String(i + 1).padStart(2, "0")}</span>
                {f.caption}
              </figcaption>
            </figure>
          ))}
        </section>

        <nav className="next-case" aria-label="Next case" style={{ "--pacc": next.accent } as CSSProperties}>
          <TLink href={`/work/${next.slug}`} label={next.name} className="next-case__link">
            <span className="eyebrow">Next case</span>
            <span className="next-case__name">
              {next.name} <Icon name="right" />
            </span>
            <span className="next-case__what">{next.descriptor}</span>
            <img className="next-case__thumb" src={next.cover} alt="" width={1800} height={1012} loading="lazy" />
          </TLink>
        </nav>
      </main>
      <Footer />
      <Motion />
    </>
  );
}

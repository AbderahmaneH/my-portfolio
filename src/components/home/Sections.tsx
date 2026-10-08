import Icon from "../Icon";
import { TLink } from "../Curtain";
import BigName from "../BigName";
import SkillSphere from "./SkillSphere";
import { Chars, Clock, CopyEmail, Fill } from "../ui";
import { COURSEWORK, EXPERIENCE, LANGUAGES, PERSON, SKILLS } from "@/content/site";

export function Experience() {
  return (
    <section id="experience" className="xp" data-shape="2" aria-labelledby="xp-title">
      <div className="section-head">
        <p className="eyebrow">Experience</p>
        <h2 id="xp-title" className="section-title" data-m="chars" aria-label="Out in the field.">
          <Chars text="Out in the" /> <Chars text="field." className="grad-chars" />
        </h2>
        <p className="section-note" data-m="rise">
          Where the code meets real companies, real users and real deadlines.
        </p>
      </div>
      <ol className="xp__list">
        <span className="xp__rail" aria-hidden="true">
          <i data-m="line" />
        </span>
        {EXPERIENCE.map((e, i) => (
          <li key={e.org} className="xp__item" data-m="rise">
            <span className="xp__node" aria-hidden="true" data-m="node" />
            <div className="xp__when">
              <span className="xp__ix">{String(i + 1).padStart(2, "0")}</span>
              <Fill v={e.period} />
              <span className="xp__kind">
                <Fill v={e.kind} />
              </span>
            </div>
            <div className="xp__body">
              <h3 className="xp__org">{e.org}</h3>
              <p className="xp__note">{e.orgNote}</p>
              <p className="xp__role">
                <Fill v={e.role} />
                <span aria-hidden="true"> · </span>
                <Fill v={e.place} />
              </p>
              <ul className="xp__points">
                {e.points.map((p) => (
                  <li key={p}>
                    <Fill v={p} />
                  </li>
                ))}
              </ul>
              {e.org === "Yantic" && (
                <div className="xp__links">
                  <TLink href="/work/yantic-pro" label="Yantic Pro">
                    Yantic Pro case <Icon name="right" />
                  </TLink>
                  <TLink href="/work/smartstock" label="SmartStock">
                    SmartStock case <Icon name="right" />
                  </TLink>
                </div>
              )}
              <ul className="chips">
                {e.tags.map((t) => (
                  <li key={t}>
                    <Fill v={t} />
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function About() {
  return (
    <section id="about" className="about" data-shape="3" aria-labelledby="about-title">
      <div className="section-head">
        <p className="eyebrow">About</p>
        <h2 id="about-title" className="section-title" data-m="chars" aria-label="The person behind it.">
          <Chars text="The person" /> <Chars text="behind it." className="grad-chars" />
        </h2>
      </div>

      <div className="about__grid">
        <figure className="portrait" data-m="clip">
          <img src={PERSON.portrait} alt={`Portrait of ${PERSON.name}`} width={868} height={1085} loading="lazy" />
          <figcaption>
            <span>{PERSON.name}</span>
            <span>Algiers</span>
          </figcaption>
        </figure>

        <div className="about__text">
          <p className="about__lead" data-m="rise">
            I study Artificial Intelligence at ENSIA in Algiers, on the five-year State Engineer track, and I write <em>production code</em> at Yantic.
          </p>
          <div className="about__body" data-m="rise">
            <p>
              At school my work leans toward systems that respect privacy and survive messy data: a face-recognition model that never sees
              a photo, four cities measured from orbit, a phone that knows which amphitheatre it&rsquo;s in.
            </p>
            <p>
              At Yantic it&rsquo;s the other half of the job: apps that installers rely on all day, that keep working without a network, that
              speak Arabic, French and English, and that keep client data where it belongs.
            </p>
            <p>
              The shape at the top of this page is my name, <span lang="ar">{PERSON.fullAr}</span>, written in Arabic and rebuilt from
              thousands of points that drift between my first name and my family name.
            </p>
          </div>

          <div className="modelcard" data-m="rise">
            <div className="modelcard__bar">
              <span>model_card.md</span>
              <span className="modelcard__status">
                <span className="breath" aria-hidden="true" /> open to internships
              </span>
            </div>
            <dl>
              <div>
                <dt>model</dt>
                <dd className="mono">abderrahmane-hababela</dd>
              </div>
              <div>
                <dt>training</dt>
                <dd>State Engineer in Artificial Intelligence · ENSIA · 2023 → 2028</dd>
              </div>
              <div>
                <dt>fine-tuning</dt>
                <dd>Software developer at Yantic · since July 2026</dd>
              </div>
              <div>
                <dt>base</dt>
                <dd>
                  Baccalaureate in Mathematics, <em>Très Bien</em> · Lycée Mohamed Abdou, Miliana · 2023
                </dd>
              </div>
              <div>
                <dt>training data</dt>
                <dd>{COURSEWORK.join(" · ")}</dd>
              </div>
              <div>
                <dt>languages</dt>
                <dd>{LANGUAGES.map((l) => `${l.name} (${l.level.toLowerCase()})`).join(" · ")}</dd>
              </div>
              <div>
                <dt>intended use</dt>
                <dd>Internships, research collaborations, ML and product engineering</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <div className="toolbox">
        <div className="toolbox__sphere">
          <SkillSphere items={SKILLS.flatMap((g, gi) => g.items.map((label) => ({ label, group: gi })))} />
          <p className="toolbox__hint mono">drag to spin</p>
        </div>
      <div className="skills">
        {SKILLS.map((g, i) => (
          <div key={g.group} className="skills__group" data-m="stagger">
            <h3>
              <span>{String(i + 1).padStart(2, "0")}</span>
              {g.group}
            </h3>
            <ul>
              {g.items.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      </div>
    </section>
  );
}

export function Contact() {
  return (
    <section id="contact" className="contact" data-shape="4" aria-labelledby="contact-title">
      <p className="eyebrow">Get in touch</p>
      <h2 id="contact-title" className="contact__title" data-m="chars" aria-label="Let's build something that lasts.">
        <Chars text="Let’s build" className="line" />
        <Chars text="something" className="line" />
        <Chars text="that lasts." className="line line--accent" />
      </h2>
      <p className="contact__lede" data-m="rise">
        Open to internships, research collaborations and freelance work. The fastest way to reach me is email.
      </p>
      <div data-m="rise">
        <CopyEmail email={PERSON.email} />
      </div>
      <ul className="contact__links" data-m="stagger">
        <li>
          <a href={`mailto:${PERSON.email}`} className="pill-link" data-magnetic="0.2">
            <Icon name="mail" /> Email
          </a>
        </li>
        <li>
          <a href={PERSON.linkedin} target="_blank" rel="noreferrer" className="pill-link" data-magnetic="0.2">
            LinkedIn <Icon name="out" />
          </a>
        </li>
        <li>
          <a href={PERSON.github} target="_blank" rel="noreferrer" className="pill-link" data-magnetic="0.2">
            GitHub <Icon name="out" />
          </a>
        </li>
        <li>
          <a href={`tel:${PERSON.phone.replace(/\s/g, "")}`} className="pill-link" data-magnetic="0.2">
            {PERSON.phone}
          </a>
        </li>
        <li>
          <a href={PERSON.cv} download className="pill-link pill-link--solid" data-magnetic="0.2">
            Download CV <Icon name="down" />
          </a>
        </li>
      </ul>
      <p className="contact__meta mono">
        <span className="breath" aria-hidden="true" /> Algiers, <Clock /> (GMT+1)
      </p>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <BigName />
      <p>
        Designed and built by {PERSON.name}, Algiers, {new Date().getFullYear()}.
      </p>
      <p lang="ar" dir="rtl" className="site-footer__ar">
        {PERSON.fullAr}
      </p>
      <a href="#top" className="arrow-link" data-magnetic="0.3">
        Back to top <Icon name="up" />
      </a>
    </footer>
  );
}

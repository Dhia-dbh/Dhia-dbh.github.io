import { useEffect, useRef, useState } from 'react';
import { demos, islands, profile } from '../content/site';
import { ContactForm } from './ContactForm';
import { DemosList } from './DemosList';
import { IslandContent } from './IslandContent';
import {
  ExternalLink,
  IconDownload,
  IconGitHub,
  IconLinkedIn,
  IconMail,
  IconMonitor,
} from './icons';

const stopId = (id: string) => `stop-${id}`;
/** The stops of the voyage in page order: every island, then the project demos. */
const stops = [
  ...islands.map((i) => ({ id: i.id, label: i.navLabel })),
  { id: 'demos', label: demos.navLabel },
];

/**
 * Phone page, also used by tablets and browsers without WebGL2: a vertical voyage through the
 * islands. The portrait and name open it, then each island is a still rendered from the 3D
 * scene (scripts/island-stills.mjs) followed by the same content as the desktop card. A
 * sticky row of chips jumps between islands and follows the scroll. No WebGL.
 */
export function MobileFallback() {
  const [active, setActive] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);

  // Highlight the island in the middle of the screen
  useEffect(() => {
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = stops.find((s) => seen.get(stopId(s.id)));
        setActive(first ? first.id : null);
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    for (const s of stops) {
      const el = document.getElementById(stopId(s.id));
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  // Keep the active chip in view inside the horizontally scrolling nav
  useEffect(() => {
    if (!active || !navRef.current) return;
    const nav = navRef.current;
    const chip = nav.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!chip) return;
    nav.scrollTo({
      left: chip.offsetLeft - (nav.clientWidth - chip.offsetWidth) / 2,
      behavior: 'smooth',
    });
  }, [active]);

  return (
    <main className="lite">
      <header className="lite__hero">
        <div className="lite__stage">
          <h2 className="lite__name">
            {profile.nameLines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h2>
          <img
            className="lite__portrait"
            src="portrait/graduation.webp"
            alt={`${profile.name} at graduation`}
            width={600}
            height={800}
            decoding="async"
          />
        </div>

        <p className="lite__role">
          {profile.role}, {profile.focus}
        </p>

        <nav className="lite__links" aria-label="CV and profiles">
          <a
            className="lite__btn lite__btn--cv"
            href={profile.links.cv}
            download="BenHamouda_Dhia-CV.pdf"
          >
            <IconDownload size={20} />
            CV
            <span className="sr-only"> (download PDF)</span>
          </a>
          <a
            className="lite__btn"
            href={`mailto:${profile.email}`}
            aria-label={`Email ${profile.email}`}
          >
            <IconMail size={22} />
          </a>
          <ExternalLink className="lite__btn" href={profile.links.linkedin} label="LinkedIn">
            <IconLinkedIn size={21} />
          </ExternalLink>
          <ExternalLink className="lite__btn" href={profile.links.github} label="GitHub">
            <IconGitHub size={22} />
          </ExternalLink>
        </nav>

        <p className="lite__summary">{profile.tagline}</p>
        <p className="lite__status">{profile.status}</p>
      </header>

      <nav ref={navRef} className="voyage__nav" aria-label="Islands">
        {stops.map((s) => (
          <a
            key={s.id}
            href={`#${stopId(s.id)}`}
            data-id={s.id}
            aria-current={active === s.id ? 'true' : undefined}
          >
            {s.label}
          </a>
        ))}
      </nav>

      <ol className="voyage">
        {islands.map((island, n) => (
          <li
            key={island.id}
            id={stopId(island.id)}
            className="stop"
            aria-labelledby={`${stopId(island.id)}-title`}
          >
            <div className="stop__still">
              <img
                src={`islands/stills/${island.id}.jpg`}
                alt=""
                width={960}
                height={600}
                loading={n < 1 ? 'eager' : 'lazy'}
                decoding="async"
              />
              <span className="stop__mark" aria-hidden="true">
                <span className="stop__num">{String(n + 1).padStart(2, '0')}</span>
                {island.mapLabel}
              </span>
            </div>
            <article className="stop__card">
              <IslandContent island={island} titleId={`${stopId(island.id)}-title`} />
            </article>
          </li>
        ))}
      </ol>

      <DemosList id={stopId('demos')} />

      <section className="lite__contact" aria-labelledby="lite-contact-title">
        <p className="lite__statement">{profile.summary}</p>
        <h2 id="lite-contact-title">Get in touch</h2>
        <a className="contact__email" href={`mailto:${profile.email}`}>
          <IconMail size={20} />
          {profile.email}
        </a>
        <a
          className="btn btn--primary lite__cv"
          href={profile.links.cv}
          download="BenHamouda_Dhia-CV.pdf"
        >
          <IconDownload size={16} />
          Download CV (PDF)
        </a>
        <h2>Send me a message</h2>
        <ContactForm />
      </section>

      <footer className="lite__foot">
        <p className="lite__note">
          <IconMonitor size={16} />
          Open on a computer to explore the islands in 3D.
        </p>
        <span>© 2026 {profile.name}</span>
      </footer>
    </main>
  );
}

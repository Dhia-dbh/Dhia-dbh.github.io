import { profile, selectedWork } from '../content/site';
import { scrollToTop } from '../lib/timeline';
import { ExternalLink, IconDownload, IconGitHub, IconLinkedIn, IconMail } from './icons';

/** Act 4: a plain HTML page. No WebGL here, the canvas pauses once it is out of view. */
export function Page() {
  return (
    <section className="page" id="contact" aria-labelledby="about-title">
      <div className="page__inner">
        <h2 id="about-title" className="sr-only">
          About
        </h2>
        <p className="page__statement">{profile.summary}</p>

        <div className="page__grid">
          <div>
            <h2>Get in touch</h2>
            <a className="contact__email" href={`mailto:${profile.email}`}>
              <IconMail size={20} />
              {profile.email}
            </a>
            <ul className="contact__list">
              <li>
                <ExternalLink href={profile.links.linkedin}>
                  <IconLinkedIn size={16} />
                  LinkedIn
                </ExternalLink>
              </li>
              <li>
                <ExternalLink href={profile.links.github}>
                  <IconGitHub size={16} />
                  GitHub
                </ExternalLink>
              </li>
            </ul>
            <a className="btn btn--primary" href={profile.links.cv} download>
              <IconDownload size={16} />
              Download CV (PDF)
            </a>
          </div>

          <div>
            <h2>Selected work</h2>
            <ul className="work">
              {selectedWork.map((w) => (
                <li key={w.title}>
                  <span className="work__title">
                    {w.title} <span className="work__context">{w.context}</span>
                  </span>
                  <span className="work__year">{w.year}</span>
                  <span className="work__note">{w.note}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <footer className="page__foot">
          <span>© 2026 {profile.name}</span>
          <button type="button" onClick={() => scrollToTop()}>
            Back to the islands
          </button>
        </footer>
      </div>
    </section>
  );
}

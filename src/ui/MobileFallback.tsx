import { profile } from '../content/site';
import {
  ExternalLink,
  IconDownload,
  IconGitHub,
  IconLinkedIn,
  IconMail,
  IconMonitor,
} from './icons';

/**
 * Lightweight static page for phones, tablets and browsers without WebGL2: the portrait in
 * front of the name (like the desktop finale), one row of icon buttons and one sentence.
 */
export function MobileFallback() {
  return (
    <main className="lite">
      <header className="lite__hero">
        <h2 className="lite__name">
          {profile.nameLines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h2>
        <img
          className="lite__portrait"
          src="portrait/portrait-a.webp"
          alt={`Portrait of ${profile.name}`}
          width={1200}
          height={1600}
          decoding="async"
        />
      </header>

      <p className="lite__role">
        {profile.role}, {profile.focus}
      </p>

      <nav className="lite__links" aria-label="CV and profiles">
        <a className="lite__btn lite__btn--cv" href={profile.links.cv} download>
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

      <p className="lite__note">
        <IconMonitor size={16} />
        Open on a computer to explore the 3D islands.
      </p>
    </main>
  );
}

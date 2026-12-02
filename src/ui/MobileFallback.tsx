import { profile } from '../content/site';

/** Lightweight static page for phones, tablets and browsers without WebGL2. */
export function MobileFallback() {
  return (
    <main className="lite">
      <header className="lite__head">
        <h2 className="lite__name">
          {profile.nameLines.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h2>
        <p className="lite__role">
          {profile.role}, {profile.focus}
        </p>
      </header>

      <p className="lite__summary">{profile.tagline}</p>

      <nav className="lite__links" aria-label="Profiles and CV">
        <a className="lite__cv" href={profile.links.cv} download>
          Download CV (PDF)
        </a>
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
        <a href={profile.links.linkedin} rel="noopener" target="_blank">
          LinkedIn
        </a>
        <a href={profile.links.github} rel="noopener" target="_blank">
          GitHub
        </a>
      </nav>

      <p className="lite__note">
        The full site is an interactive 3D island map built for larger screens. Open it on a laptop
        or desktop to explore it.
      </p>
    </main>
  );
}

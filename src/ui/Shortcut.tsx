import { profile } from '../content/site';

/** Recruiter shortcut, fixed top-right and reachable from the first screen. */
export function Shortcut() {
  return (
    <nav className="shortcut" aria-label="CV and profiles">
      <a href={profile.links.cv} download>
        CV
      </a>
      <a href={profile.links.linkedin} target="_blank" rel="noopener">
        LinkedIn
      </a>
      <a href={profile.links.github} target="_blank" rel="noopener">
        GitHub
      </a>
    </nav>
  );
}

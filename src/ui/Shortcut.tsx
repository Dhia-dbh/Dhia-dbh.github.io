import { profile } from '../content/site';
import { ExternalLink, IconDownload, IconGitHub, IconLinkedIn } from './icons';

/** Recruiter shortcut, fixed top-right and reachable from the first screen. */
export function Shortcut() {
  return (
    <nav className="shortcut" aria-label="CV and profiles">
      <a
        className="shortcut__cv"
        href={profile.links.cv}
        download="BenHamouda_Dhia-CV.pdf"
        title="Download my CV (PDF)"
      >
        <IconDownload size={15} />
        CV
      </a>
      <ExternalLink href={profile.links.linkedin} label="LinkedIn" title="LinkedIn">
        <IconLinkedIn size={17} />
      </ExternalLink>
      <ExternalLink href={profile.links.github} label="GitHub" title="GitHub">
        <IconGitHub size={17} />
      </ExternalLink>
    </nav>
  );
}

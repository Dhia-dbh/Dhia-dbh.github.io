import type { Project } from '../content/site';
import { ExternalLink, IconGitHub } from './icons';

/** Name, one or two lines about it, and the two buttons: live version and GitHub. */
export function ProjectInfo({ project }: { project: Project }) {
  return (
    <>
      <div className="project__text">
        <h3 className="project__name">{project.title}</h3>
        <p className="project__meta">{project.meta}</p>
        <p className="project__desc">{project.description}</p>
      </div>
      <p className="project__links">
        <ExternalLink className="btn btn--primary" href={project.live.href}>
          {project.live.label}
        </ExternalLink>
        <ExternalLink className="btn" href={project.repo}>
          <IconGitHub size={16} />
          GitHub
        </ExternalLink>
      </p>
    </>
  );
}

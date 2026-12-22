import { useEffect, useRef } from 'react';
import type { Project } from '../content/site';

/**
 * A project's preview: the short clip or the still, whichever `preview` asks for in site.ts.
 * The clip is muted, loops, and downloads only once it is asked to play.
 */
export function ProjectMedia({ project, play }: { project: Project; play: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // play() is refused in some data-saver and low-power modes: the still stays up then
    if (play) v.play().catch(() => {});
    else v.pause();
  }, [play]);

  if (project.preview === 'video' && project.video) {
    return (
      <video
        ref={ref}
        src={project.video}
        poster={project.image}
        aria-label={project.alt}
        width={1280}
        height={720}
        muted
        loop
        playsInline
        preload="none"
        disablePictureInPicture
      />
    );
  }
  return (
    <img
      src={project.image}
      alt={project.alt}
      width={1280}
      height={720}
      decoding="async"
      draggable={false}
    />
  );
}

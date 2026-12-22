import { useEffect, useRef, useState } from 'react';
import { demos, projects } from '../content/site';
import { useApp } from '../lib/store';
import { IconChevron } from './icons';
import { ProjectInfo } from './ProjectInfo';
import { ProjectMedia } from './ProjectMedia';

/**
 * The project demos without WebGL: the same windows in a row that snaps from one project to
 * the next, by swipe or with the arrows. The card in view plays its clip.
 */
export function DemosList({ id }: { id: string }) {
  const reduced = useApp((s) => s.reducedMotion);
  const row = useRef<HTMLOListElement>(null);
  const [shown, setShown] = useState<string | null>(null);

  useEffect(() => {
    const cards = row.current?.children;
    if (!cards) return;
    const seen = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          seen.set((e.target as HTMLElement).dataset.id!, e.intersectionRatio);
        const [best] = [...seen].sort((a, b) => b[1] - a[1]);
        setShown(best && best[1] >= 0.6 ? best[0] : null);
      },
      { threshold: [0, 0.6, 0.9] },
    );
    for (const c of cards) io.observe(c.querySelector('.demo__media')!);
    return () => io.disconnect();
  }, []);

  const step = (dir: 1 | -1) => {
    const el = row.current;
    const card = el?.firstElementChild as HTMLElement | null;
    if (!el || !card) return;
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: dir * (card.offsetWidth + gap), behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <section id={id} className="demos" aria-labelledby={`${id}-title`}>
      <div className="demos__sky">
        <img src="projects/orbit.jpg" alt="" width={1320} height={660} loading="lazy" />
        <h2 id={`${id}-title`} className="demos__title">
          {demos.title}
        </h2>
      </div>
      <ol ref={row} className="demos__row" tabIndex={0} aria-label={demos.title}>
        {projects.map((p) => (
          <li key={p.id} className="demo">
            <div className="demo__media" data-id={p.id}>
              <ProjectMedia project={p} play={!reduced && shown === p.id} />
            </div>
            <div className="demo__body project">
              <ProjectInfo project={p} />
            </div>
          </li>
        ))}
      </ol>
      <div className="demos__arrows">
        <button
          type="button"
          className="btn btn--icon"
          aria-label="Previous project"
          onClick={() => step(-1)}
        >
          <IconChevron dir="left" />
        </button>
        <button
          type="button"
          className="btn btn--icon"
          aria-label="Next project"
          onClick={() => step(1)}
        >
          <IconChevron dir="right" />
        </button>
      </div>
    </section>
  );
}

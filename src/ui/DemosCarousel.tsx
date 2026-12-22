import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { demos, projects } from '../content/site';
import { frontProject, orbitLayout, orbitLive, showProject, stepProject } from '../lib/orbit';
import { useApp } from '../lib/store';
import { IconChevron, IconPause, IconPlay } from './icons';
import { ProjectInfo } from './ProjectInfo';
import { ProjectMedia } from './ProjectMedia';

/** Pixels a drag must travel before it turns the orbit, and before it changes project. */
const DRAG_START = 8;
const DRAG_SWITCH = 56;

/**
 * The project demos: one window per project, hung under its planet in the 3D solar system
 * (SolarSystem moves them every frame). The one in front plays its clip. Buttons, arrow keys,
 * a drag or swipe, or a click on another window turn the orbit.
 */
export function DemosCarousel({ phone = false }: { phone?: boolean }) {
  const open = useApp((s) => s.orbitOpen);
  /** On screen: open, and not scrolled past towards the contact page. */
  const live = useApp((s) => s.orbitOpen && !s.canvasPaused);
  const near = useApp((s) => s.orbitNear);
  const reduced = useApp((s) => s.reducedMotion);
  const front = useApp((s) => frontProject(s.orbitSlot));
  const [stopped, setStopped] = useState(reduced);
  const [size, setSize] = useState<CSSProperties>({});
  const [beside, setBeside] = useState(false);
  const root = useRef<HTMLElement>(null);
  const drag = useRef<{ x: number; y: number; id: number; on: boolean } | null>(null);
  /** Set when the last gesture was a drag, so the click that follows it is ignored. */
  const dragged = useRef(false);
  const project = projects[front];

  // The section covers the canvas, so its size decides the layout of both
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    orbitLive.root = el;
    const fit = () => {
      if (!el.clientWidth || !el.clientHeight) return;
      const layout = orbitLayout(el.clientWidth, el.clientHeight, phone);
      orbitLive.layout = layout;
      setSize({
        '--win-w': `${layout.window.width}px`,
        '--win-h': `${layout.window.height}px`,
        '--win-top': `${layout.window.top}px`,
        '--win-x': `${layout.window.x}px`,
      } as CSSProperties);
      setBeside(layout.beside);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => {
      ro.disconnect();
      orbitLive.root = null;
    };
  }, [phone]);

  // The arrow keys work as soon as the demos are on screen, no focus needed
  useEffect(() => {
    if (!live) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if ((e.target as HTMLElement).closest?.('input, textarea, select')) return;
      e.preventDefault();
      stepProject(e.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [live]);

  const onDown = (e: ReactPointerEvent) => {
    dragged.current = false;
    if (!e.isPrimary || e.button !== 0) return;
    if ((e.target as HTMLElement).closest('a, button:not(.orbit__pick)')) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false };
  };
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    if (!d.on) {
      if (Math.abs(dx) < DRAG_START || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
      d.on = true;
      dragged.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    orbitLive.drag = Math.max(-1, Math.min(1, -dx / (orbitLive.layout?.sideX ?? 500)));
  };
  const onEnd = (e: ReactPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    orbitLive.drag = 0;
    if (!d?.on) return;
    const dx = e.clientX - d.x;
    if (e.type === 'pointerup' && Math.abs(dx) > DRAG_SWITCH) stepProject(dx < 0 ? 1 : -1);
  };

  const hasClip = project.preview === 'video' && Boolean(project.video);

  return (
    <section
      ref={root}
      id="demos"
      className="orbit"
      data-open={open}
      data-beside={beside}
      inert={!open}
      aria-labelledby="demos-title"
      aria-roledescription="carousel"
      style={size}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onEnd}
      onPointerCancel={onEnd}
    >
      <h2 id="demos-title" className="orbit__title">
        {demos.title}
      </h2>
      <p className="sr-only" aria-live="polite">
        {open ? `${project.title}, project ${front + 1} of ${projects.length}` : ''}
      </p>

      <div className="orbit__windows">
        {projects.map((p, i) => (
          <div
            key={p.id}
            className="orbit__window"
            data-front={i === front}
            aria-hidden={i !== front}
            ref={(el) => {
              orbitLive.windows[i] = el;
            }}
          >
            <div className="orbit__frame">
              {near && <ProjectMedia project={p} play={live && i === front && !stopped} />}
            </div>
            {i === front && hasClip && (
              <button
                type="button"
                className="btn btn--icon orbit__play"
                aria-label={stopped ? 'Play the demo' : 'Pause the demo'}
                onClick={() => setStopped(!stopped)}
              >
                {stopped ? <IconPlay size={14} /> : <IconPause size={14} />}
              </button>
            )}
            {i !== front && (
              <button
                type="button"
                className="orbit__pick"
                tabIndex={-1}
                title={p.title}
                onClick={() => {
                  if (!dragged.current) showProject(i);
                }}
              />
            )}
          </div>
        ))}
      </div>

      <div className="orbit__controls">
        <button
          type="button"
          className="btn btn--icon orbit__arrow orbit__arrow--prev"
          aria-label="Previous project"
          onClick={() => stepProject(-1)}
        >
          <IconChevron dir="left" size={20} />
        </button>
        <button
          type="button"
          className="btn btn--icon orbit__arrow orbit__arrow--next"
          aria-label="Next project"
          onClick={() => stepProject(1)}
        >
          <IconChevron dir="right" size={20} />
        </button>
      </div>

      <div key={project.id} className="orbit__info project">
        <ProjectInfo project={project} />
      </div>

      <div className="navbar orbit__nav" role="group" aria-label="Choose a project">
        {projects.map((p, i) => (
          <button
            key={p.id}
            type="button"
            aria-current={i === front ? 'true' : undefined}
            onClick={() => showProject(i)}
          >
            {p.navLabel}
          </button>
        ))}
      </div>
    </section>
  );
}

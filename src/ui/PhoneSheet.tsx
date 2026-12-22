import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { islands } from '../content/site';
import { useApp } from '../lib/store';
import { IconChevron } from './icons';
import { IslandContent } from './IslandContent';
import { returnFocusFromCard } from './useEscapeToOverview';
import { goToIsland } from '../lib/phone';

/** Pixels a drag must travel before it changes the sheet. */
const SWIPE = 40;

/**
 * Island sheet of the phone map. It first peeks above the navbar (title, thumbnail and a short
 * summary) so the island stays in view. Swipe up or tap to expand it to almost the full
 * screen, swipe down to shrink it, and swipe down again to close it.
 */
export function PhoneSheet() {
  const mode = useApp((s) => s.mode);
  const focusedId = useApp((s) => s.focusedId);
  const full = useApp((s) => s.sheetFull);
  const setFull = useApp((s) => s.setSheetFull);
  const toOverview = useApp((s) => s.toOverview);
  const sheetRef = useRef<HTMLElement>(null);
  const drag = useRef<{ y: number; lastY: number; startH: number } | null>(null);
  /** Set when the last gesture was a drag, so the click that follows it is ignored. */
  const dragged = useRef(false);

  const index = islands.findIndex((i) => i.id === focusedId);
  const island = mode === 'focused' && index >= 0 ? islands[index] : null;
  if (!island) return <p className="sr-only" aria-live="polite" />;

  const prev = islands[(index - 1 + islands.length) % islands.length];
  const next = islands[(index + 1) % islands.length];
  const thumb = island.gallery?.[0];

  const close = () => {
    returnFocusFromCard();
    toOverview();
  };

  // Vertical drag on the grab zone: the sheet's height follows the finger, then snaps to
  // peek, full or closed. Styles are set directly so dragging never re-renders React.
  const onDown = (e: ReactPointerEvent) => {
    const sheet = sheetRef.current;
    if (!sheet || (e.target as HTMLElement).closest('a, button:not(.sheet__grab)')) return;
    drag.current = { y: e.clientY, lastY: e.clientY, startH: sheet.offsetHeight };
    sheet.dataset.dragging = 'true';
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    const sheet = sheetRef.current;
    if (!d || !sheet) return;
    d.lastY = e.clientY;
    const max = sheet.parentElement ? sheet.parentElement.clientHeight - 130 : 600;
    const h = Math.min(max, Math.max(90, d.startH - (e.clientY - d.y)));
    sheet.style.height = `${h}px`;
  };
  // A cancelled gesture (the browser took the touch) still counts, from the last position.
  const finish = (y: number) => {
    const d = drag.current;
    const sheet = sheetRef.current;
    drag.current = null;
    if (!d) return;
    if (sheet) {
      delete sheet.dataset.dragging;
      sheet.style.height = ''; // the CSS height of the new state animates from here
    }
    const dy = y - d.y;
    dragged.current = Math.abs(dy) >= 8;
    if (dy < -SWIPE) setFull(true);
    else if (dy > SWIPE) {
      if (full) setFull(false);
      else close();
    }
  };
  const onUp = (e: ReactPointerEvent) => finish(e.clientY);
  const onCancel = () => finish(drag.current?.lastY ?? 0);

  const grab = {
    onPointerDown: onDown,
    onPointerMove: onMove,
    onPointerUp: onUp,
    onPointerCancel: onCancel,
  };

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {`${island.mapLabel} opened.`}
      </p>
      <section
        id="island-card"
        className="card sheet"
        ref={sheetRef}
        data-full={full}
        aria-labelledby="island-card-title"
      >
        <button
          type="button"
          className="sheet__grab"
          aria-label={full ? 'Show less' : 'Show details'}
          aria-expanded={full}
          onClick={() => {
            if (dragged.current) dragged.current = false;
            else setFull(!full);
          }}
          {...grab}
        >
          <span aria-hidden="true" />
        </button>

        {full ? (
          <div key={`${island.id}-full`} className="sheet__body">
            <IslandContent
              island={island}
              titleId="island-card-title"
              onDemos={() => useApp.getState().openDemos()}
            />
          </div>
        ) : (
          <div
            key={`${island.id}-peek`}
            className="sheet__peek"
            data-thumb={Boolean(thumb)}
            {...grab}
            onClick={() => {
              // a tap on the peek opens the details
              if (dragged.current) dragged.current = false;
              else setFull(true);
            }}
          >
            {thumb && (
              <img
                className="sheet__thumb"
                src={thumb.src}
                alt=""
                width={1280}
                height={800}
                decoding="async"
              />
            )}
            <div className="sheet__heading">
              <p className="card__period">{island.period}</p>
              <h2 id="island-card-title" className="card__title">
                {island.title}
              </h2>
              {island.org && <p className="card__org">{island.org}</p>}
            </div>
            <p className="card__hook sheet__hook">{island.hook}</p>
          </div>
        )}

        <div className="card__actions">
          {full ? (
            <button type="button" className="btn btn--primary" onClick={() => setFull(false)}>
              Show less
            </button>
          ) : (
            <button type="button" className="btn btn--primary" onClick={() => setFull(true)}>
              Details
            </button>
          )}
          <button type="button" className="btn sheet__close" onClick={close}>
            Map
          </button>
          <span className="spacer" />
          <button
            type="button"
            className="btn btn--icon"
            aria-label={`Previous island: ${prev.mapLabel}`}
            onClick={() => goToIsland(prev.id)}
          >
            <IconChevron dir="left" />
          </button>
          <button
            type="button"
            className="btn btn--icon"
            aria-label={`Next island: ${next.mapLabel}`}
            onClick={() => goToIsland(next.id)}
          >
            <IconChevron dir="right" />
          </button>
        </div>
      </section>
    </>
  );
}

import { islands } from '../content/site';
import { useApp } from '../lib/store';
import { scrollToDemos } from '../lib/timeline';
import { IconChevron } from './icons';
import { IslandContent } from './IslandContent';
import { returnFocusFromCard } from './useEscapeToOverview';

/** HTML info card for the focused island. Real DOM text, keyboard operable. */
export function InfoCard() {
  const mode = useApp((s) => s.mode);
  const focusedId = useApp((s) => s.focusedId);
  const focus = useApp((s) => s.focus);
  const toOverview = useApp((s) => s.toOverview);
  const index = islands.findIndex((i) => i.id === focusedId);
  const island = mode === 'focused' && index >= 0 ? islands[index] : null;

  const announce = island ? `${island.mapLabel} opened. Press Escape to return to the map.` : '';

  if (!island) {
    return <p className="sr-only" aria-live="polite" />;
  }

  const prev = islands[(index - 1 + islands.length) % islands.length];
  const next = islands[(index + 1) % islands.length];

  return (
    <>
      <p className="sr-only" aria-live="polite">
        {announce}
      </p>
      <section
        id="island-card"
        key={island.id}
        className="card"
        aria-labelledby="island-card-title"
        data-lenis-prevent
      >
        <IslandContent island={island} titleId="island-card-title" onDemos={scrollToDemos} />

        <div className="card__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              returnFocusFromCard();
              toOverview();
            }}
          >
            Back to map <kbd>Esc</kbd>
          </button>
          <span className="spacer" />
          <button
            type="button"
            className="btn btn--icon"
            aria-label={`Previous island: ${prev.mapLabel}`}
            title={prev.mapLabel}
            onClick={() => focus(prev.id)}
          >
            <IconChevron dir="left" />
          </button>
          <button
            type="button"
            className="btn btn--icon"
            aria-label={`Next island: ${next.mapLabel}`}
            title={next.mapLabel}
            onClick={() => focus(next.id)}
          >
            <IconChevron dir="right" />
          </button>
        </div>
      </section>
    </>
  );
}

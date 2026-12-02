import { islands } from '../content/site';
import { useApp } from '../lib/store';
import { returnFocusFromCard } from './useEscapeToOverview';

function Arrow({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d={dir === 'left' ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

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
  const where = [island.org, island.location].filter(Boolean).join(', ');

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
        <p className="card__period">{island.period}</p>
        <h2 id="island-card-title" className="card__title">
          {island.title}
        </h2>
        {where && <p className="card__org">{where}</p>}
        <p className="card__summary">{island.summary}</p>

        {island.blocks.map((b, i) => (
          <div className="card__block" key={i}>
            {b.heading && (
              <h3 className="card__block-head">
                {b.heading}
                {b.meta && <span className="card__block-meta">{b.meta}</span>}
              </h3>
            )}
            {b.items && (
              <ul className="card__items">
                {b.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            {b.tags && (
              <ul className="card__tags">
                {b.tags.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
          </div>
        ))}

        {island.links && island.links.length > 0 && (
          <p className="card__links">
            {island.links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noopener">
                {l.label}
              </a>
            ))}
          </p>
        )}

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
            <Arrow dir="left" />
          </button>
          <button
            type="button"
            className="btn btn--icon"
            aria-label={`Next island: ${next.mapLabel}`}
            title={next.mapLabel}
            onClick={() => focus(next.id)}
          >
            <Arrow dir="right" />
          </button>
        </div>
      </section>
    </>
  );
}

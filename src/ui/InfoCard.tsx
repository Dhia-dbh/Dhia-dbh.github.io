import { islands } from '../content/site';
import { useApp } from '../lib/store';
import { BrandIcon, ExternalLink, IconChevron, IconLinkedIn } from './icons';
import { Slideshow } from './Slideshow';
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

        <Slideshow key={island.id} slides={island.gallery ?? []} label={island.mapLabel} />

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

        {Boolean(island.links?.length || island.linkedinPost) && (
          <p className="card__links">
            {island.linkedinPost && (
              <ExternalLink className="chip" href={island.linkedinPost}>
                <IconLinkedIn size={14} />
                LinkedIn post
              </ExternalLink>
            )}
            {island.links?.map((l) => (
              <ExternalLink key={l.href} className="chip" href={l.href}>
                <BrandIcon href={l.href} size={14} />
                {l.label}
              </ExternalLink>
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

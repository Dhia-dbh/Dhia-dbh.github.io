import type { Island } from '../content/site';
import { BrandIcon, ExternalLink, IconLinkedIn, IconPlay } from './icons';
import { Slideshow } from './Slideshow';

/**
 * The body of an island: dates, title, summary, slideshow, bullets, tags and links. Shared by
 * the desktop info card and the phone page so both always show the same content.
 */
export function IslandContent({
  island,
  titleId,
  onDemos,
}: {
  island: Island;
  titleId: string;
  /** Goes to the project demos. Without it the button links to them on the same page. */
  onDemos?: () => void;
}) {
  const where = [island.org, island.location].filter(Boolean).join(', ');
  return (
    <>
      <div className="card__top">
        <p className="card__period">{island.period}</p>
        {island.linkedinPost && (
          <ExternalLink className="card__post" href={island.linkedinPost} label="LinkedIn post">
            <IconLinkedIn size={14} />
            Post
          </ExternalLink>
        )}
      </div>
      <h2 id={titleId} className="card__title">
        {island.title}
      </h2>
      <p className="card__hook">{island.hook}</p>
      {where && <p className="card__org">{where}</p>}
      <p className="card__summary">{island.summary}</p>

      {island.demosLink &&
        (onDemos ? (
          <button type="button" className="btn card__demos" onClick={onDemos}>
            <IconPlay size={13} />
            {island.demosLink}
          </button>
        ) : (
          <a className="btn card__demos" href="#stop-demos">
            <IconPlay size={13} />
            {island.demosLink}
          </a>
        ))}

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

      {Boolean(island.links?.length) && (
        <div className="card__links">
          <p className="card__chips">
            {island.links?.map((l) => (
              <ExternalLink key={l.href} className="chip" href={l.href}>
                <BrandIcon href={l.href} size={12} />
                {l.label}
              </ExternalLink>
            ))}
          </p>
          {island.links?.map(
            (l) =>
              l.note && (
                <p key={l.href} className="card__note">
                  {l.note}
                </p>
              ),
          )}
        </div>
      )}
    </>
  );
}

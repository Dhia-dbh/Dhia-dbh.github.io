import { useEffect, useRef, useState } from 'react';
import type { Slide } from '../content/site';
import { useApp } from '../lib/store';
import { IconChevron } from './icons';

const AUTOPLAY_MS = 4500;

/**
 * Small image carousel for an island card. Autoplays unless reduced motion is on or the
 * pointer or keyboard focus is inside it. Renders nothing when there are no slides.
 */
export function Slideshow({ slides, label }: { slides: Slide[]; label: string }) {
  const reduced = useApp((s) => s.reducedMotion);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const swipeX = useRef<number | null>(null);
  const count = slides.length;

  useEffect(() => {
    if (count < 2 || reduced || paused) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [count, reduced, paused]);

  if (count === 0) return null;

  const slide = slides[index % count];
  const go = (d: number) => setIndex((i) => (i + d + count) % count);

  return (
    <figure
      className="slides"
      role="group"
      aria-roledescription="carousel"
      aria-label={`${label} photos`}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div
        className="slides__frame"
        onPointerDown={(e) => {
          if (e.pointerType !== 'mouse') swipeX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          const start = swipeX.current;
          swipeX.current = null;
          if (start === null || count < 2) return;
          const dx = e.clientX - start;
          if (Math.abs(dx) > 40) {
            setPaused(true);
            go(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => (swipeX.current = null)}
      >
        {slides.map((s, i) => (
          <img
            key={s.src}
            src={s.src}
            alt={s.alt}
            loading="lazy"
            decoding="async"
            data-active={i === index % count}
            aria-hidden={i !== index % count}
          />
        ))}
        {count > 1 && (
          <>
            <button
              type="button"
              className="slides__nav slides__nav--prev"
              aria-label="Previous photo"
              onClick={() => go(-1)}
            >
              <IconChevron dir="left" />
            </button>
            <button
              type="button"
              className="slides__nav slides__nav--next"
              aria-label="Next photo"
              onClick={() => go(1)}
            >
              <IconChevron dir="right" />
            </button>
          </>
        )}
      </div>
      {(slide.caption || count > 1) && (
        <figcaption className="slides__foot">
          <span aria-live="polite">{slide.caption}</span>
          {count > 1 && (
            <span className="slides__dots">
              {slides.map((s, i) => (
                <button
                  key={s.src}
                  type="button"
                  aria-label={`Photo ${i + 1} of ${count}`}
                  aria-current={i === index % count}
                  onClick={() => setIndex(i)}
                />
              ))}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}

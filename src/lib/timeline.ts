import { useLayoutEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { timeline as T } from '../config/theme';
import { useApp } from './store';

gsap.registerPlugin(ScrollTrigger);

/**
 * Values driven by the single scroll timeline. The 3D scene reads them every frame, so they
 * live in a plain mutable object rather than React state.
 */
export const tl = {
  /** Raw scroll progress through the track, 0 to 1. Drives the camera path. */
  progress: 0,
  /** Day (0) to night (1). */
  night: 0,
  /** Portrait section opacity, 0 to 1. */
  portrait: 0,
};

const SCROLL_MODE_EPSILON = 0.002;
/** Reduced motion: the timeline jumps between two states instead of animating. */
const REDUCED_CUT_AT = 0.45;
/** Share of the track scroll that plays the timeline. The rest is the portrait hold. */
const ACTIVE = (T.trackLength - 1) / (T.trackLength - 1 + T.portraitHold);

let lenis: Lenis | null = null;

/** Smoothly scrolls back to the top of the page, then runs `onDone`. */
export function scrollToTop(onDone?: () => void) {
  if (lenis && !useApp.getState().reducedMotion) {
    lenis.scrollTo(0, { duration: 1.3, onComplete: () => onDone?.() });
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
    requestAnimationFrame(() => onDone?.());
  }
}

/** Jumps without smoothing (used by automated checks). */
export function scrollToImmediate(y: number) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}

/** Scroll position where the timeline reaches progress `q` (used by automated checks). */
export function scrollYFor(q: number) {
  const track = document.querySelector<HTMLElement>('.track');
  return track ? Math.round(q * ACTIVE * (track.offsetHeight - window.innerHeight)) : 0;
}

export function scrollToElement(el: HTMLElement) {
  if (lenis && !useApp.getState().reducedMotion) lenis.scrollTo(el, { duration: 1.6 });
  else el.scrollIntoView();
}

/**
 * Sets up Lenis smooth scrolling and the master GSAP timeline, mapped to scroll progress
 * through `trackRef`. Scrolling back up reverses every tween.
 */
export function useScrollTimeline(trackRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const reduced = useApp.getState().reducedMotion;
    const store = useApp.getState;

    let tick: ((time: number) => void) | null = null;
    if (!reduced) {
      lenis = new Lenis({ autoRaf: false, lerp: 0.085, wheelMultiplier: 0.85 });
      lenis.on('scroll', ScrollTrigger.update);
      tick = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }

    const master = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    master
      .to(tl, { night: 1, duration: T.nightEnd - T.nightStart, ease: 'sine.inOut' }, T.nightStart)
      .to(
        tl,
        { portrait: 1, duration: T.portraitEnd - T.portraitStart, ease: 'power2.out' },
        T.portraitStart,
      )
      .fromTo(
        '[data-fade="map"]',
        { autoAlpha: 1 },
        { autoAlpha: 0, duration: T.chromeFadeEnd - T.chromeFadeStart },
        T.chromeFadeStart,
      )
      .fromTo(
        '[data-fade="portrait"]',
        { autoAlpha: 0, y: 14 },
        { autoAlpha: 1, y: 0, duration: T.portraitEnd - T.portraitStart, ease: 'power2.out' },
        T.portraitStart + 0.03,
      )
      .set({}, {}, 1);

    let lastQ = -1;
    const apply = (p: number) => {
      const a = Math.min(1, p / ACTIVE);
      const q = reduced ? (a < REDUCED_CUT_AT ? 0 : 1) : a;
      if (reduced && lastQ !== -1 && q !== lastQ) store().flashCut();
      lastQ = q;
      tl.progress = q;
      master.progress(q);
      store().setScrollMode(q > SCROLL_MODE_EPSILON);
    };

    const st = ScrollTrigger.create({
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => apply(self.progress),
    });
    apply(st.progress);

    // Pause WebGL once the stage has scrolled fully out of view (act 4).
    const pause = ScrollTrigger.create({
      trigger: track,
      start: 'bottom top',
      onEnter: () => store().setCanvasPaused(true),
      onLeaveBack: () => store().setCanvasPaused(false),
    });

    return () => {
      st.kill();
      pause.kill();
      master.kill();
      if (tick) gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
    };
  }, [trackRef]);
}

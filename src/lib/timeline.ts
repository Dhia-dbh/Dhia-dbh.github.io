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
  /** Screens (viewport heights) scrolled through the story. Drives the camera. */
  at: 0,
  /** Day (0) to night (1). */
  night: 0,
  /** Way from the clouds to the project demos, 0 to 1. */
  orbit: 0,
  /** Way from the demos up to the portrait, 0 to 1. */
  rise: 0,
  /** How far the portrait and name have come in, 0 to 1. */
  portrait: 0,
};

/** Places to stop at, in screens. */
export const STOPS = { map: 0, demos: T.orbit[1], portrait: T.rise[1] };
export const TRACK_HEIGHT = `${(T.end + 1) * 100}vh`;

const SCROLL_MODE_EPSILON = 0.01;
/** Reduced motion: the story jumps from stop to stop, this far into the way between them. */
const REDUCED_CUT_AT = 0.45;
const REDUCED_CUTS = {
  demos: STOPS.demos * REDUCED_CUT_AT,
  portrait: T.rise[0] + (T.rise[1] - T.rise[0]) * REDUCED_CUT_AT,
};
const nearestStop = (at: number) =>
  at < REDUCED_CUTS.demos ? STOPS.map : at < REDUCED_CUTS.portrait ? STOPS.demos : STOPS.portrait;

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

/** Opens an island from anywhere on the page: back up to the map first if needed. */
export function openIsland(id: string) {
  const s = useApp.getState();
  s.requestFocus(id);
  if (s.mode === 'scroll') scrollToTop();
}

/** Jumps without smoothing (used by automated checks). */
export function scrollToImmediate(y: number) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}

/** Scroll position (px) that is this many screens into the story. */
export function scrollYFor(at: number) {
  const track = document.querySelector<HTMLElement>('.track');
  return track ? Math.round((at / T.end) * (track.offsetHeight - window.innerHeight)) : 0;
}

/** Plays the story up to the project demos. */
export function scrollToDemos() {
  // a little past the end of the climb, so the carousel is settled
  const y = scrollYFor(STOPS.demos + 0.08);
  if (lenis && !useApp.getState().reducedMotion) {
    lenis.scrollTo(y, { duration: 4, easing: (t) => (1 - Math.cos(Math.PI * t)) / 2 });
  } else {
    window.scrollTo({ top: y, behavior: 'auto' });
  }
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

    // One second of this timeline is one screen of scrolling.
    const master = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    const over = ([from, to]: number[]) => ({ duration: to - from });
    master
      .to(tl, { night: 1, ease: 'sine.inOut', ...over(T.night) }, T.night[0])
      .to(tl, { orbit: 1, ...over(T.orbit) }, T.orbit[0])
      .to(tl, { rise: 1, ...over(T.rise) }, T.rise[0])
      .to(tl, { portrait: 1, ease: 'power2.out', ...over(T.portrait) }, T.portrait[0])
      .fromTo(
        '[data-fade="map"]',
        { autoAlpha: 1 },
        { autoAlpha: 0, ...over(T.mapFade) },
        T.mapFade[0],
      )
      .fromTo(
        '[data-fade="portrait"]',
        { autoAlpha: 0, y: -14 },
        { autoAlpha: 1, y: 0, ease: 'power2.out', ...over(T.portrait) },
        T.portrait[0] + 0.1,
      )
      .set({}, {}, T.end);

    let last = -1;
    const apply = (p: number) => {
      const at = reduced ? nearestStop(p * T.end) : p * T.end;
      if (reduced && last !== -1 && at !== last) store().flashCut();
      last = at;
      tl.at = at;
      // reduced motion: the corner texts finish a moment after the stop itself
      master.time(reduced && at === STOPS.portrait ? T.end : at);
      store().setScrollMode(at > SCROLL_MODE_EPSILON);
      if (at > T.night[1]) store().setOrbitNear();
      store().setOrbitOpen(tl.orbit > T.orbitOpen && tl.rise < T.orbitClose);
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

/**
 * Decides which experience this device gets:
 *  desktop: the full 3D story (scroll acts, night, portrait), fine pointer and >= 1024 px
 *  phone:   the 3D map on its own, driven by a bottom navbar, pinch zoom and taps
 *  lite:    the static voyage page, for browsers without WebGL2
 * `?3d` forces desktop, `?phone` forces the phone map, `?lite` forces the static page.
 */
export const MIN_DESKTOP_WIDTH = 1024;

export type ExperienceKind = 'desktop' | 'phone' | 'lite';

export function hasWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    const ok = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

export function experienceKind(): ExperienceKind {
  const params = new URLSearchParams(window.location.search);
  if (params.has('lite') || !hasWebGL2()) return 'lite';
  if (params.has('3d')) return 'desktop';
  if (params.has('phone')) return 'phone';
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const narrow = window.innerWidth < MIN_DESKTOP_WIDTH;
  return coarse || narrow ? 'phone' : 'desktop';
}

/** True on the phone map. Read from the root element, set once in main.tsx. */
export const isPhone = () => document.documentElement.dataset.experience === 'phone';

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const isDebug = () => new URLSearchParams(window.location.search).has('debug');

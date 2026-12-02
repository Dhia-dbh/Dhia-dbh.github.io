/**
 * Decides whether this device gets the full 3D experience. Phones, tablets, narrow
 * viewports and browsers without WebGL2 get the static page instead, and never download
 * the Three.js chunk. `?3d` forces the experience, `?lite` forces the static page.
 */
export const MIN_DESKTOP_WIDTH = 1024;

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

export function supports3D(): boolean {
  const params = new URLSearchParams(window.location.search);
  if (params.has('lite')) return false;
  if (params.has('3d')) return hasWebGL2();
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const narrow = window.innerWidth < MIN_DESKTOP_WIDTH;
  if (coarse || narrow) return false;
  return hasWebGL2();
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const isDebug = () => new URLSearchParams(window.location.search).has('debug');

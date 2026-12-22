import type { Group } from 'three';

/**
 * Layer of whatever is on the near half of its orbit. The camera does not see it in the normal
 * render: Renderer.tsx draws it on its own, after the portrait and so in front of it.
 */
export const NEAR_LAYER = 1;

/** The shooting stars, shared with the renderer. `root` is null while there are none to see. */
export const starsLive: {
  root: Group | null;
  /** Per star, for the automated checks: screen x and y (-1 to 1), distance, 1 if in front. */
  heads: number[][];
} = { root: null, heads: [] };

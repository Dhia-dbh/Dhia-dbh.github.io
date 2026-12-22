import { orbit as O, camera as CAM } from '../config/theme';
import { projects } from '../content/site';
import { useApp } from './store';

/**
 * The project demos share one orbit. Its state lives here, between the carousel (HTML windows,
 * buttons, swipes) and the solar system (3D planets), which reads it every frame.
 */

/** Places on the orbit. Never fewer than three, so there is always a left and a right. */
export const SLOTS = Math.max(3, projects.length);
export const STEP = (Math.PI * 2) / SLOTS;

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Index of the project in front. */
export const frontProject = (slot: number) => Math.min(mod(slot, SLOTS), projects.length - 1);

/** Turns the orbit the short way round until project `index` is in front. */
export function showProject(index: number) {
  const { orbitSlot, setOrbitSlot } = useApp.getState();
  let d = index - mod(orbitSlot, SLOTS);
  if (d > SLOTS / 2) d -= SLOTS;
  if (d < -SLOTS / 2) d += SLOTS;
  if (d !== 0) setOrbitSlot(orbitSlot + d);
}

/** Next (1) or previous (-1) project, wrapping around. */
export function stepProject(dir: 1 | -1) {
  showProject(mod(frontProject(useApp.getState().orbitSlot) + dir, projects.length));
}

/** Where the windows sit on the screen (CSS px) and the orbit that puts the planets there. */
export interface OrbitLayout {
  width: number;
  height: number;
  /** The active window. `x` is its centre. */
  window: { width: number; height: number; top: number; x: number };
  /** Phone held sideways: the text sits beside the window instead of under it. */
  beside: boolean;
  /** Horizontal distance from the active window's centre to its neighbours' centres. */
  sideX: number;
  /** Camera distance of the orbit's centre and of the planet in front, world units. */
  centre: number;
  front: number;
  /** Half width of the orbit, world units. Its half depth is `orbit.depth`. */
  radiusX: number;
  /** Sideways shift of the orbit at depth z, so it stays centred on `window.x`. */
  shiftAt: (z: number) => number;
  /** Height of the orbit above the view axis at depth z (positive z is nearer). */
  heightAt: (z: number) => number;
  planetRadius: number;
  sun: { y: number; radius: number };
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Fits the active window into the screen, then derives the orbit from it. */
export function orbitLayout(width: number, height: number, phone: boolean): OrbitLayout {
  const beside = phone && width > height;
  let w: number;
  let top: number;
  let planetSize: number = O.planetSize;
  if (beside) {
    top = 104;
    w = Math.min(width * 0.44, ((height - top - 78) * 16) / 9);
  } else if (phone) {
    // below the window: text, buttons and the navbar. A tall screen gives the planets more sky
    const below = 304;
    w = Math.min(width - 32, 560, (height * 0.34 * 16) / 9);
    top = clamp(height * 0.19, 118, 190);
    top += Math.max(0, height - top - below - (w * 9) / 16) * 0.55;
    planetSize *= 1.3;
  } else {
    // below the window: gap, text, gap, picker, page margin
    const below = 262;
    top = clamp(height * 0.2, 112, 210);
    w = Math.min(((height - top - below) * 16) / 9, width * 0.56);
    // a window limited by the width leaves some height over, share it above and below
    top += Math.max(0, height - top - below - (w * 9) / 16) * 0.45;
  }
  const h = (w * 9) / 16;
  const s = O.sideScale;
  // neighbours: on a phone they only peek in, on desktop the screen edge crops them slightly
  const sideX = beside
    ? width
    : phone
      ? width / 2 + (w * s) / 2 - 22
      : width / 2 - (w * s) / 2 + width * 0.02;
  const x = beside ? 16 + w / 2 : width / 2;

  const halfV = Math.tan((CAM.fov * Math.PI) / 360);
  const halfH = (halfV * width) / height;
  const b = O.depth;
  const c1 = Math.cos(STEP);
  const centre = (b * (1 - s * c1)) / (1 - s);
  const front = centre - b;
  const side = centre - b * c1;
  const world = (px: number, distance: number) => (1 - (2 * px) / height) * halfV * distance;
  const yFront = world(top, front);
  const ySide = world(top - height * 0.036, side);
  const heightAt = (z: number) => yFront + ((z - b) * (ySide - yFront)) / (b * c1 - b);

  // never so large that the sun behind it leaves the screen, or on a phone the free sky
  const roof = phone ? 58 : 4;
  const planetPx = Math.min(h * planetSize, (top - roof) / (O.sunRise + O.sunSize));
  const sunPx = planetPx * O.sunSize;
  return {
    width,
    height,
    window: { width: w, height: h, top, x },
    beside,
    sideX,
    centre,
    front,
    radiusX: ((sideX / (width / 2)) * halfH * side) / Math.sin(STEP),
    shiftAt: (z) => ((2 * x) / width - 1) * halfH * (centre - z),
    heightAt,
    planetRadius: (planetPx / (height / 2)) * halfV * front,
    sun: {
      y: world(top - planetPx * O.sunRise, centre),
      radius: (sunPx / (height / 2)) * halfV * centre,
    },
  };
}

/** Changes every frame or on every pointer move, so it stays out of React state. */
export const orbitLive = {
  layout: null as OrbitLayout | null,
  /** The carousel's section. */
  root: null as HTMLElement | null,
  /** Current turn of the orbit, in slots. Follows `orbitSlot` plus the drag. */
  turn: 0,
  drag: 0,
  /** The carousel's windows, moved along with their planets. */
  windows: [] as (HTMLElement | null)[],
};

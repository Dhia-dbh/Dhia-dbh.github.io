import { create } from 'zustand';
import { prefersReducedMotion } from './device';

/**
 * Camera and UI state machine.
 *  overview: zoomed-out map, gentle drag orbit
 *  focused:  camera parked at one island, info card open
 *  scroll:   page scroll owns the camera (acts 2 and 3, then the project demos)
 *  demos:    phone map only, the camera is up in orbit at the project demos
 */
export type Mode = 'overview' | 'focused' | 'scroll' | 'demos';

interface AppState {
  mode: Mode;
  focusedId: string | null;
  hoveredId: string | null;
  /** True once the camera has climbed into the cloud layer. Hides the navbar. */
  inClouds: boolean;
  /** True while the WebGL canvas is past the viewport and rendering is paused. */
  canvasPaused: boolean;
  sceneReady: boolean;
  reducedMotion: boolean;
  /** Island to focus once the page is back at the top (navbar clicked mid-scroll). */
  pendingFocus: string | null;
  /** Full-screen fade used instead of camera moves when motion is reduced. */
  cutOn: boolean;
  /** Phone map: the contact sheet is open. Opening an island closes it. */
  contactOpen: boolean;
  setContactOpen: (v: boolean) => void;
  /** The project demos are on screen and can be used. */
  orbitOpen: boolean;
  setOrbitOpen: (v: boolean) => void;
  /** The visitor got close to the demos once, so their pictures may load. */
  orbitNear: boolean;
  setOrbitNear: () => void;
  /** Slot of the orbit in front. Unbounded, so the orbit turns the short way round. */
  orbitSlot: number;
  setOrbitSlot: (slot: number) => void;
  /** Phone map: fly up to the project demos. */
  openDemos: () => void;
  /** Phone map: the island sheet is expanded (otherwise it peeks above the navbar). */
  sheetFull: boolean;
  setSheetFull: (v: boolean) => void;
  focus: (id: string) => void;
  requestFocus: (id: string) => void;
  flashCut: (midway?: () => void) => void;
  toOverview: () => void;
  setHovered: (id: string | null) => void;
  setScrollMode: (on: boolean) => void;
  setInClouds: (v: boolean) => void;
  setCanvasPaused: (v: boolean) => void;
  setSceneReady: () => void;
  setReducedMotion: (v: boolean) => void;
}

export const useApp = create<AppState>((set, get) => ({
  mode: 'overview',
  focusedId: null,
  hoveredId: null,
  inClouds: false,
  canvasPaused: false,
  sceneReady: false,
  reducedMotion: typeof window !== 'undefined' ? prefersReducedMotion() : false,
  pendingFocus: null,
  cutOn: false,
  contactOpen: false,
  setContactOpen: (v) => set({ contactOpen: v }),
  orbitOpen: false,
  setOrbitOpen: (v) => {
    if (get().orbitOpen !== v) set({ orbitOpen: v });
  },
  orbitNear: false,
  setOrbitNear: () => {
    if (!get().orbitNear) set({ orbitNear: true });
  },
  orbitSlot: 0,
  setOrbitSlot: (slot) => set({ orbitSlot: slot }),
  openDemos: () =>
    set({
      mode: 'demos',
      focusedId: null,
      hoveredId: null,
      contactOpen: false,
      sheetFull: false,
      orbitNear: true,
    }),
  sheetFull: false,
  setSheetFull: (v) => set({ sheetFull: v }),
  focus: (id) => {
    if (get().mode === 'scroll') return;
    set({ mode: 'focused', focusedId: id, hoveredId: null, contactOpen: false });
  },
  requestFocus: (id) => {
    if (get().mode === 'scroll') set({ pendingFocus: id });
    else get().focus(id);
  },
  flashCut: (midway) => {
    set({ cutOn: true });
    window.setTimeout(() => {
      midway?.();
      requestAnimationFrame(() => set({ cutOn: false }));
    }, 150);
  },
  toOverview: () => {
    const { mode } = get();
    if (mode === 'focused' || mode === 'demos') {
      set({ mode: 'overview', focusedId: null, sheetFull: false });
    }
  },
  setHovered: (id) => {
    if (get().hoveredId !== id) set({ hoveredId: id });
  },
  setScrollMode: (on) => {
    const { mode } = get();
    if (on && mode !== 'scroll') set({ mode: 'scroll', focusedId: null, hoveredId: null });
    if (!on && mode === 'scroll') {
      const pending = get().pendingFocus;
      set(
        pending
          ? { mode: 'focused', focusedId: pending, pendingFocus: null }
          : { mode: 'overview' },
      );
    }
  },
  setInClouds: (v) => {
    if (get().inClouds !== v) set({ inClouds: v });
  },
  setCanvasPaused: (v) => {
    if (get().canvasPaused !== v) set({ canvasPaused: v });
  },
  setSceneReady: () => set({ sceneReady: true }),
  setReducedMotion: (v) => set({ reducedMotion: v }),
}));

import { create } from 'zustand';
import { prefersReducedMotion } from './device';

/**
 * Camera and UI state machine.
 *  overview: zoomed-out map, gentle drag orbit
 *  focused:  camera parked at one island, info card open
 *  scroll:   page scroll owns the camera (acts 2 and 3)
 */
export type Mode = 'overview' | 'focused' | 'scroll';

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
  focus: (id) => {
    if (get().mode === 'scroll') return;
    set({ mode: 'focused', focusedId: id, hoveredId: null });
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
    if (get().mode === 'focused') set({ mode: 'overview', focusedId: null });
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

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { useApp } from '../lib/store';
import { scrollToImmediate, scrollYFor, STOPS, tl } from '../lib/timeline';
import { starsLive } from './comets/live';
import { getWorld } from './world/world';

declare global {
  interface Window {
    __app?: {
      state: () => ReturnType<typeof useApp.getState>;
      tl: typeof tl;
      camera: () => number[];
      /** Per shooting star: screen x and y (-1 to 1), distance, 1 if in front of the portrait. */
      shootingStars: () => number[][];
      scrollTo: (y: number) => void;
      /** Scrolls this many screens into the story, or to one of its stops. */
      scrollToStory: (at: number | keyof typeof STOPS) => void;
      /** Screen position (CSS px) of an island's landmark, for automated tests. */
      project: (id: string) => { x: number; y: number } | null;
    };
  }
}

/** `?debug` only: exposes state for the Playwright checks in scripts/verify.mjs. */
export function DebugHooks() {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  useEffect(() => {
    window.__app = {
      state: useApp.getState,
      tl,
      camera: () => camera.position.toArray(),
      shootingStars: () => starsLive.heads.map((s) => [...s]),
      scrollTo: scrollToImmediate,
      scrollToStory: (at) =>
        scrollToImmediate(scrollYFor(typeof at === 'number' ? at : STOPS[at] + 0.05)),
      project: (id) => {
        const b = getWorld().islands.find((i) => i.content.id === id);
        if (!b) return null;
        const v = new Vector3().copy(b.landmarkOrigin).setY(b.landmarkOrigin.y + 1.5);
        v.project(camera);
        return { x: ((v.x + 1) / 2) * size.width, y: ((1 - v.y) / 2) * size.height };
      },
    };
  }, [camera, size]);
  return null;
}

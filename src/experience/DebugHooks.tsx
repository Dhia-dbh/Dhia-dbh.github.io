import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { useApp } from '../lib/store';
import { scrollToImmediate, scrollYFor, tl } from '../lib/timeline';
import { getWorld } from './world/world';

declare global {
  interface Window {
    __app?: {
      state: () => ReturnType<typeof useApp.getState>;
      tl: typeof tl;
      camera: () => number[];
      scrollTo: (y: number) => void;
      /** Scrolls to where the timeline reaches progress `q` (0 to 1). */
      scrollToProgress: (q: number) => void;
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
      scrollTo: scrollToImmediate,
      scrollToProgress: (q) => scrollToImmediate(scrollYFor(q)),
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

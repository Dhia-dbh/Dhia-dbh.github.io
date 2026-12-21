import { useEffect, type RefObject } from 'react';
import { islands } from '../content/site';
import { goToIsland } from '../lib/phone';
import { useApp } from '../lib/store';

/** Horizontal travel, in pixels, that counts as a swipe. */
const MIN_DX = 60;
/** Longest gesture, in ms, that still counts as a swipe rather than a slow drag. */
const MAX_MS = 700;

/**
 * Phone map: while an island is open, a horizontal swipe on the map moves to the previous
 * or next item of the navbar (Map, the islands, Contact), in the navbar's order.
 */
export function useIslandSwipe(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; y: number; t: number; id: number } | null = null;

    const down = (e: PointerEvent) => {
      if (!e.isPrimary || useApp.getState().mode !== 'focused') return;
      start = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId };
    };
    const up = (e: PointerEvent) => {
      const s = start;
      start = null;
      if (!s || e.pointerId !== s.id) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.abs(dx) < MIN_DX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (e.timeStamp - s.t > MAX_MS) return;

      const { focusedId, toOverview, setContactOpen } = useApp.getState();
      const order = ['map', ...islands.map((i) => i.id), 'contact'];
      const target = order[order.indexOf(focusedId ?? '') + (dx < 0 ? 1 : -1)];
      if (target === 'map') toOverview();
      else if (target === 'contact') {
        toOverview();
        setContactOpen(true);
      } else if (target) goToIsland(target);
    };
    const cancel = () => (start = null);

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', cancel);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', cancel);
    };
  }, [ref]);
}

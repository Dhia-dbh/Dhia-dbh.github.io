import { useEffect } from 'react';
import { useApp } from '../lib/store';

/**
 * Esc returns to the map overview, from an island or from the phone's project demos. Focus
 * moves to the navbar if it was inside the card.
 */
export function useEscapeToOverview() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const s = useApp.getState();
      if (s.mode !== 'focused' && s.mode !== 'demos') return;
      returnFocusFromCard();
      s.toOverview();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export function returnFocusFromCard() {
  const card = document.getElementById('island-card');
  if (card && card.contains(document.activeElement)) {
    document.querySelector<HTMLButtonElement>('.navbar button')?.focus();
  }
}

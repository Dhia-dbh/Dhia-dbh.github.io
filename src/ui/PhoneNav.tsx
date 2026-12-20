import { useEffect, useRef } from 'react';
import { islands } from '../content/site';
import { useApp } from '../lib/store';
import { goToIsland } from '../lib/phone';

/**
 * Bottom navbar of the phone map, in thumb reach: Map, one item per island, Contact. It
 * scrolls sideways and keeps the active item in view.
 */
export function PhoneNav() {
  const contactOpen = useApp((s) => s.contactOpen);
  const mode = useApp((s) => s.mode);
  const focusedId = useApp((s) => s.focusedId);
  const ref = useRef<HTMLElement>(null);
  const active = contactOpen ? 'contact' : mode === 'focused' ? focusedId : 'map';

  useEffect(() => {
    const nav = ref.current;
    const item = nav?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!nav || !item) return;
    nav.scrollTo({
      left: item.offsetLeft - (nav.clientWidth - item.offsetWidth) / 2,
      behavior: 'smooth',
    });
  }, [active]);

  const item = (id: string, label: string, onClick: () => void) => (
    <button
      key={id}
      type="button"
      data-id={id}
      aria-current={active === id ? 'true' : undefined}
      onClick={onClick}
    >
      {label}
    </button>
  );

  return (
    <nav ref={ref} className="navbar navbar--phone" aria-label="Islands">
      {item('map', 'Map', () => {
        useApp.getState().setContactOpen(false);
        useApp.getState().toOverview();
      })}
      {islands.map((i) => item(i.id, i.navLabel, () => goToIsland(i.id)))}
      {item('contact', 'Contact', () => {
        useApp.getState().toOverview();
        useApp.getState().setContactOpen(true);
      })}
    </nav>
  );
}

import { useEffect, useRef, useState } from 'react';
import { demos, islands } from '../content/site';
import { useApp } from '../lib/store';
import { goToIsland } from '../lib/phone';

/**
 * Bottom navbar of the phone map, in thumb reach: Map, one item per island, the project
 * demos, Contact. It scrolls sideways and keeps the active item in view.
 */
export function PhoneNav() {
  const contactOpen = useApp((s) => s.contactOpen);
  const mode = useApp((s) => s.mode);
  const focusedId = useApp((s) => s.focusedId);
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: true });
  const active = contactOpen
    ? 'contact'
    : mode === 'demos'
      ? 'demos'
      : mode === 'focused'
        ? focusedId
        : 'map';

  useEffect(() => {
    const nav = ref.current;
    const item = nav?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!nav || !item) return;
    nav.scrollTo({
      left: item.offsetLeft - (nav.clientWidth - item.offsetWidth) / 2,
      behavior: 'smooth',
    });
  }, [active]);

  // Fade the items at an edge only while more items are hidden past it
  const onScroll = () => {
    const t = ref.current;
    if (!t) return;
    const start = t.scrollLeft > 2;
    const end = t.scrollLeft + t.clientWidth < t.scrollWidth - 2;
    if (start !== edges.start || end !== edges.end) setEdges({ start, end });
  };
  useEffect(() => {
    onScroll();
    window.addEventListener('resize', onScroll);
    return () => window.removeEventListener('resize', onScroll);
  });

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
    <nav className="navbar navbar--phone" aria-label="Islands">
      <div
        ref={ref}
        className="navbar__track"
        data-fade-start={edges.start}
        data-fade-end={edges.end}
        onScroll={onScroll}
      >
        {item('map', 'Map', () => {
          useApp.getState().setContactOpen(false);
          useApp.getState().toOverview();
        })}
        {islands.map((i) => item(i.id, i.navLabel, () => goToIsland(i.id)))}
        {item('demos', demos.navLabel, () => useApp.getState().openDemos())}
        {item('contact', 'Contact', () => {
          useApp.getState().toOverview();
          useApp.getState().setContactOpen(true);
        })}
      </div>
    </nav>
  );
}

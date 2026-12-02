import { islands } from '../content/site';
import { useApp } from '../lib/store';
import { scrollToTop } from '../lib/timeline';

/**
 * Bottom navbar: one item per island plus Overview. Hidden (and inert) once the camera has
 * climbed into the clouds, back again when the visitor scrolls up.
 */
export function Navbar() {
  const mode = useApp((s) => s.mode);
  const focusedId = useApp((s) => s.focusedId);
  // also hidden once the map is off screen, even if a fast jump skipped the cloud climb
  const hidden = useApp((s) => s.inClouds || s.canvasPaused);
  const pending = useApp((s) => s.pendingFocus);
  const active = mode === 'focused' ? focusedId : (pending ?? 'overview');

  const openIsland = (id: string) => {
    const s = useApp.getState();
    s.requestFocus(id);
    if (s.mode === 'scroll') scrollToTop();
  };
  const openOverview = () => {
    const s = useApp.getState();
    if (s.mode === 'scroll') scrollToTop();
    else s.toOverview();
  };

  return (
    <nav className="navbar" aria-label="Islands" data-hidden={hidden} inert={hidden}>
      <button
        type="button"
        aria-current={active === 'overview' ? 'true' : undefined}
        onClick={openOverview}
      >
        Overview
      </button>
      <span className="navbar__sep" aria-hidden="true" />
      {islands.map((i) => (
        <button
          key={i.id}
          type="button"
          aria-current={active === i.id ? 'true' : undefined}
          aria-controls="island-card"
          onClick={() => openIsland(i.id)}
        >
          {i.navLabel}
        </button>
      ))}
    </nav>
  );
}

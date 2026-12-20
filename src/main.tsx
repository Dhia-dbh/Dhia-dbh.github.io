import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/global.css';
import { experienceKind } from './lib/device';
import { MobileFallback } from './ui/MobileFallback';
import { DesktopShell } from './ui/DesktopShell';

// The page booted, so the reload guard in index.html can arm again for the next deploy.
// A lazy chunk that fails while the site is open (a deploy happened meanwhile) reloads once.
try {
  sessionStorage.removeItem('asset-reload');
} catch {
  /* storage blocked */
}
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (sessionStorage.getItem('chunk-reload')) return;
    sessionStorage.setItem('chunk-reload', '1');
  } catch {
    return;
  }
  e.preventDefault();
  location.reload();
});

const root = createRoot(document.getElementById('root')!);
const kind = experienceKind();
document.documentElement.dataset.experience = kind;

root.render(
  <StrictMode>
    {kind === 'lite' ? <MobileFallback /> : <DesktopShell phone={kind === 'phone'} />}
  </StrictMode>,
);

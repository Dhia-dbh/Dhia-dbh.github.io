import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/global.css';
import { experienceKind } from './lib/device';
import { MobileFallback } from './ui/MobileFallback';
import { DesktopShell } from './ui/DesktopShell';

const root = createRoot(document.getElementById('root')!);
const kind = experienceKind();
document.documentElement.dataset.experience = kind;

root.render(
  <StrictMode>
    {kind === 'lite' ? <MobileFallback /> : <DesktopShell phone={kind === 'phone'} />}
  </StrictMode>,
);

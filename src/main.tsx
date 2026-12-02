import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/global.css';
import { supports3D } from './lib/device';
import { MobileFallback } from './ui/MobileFallback';
import { DesktopShell } from './ui/DesktopShell';

const root = createRoot(document.getElementById('root')!);
const desktop = supports3D();
document.documentElement.dataset.experience = desktop ? '3d' : 'lite';

root.render(<StrictMode>{desktop ? <DesktopShell /> : <MobileFallback />}</StrictMode>);

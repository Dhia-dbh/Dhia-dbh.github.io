import { lazy, Suspense, useEffect } from 'react';
import { Loader } from './Loader';
import { useApp } from '../lib/store';

// The whole 3D experience (Three.js, R3F, GSAP, Lenis) lives in this chunk. It is only
// requested on devices that passed the capability check in main.tsx.
const Experience = lazy(() => import('../experience/Experience'));

export function DesktopShell() {
  const setReducedMotion = useApp((s) => s.setReducedMotion);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [setReducedMotion]);

  return (
    <>
      <Suspense fallback={null}>
        <Experience />
      </Suspense>
      <Loader />
    </>
  );
}

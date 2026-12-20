import { lazy, Suspense, useEffect } from 'react';
import { Loader } from './Loader';
import { useApp } from '../lib/store';

// The whole 3D experience (Three.js, R3F, GSAP, Lenis) lives in these chunks. They are only
// requested on devices that passed the capability check in main.tsx. Phones get the map on
// its own, without the scroll story.
const Experience = lazy(() => import('../experience/Experience'));
const PhoneExperience = lazy(() => import('../experience/PhoneExperience'));

export function DesktopShell({ phone = false }: { phone?: boolean }) {
  const setReducedMotion = useApp((s) => s.setReducedMotion);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [setReducedMotion]);

  return (
    <>
      <Suspense fallback={null}>{phone ? <PhoneExperience /> : <Experience />}</Suspense>
      <Loader />
    </>
  );
}

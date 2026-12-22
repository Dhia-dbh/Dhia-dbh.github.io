import { Suspense, useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { camera as CAM, overviewView, renderer } from '../config/theme';
import { isDebug } from '../lib/device';
import { useApp } from '../lib/store';
import { Scene } from './Scene';
import { Shortcut } from '../ui/Shortcut';
import { PhoneNav } from '../ui/PhoneNav';
import { PhoneSheet } from '../ui/PhoneSheet';
import { MapChrome } from '../ui/MapChrome';
import { DemosCarousel } from '../ui/DemosCarousel';
import { ContactSheet } from '../ui/ContactSheet';
import { useEscapeToOverview } from '../ui/useEscapeToOverview';
import { useIslandSwipe } from '../ui/useIslandSwipe';

/**
 * Phone experience: the 3D map fills the screen, with no scroll story. The bottom navbar
 * flies the camera from island to island, each island opens as a bottom sheet, and in the
 * overview one finger pans and two fingers zoom. Islands can also be tapped, and with an
 * island open a sideways swipe on the map moves to the previous or next navbar item. The
 * Demos item flies up through nightfall to the project planets.
 */
export default function PhoneExperience() {
  useEscapeToOverview();
  const canvasRef = useRef<HTMLDivElement>(null);
  useIslandSwipe(canvasRef);
  const toOverview = useApp((s) => s.toOverview);
  const mode = useApp((s) => s.mode);
  const contact = useApp((s) => s.contactOpen);
  const setContact = useApp((s) => s.setContactOpen);

  // The mode on the root lets CSS hide the map hint while a sheet is open.
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
  }, [mode]);

  return (
    <>
      <Shortcut />
      <main>
        <section className="stage stage--phone" aria-label="Interactive island map">
          <div className="stage__canvas" ref={canvasRef}>
            <Canvas
              dpr={[1, renderer.maxDpr]}
              flat
              gl={{ antialias: true, powerPreference: 'high-performance', stencil: false }}
              camera={{
                fov: CAM.fov,
                near: CAM.near,
                far: CAM.far,
                position: overviewView.position,
              }}
              onPointerMissed={() => toOverview()}
              aria-hidden="true"
            >
              <Suspense fallback={null}>
                <Scene />
              </Suspense>
            </Canvas>
          </div>
          <MapChrome phone />
          <PhoneSheet />
          <DemosCarousel phone />
          {contact && <ContactSheet onClose={() => setContact(false)} />}
        </section>
      </main>
      <PhoneNav />
      {isDebug() && <div id="debug" className="debug" aria-hidden="true" />}
    </>
  );
}

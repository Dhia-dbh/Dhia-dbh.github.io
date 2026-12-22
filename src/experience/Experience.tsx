import { Suspense, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { camera as CAM, overviewView, renderer } from '../config/theme';
import { isDebug } from '../lib/device';
import { useApp } from '../lib/store';
import { TRACK_HEIGHT, useScrollTimeline } from '../lib/timeline';
import { Scene } from './Scene';
import { Shortcut } from '../ui/Shortcut';
import { Navbar } from '../ui/Navbar';
import { InfoCard } from '../ui/InfoCard';
import { MapChrome } from '../ui/MapChrome';
import { DemosCarousel } from '../ui/DemosCarousel';
import { PortraitChrome } from '../ui/PortraitChrome';
import { Page } from '../ui/Page';
import { useEscapeToOverview } from '../ui/useEscapeToOverview';

/**
 * Desktop experience: pinned WebGL stage for acts 1 to 3 and the project demos, then a plain
 * HTML page for the contact.
 */
export default function Experience() {
  const track = useRef<HTMLDivElement>(null);
  useScrollTimeline(track);
  useEscapeToOverview();

  const paused = useApp((s) => s.canvasPaused);
  const hovering = useApp((s) => s.hoveredId !== null && s.mode === 'overview');
  const cutOn = useApp((s) => s.cutOn);
  const toOverview = useApp((s) => s.toOverview);

  return (
    <>
      <Shortcut />
      <Navbar />
      <main>
        <div ref={track} className="track" style={{ height: TRACK_HEIGHT }}>
          <section className="stage" aria-label="Interactive island map">
            <div className="stage__canvas" data-hover={hovering} data-paused={paused}>
              <Canvas
                dpr={[1, renderer.maxDpr]}
                flat
                frameloop={paused ? 'never' : 'always'}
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
            <MapChrome />
            <InfoCard />
            <DemosCarousel />
            <PortraitChrome />
          </section>
        </div>
        <Page />
      </main>
      <div className="cut" data-on={cutOn} aria-hidden="true" />
      {isDebug() && <div id="debug" className="debug" aria-hidden="true" />}
    </>
  );
}

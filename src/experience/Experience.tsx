import { Suspense, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { camera as CAM, overviewView, renderer, timeline } from '../config/theme';
import { isDebug } from '../lib/device';
import { useApp } from '../lib/store';
import { useScrollTimeline } from '../lib/timeline';
import { CameraRig } from './camera/CameraRig';
import { Renderer } from './Renderer';
import { DebugHooks } from './DebugHooks';
import { Atmosphere } from './world/Atmosphere';
import { CloudLayer } from './world/CloudLayer';
import { Islands } from './world/Islands';
import { Life } from './world/Life';
import { Sky } from './world/Sky';
import { Vegetation } from './world/Vegetation';
import { Water } from './world/Water';
import { Shortcut } from '../ui/Shortcut';
import { Navbar } from '../ui/Navbar';
import { InfoCard } from '../ui/InfoCard';
import { MapChrome } from '../ui/MapChrome';
import { PortraitChrome } from '../ui/PortraitChrome';
import { Page } from '../ui/Page';
import { useEscapeToOverview } from '../ui/useEscapeToOverview';

function Scene() {
  return (
    <>
      <Atmosphere />
      <Sky />
      <Water />
      <Islands />
      <Vegetation />
      <Life />
      <CloudLayer />
      <CameraRig />
      <Renderer />
      {isDebug() && <DebugHooks />}
    </>
  );
}

/** Desktop experience: pinned WebGL stage for acts 1 to 3, plain HTML page for act 4. */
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
        <div
          ref={track}
          className="track"
          style={{ height: `${(timeline.trackLength + timeline.portraitHold) * 100}vh` }}
        >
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

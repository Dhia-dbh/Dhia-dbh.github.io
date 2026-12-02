import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { camera as CAM, overviewView, renderer } from '../config/theme';
import { isDebug } from '../lib/device';
import { useApp } from '../lib/store';
import { CameraRig } from './camera/CameraRig';
import { Renderer } from './Renderer';
import { DebugHooks } from './DebugHooks';
import { Atmosphere } from './world/Atmosphere';
import { Islands } from './world/Islands';
import { Life } from './world/Life';
import { Sky } from './world/Sky';
import { Vegetation } from './world/Vegetation';
import { Water } from './world/Water';
import { Shortcut } from '../ui/Shortcut';
import { Navbar } from '../ui/Navbar';
import { InfoCard } from '../ui/InfoCard';
import { MapChrome } from '../ui/MapChrome';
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
      <CameraRig />
      <Renderer />
      {isDebug() && <DebugHooks />}
    </>
  );
}

/** Desktop experience: the island map (act 1). */
export default function Experience() {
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
        <div className="track">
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
          </section>
        </div>
      </main>
      <div className="cut" data-on={cutOn} aria-hidden="true" />
      {isDebug() && <div id="debug" className="debug" aria-hidden="true" />}
    </>
  );
}

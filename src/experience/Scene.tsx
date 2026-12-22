import { isDebug } from '../lib/device';
import { CameraRig } from './camera/CameraRig';
import { Renderer } from './Renderer';
import { DebugHooks } from './DebugHooks';
import { ShootingStars } from './comets/ShootingStars';
import { SolarSystem } from './orbit/SolarSystem';
import { Atmosphere } from './world/Atmosphere';
import { CloudLayer } from './world/CloudLayer';
import { Islands } from './world/Islands';
import { Life } from './world/Life';
import { Sky } from './world/Sky';
import { Vegetation } from './world/Vegetation';
import { Water } from './world/Water';

/** The world, shared by the desktop story and the phone map. */
export function Scene() {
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
      <SolarSystem />
      <ShootingStars />
      <Renderer />
      {isDebug() && <DebugHooks />}
    </>
  );
}

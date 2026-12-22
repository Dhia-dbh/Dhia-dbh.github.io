import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DirectionalLight, Fog, HemisphereLight } from 'three';
import { tl } from '../../lib/timeline';
import { useApp } from '../../lib/store';
import { shared, updateAtmosphere } from './atmosphere';

/**
 * Applies the day -> dusk -> night ramp every frame: lights, fog and every shared shader
 * uniform. Runs before the rest of the scene (negative priority).
 */
export function Atmosphere() {
  const scene = useThree((s) => s.scene);
  const sun = useRef<DirectionalLight>(null);
  const hemi = useRef<HemisphereLight>(null);
  const reduced = useApp((s) => s.reducedMotion);

  useEffect(() => {
    scene.fog = new Fog('#cfe6ec', 150, 520);
    return () => {
      scene.fog = null;
    };
  }, [scene]);

  useFrame((_, dt) => {
    // Idle animations stop entirely when reduced motion is requested.
    if (!reduced) shared.uTime.value += Math.min(dt, 0.1);
    shared.uTwinkle.value = reduced ? 0 : 1;
    const a = updateAtmosphere(tl.night, tl.orbit, tl.rise);
    const fog = scene.fog as Fog | null;
    if (fog) {
      fog.color.copy(a.fogColor);
      fog.near = a.fogNear;
      fog.far = a.fogFar;
    }
    if (sun.current) {
      sun.current.color.copy(a.sunColor);
      sun.current.intensity = a.sunIntensity;
      sun.current.position.copy(shared.uLightDir.value).multiplyScalar(200);
    }
    if (hemi.current) {
      hemi.current.color.copy(a.hemiSky);
      hemi.current.groundColor.copy(a.hemiGround);
      hemi.current.intensity = a.hemiIntensity;
    }
  }, -1);

  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight ref={sun} />
    </>
  );
}

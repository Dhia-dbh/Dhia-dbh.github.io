import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { Vector3 } from 'three';
import { camera as CAM, clouds } from '../../config/theme';
import { useApp } from '../../lib/store';
import { tl } from '../../lib/timeline';
import { getWorld } from '../world/world';
import { focusPose, overviewPosition, overviewTarget, pathPose } from './path';

const { ACTION } = CameraControlsImpl;
/** Seconds to glide from wherever the camera was onto the scroll path. */
const BLEND_SECONDS = 1.1;

/**
 * Camera state machine on top of camera-controls.
 *  overview: limited drag orbit, no zoom (the wheel always scrolls the page)
 *  focused:  smooth setLookAt transition to the island's preset view, input disabled
 *  scroll:   the scroll timeline drives the camera along the flight spline
 */
export function CameraRig() {
  const ref = useRef<CameraControlsImpl>(null);
  const mode = useApp((s) => s.mode);
  const focusedId = useApp((s) => s.focusedId);
  const reduced = useApp((s) => s.reducedMotion);

  const tmp = useMemo(
    () => ({
      pos: new Vector3(),
      target: new Vector3(),
      entryPos: new Vector3(),
      entryTarget: new Vector3(),
      pathPos: new Vector3(),
      pathTarget: new Vector3(),
      blend: 1,
    }),
    [],
  );

  // One-time configuration: rotate by left drag only, no dolly, no truck, no touch.
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    c.mouseButtons.left = ACTION.ROTATE;
    c.mouseButtons.middle = ACTION.NONE;
    c.mouseButtons.right = ACTION.NONE;
    c.mouseButtons.wheel = ACTION.NONE;
    c.touches.one = ACTION.NONE;
    c.touches.two = ACTION.NONE;
    c.touches.three = ACTION.NONE;
    c.azimuthRotateSpeed = 0.35;
    c.polarRotateSpeed = 0.3;
    c.draggingSmoothTime = 0.2;
    c.smoothTime = CAM.transitionSmoothTime;
    c.restThreshold = 0.004;
    const p = overviewPosition;
    const t = overviewTarget;
    c.setLookAt(p.x, p.y, p.z, t.x, t.y, t.z, false);
  }, []);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;

    const freeLimits = () => {
      c.minAzimuthAngle = -Infinity;
      c.maxAzimuthAngle = Infinity;
      c.minPolarAngle = 0;
      c.maxPolarAngle = Math.PI;
    };
    const overviewLimits = () => {
      const offset = tmp.pos.subVectors(overviewPosition, overviewTarget);
      const theta = Math.atan2(offset.x, offset.z);
      const phi = Math.acos(offset.y / offset.length());
      c.minAzimuthAngle = theta - CAM.orbitAzimuth;
      c.maxAzimuthAngle = theta + CAM.orbitAzimuth;
      c.minPolarAngle = phi - CAM.orbitPolarUp;
      c.maxPolarAngle = phi + CAM.orbitPolarDown;
    };
    const go = (pos: Vector3, target: Vector3) => {
      if (reduced) {
        // A quick fade hides an instant cut instead of a camera flight.
        useApp
          .getState()
          .flashCut(() => c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, false));
        return Promise.resolve();
      }
      return c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, true);
    };

    if (mode === 'focused' && focusedId) {
      const b = getWorld().islands.find((i) => i.content.id === focusedId);
      if (!b) return;
      c.enabled = false;
      freeLimits();
      focusPose(b.content, b.top, tmp.pos, tmp.target);
      go(tmp.pos.clone(), tmp.target.clone());
    } else if (mode === 'overview') {
      c.normalizeRotations();
      c.getPosition(tmp.pos);
      const atOverview = tmp.pos.distanceTo(overviewPosition) < 0.5;
      const settle = () => {
        if (useApp.getState().mode !== 'overview') return;
        overviewLimits();
        c.enabled = true;
      };
      if (atOverview) settle();
      else go(overviewPosition, overviewTarget).then(settle);
    } else if (mode === 'scroll') {
      c.enabled = false;
      freeLimits();
      c.getPosition(tmp.entryPos);
      c.getTarget(tmp.entryTarget);
      // Leaving a focused island: glide back to the path instead of snapping.
      tmp.blend = tmp.entryPos.distanceTo(overviewPosition) < 0.5 || reduced ? 1 : 0;
    }
  }, [mode, focusedId, reduced, tmp]);

  useFrame((_, dt) => {
    const c = ref.current;
    if (!c) return;
    if (mode === 'scroll') {
      pathPose(tl.progress, tmp.pathPos, tmp.pathTarget);
      if (tmp.blend < 1) {
        tmp.blend = Math.min(1, tmp.blend + dt / BLEND_SECONDS);
        const k = tmp.blend * tmp.blend * (3 - 2 * tmp.blend);
        tmp.pos.lerpVectors(tmp.entryPos, tmp.pathPos, k);
        tmp.target.lerpVectors(tmp.entryTarget, tmp.pathTarget, k);
      } else {
        tmp.pos.copy(tmp.pathPos);
        tmp.target.copy(tmp.pathTarget);
      }
      c.setLookAt(tmp.pos.x, tmp.pos.y, tmp.pos.z, tmp.target.x, tmp.target.y, tmp.target.z, false);
      c.update(0); // apply now, not next frame
    }
    c.getPosition(tmp.pos);
    useApp.getState().setInClouds(tmp.pos.y > clouds.bottom - 8);
  });

  return <CameraControls ref={ref} />;
}

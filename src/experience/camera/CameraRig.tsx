import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CameraControls, CameraControlsImpl } from '@react-three/drei';
import { Box3, Vector3 } from 'three';
import { camera as CAM, clouds, phone as PHONE, timeline } from '../../config/theme';
import { isPhone } from '../../lib/device';
import { useApp } from '../../lib/store';
import { tl } from '../../lib/timeline';
import { getWorld } from '../world/world';
import { islands } from '../../content/site';
import {
  demosPosition,
  demosTarget,
  focusPose,
  overviewPosition,
  overviewTarget,
  pathPose,
  phoneFocusPose,
  phoneOverviewPose,
} from './path';

const { ACTION } = CameraControlsImpl;
/** Where the phone map's pan can take the camera target: the archipelago plus a margin. */
const MAP_BOUNDS = new Box3(
  new Vector3(
    Math.min(...islands.map((i) => i.position[0] - i.radius)) - 4,
    -1,
    Math.min(...islands.map((i) => i.position[1] - i.radius)) - 4,
  ),
  new Vector3(
    Math.max(...islands.map((i) => i.position[0] + i.radius)) + 4,
    12,
    Math.max(...islands.map((i) => i.position[1] + i.radius)) + 4,
  ),
);
/** Seconds to glide from wherever the camera was onto the scroll path. */
const BLEND_SECONDS = 1.1;

/**
 * Camera state machine on top of camera-controls.
 *  overview: limited drag orbit, no zoom (the wheel always scrolls the page)
 *  focused:  smooth setLookAt transition to the island's preset view, input disabled
 *  scroll:   the scroll timeline drives the camera along the flight path
 *  demos:    phone map only, flies up to the project planets while night falls
 * On the phone map there is no scroll mode. The overview is framed for the tall screen and
 * takes one-finger pan and pinch zoom (no rotation, bounded to the map) instead of orbit.
 */
export function CameraRig() {
  const ref = useRef<CameraControlsImpl>(null);
  const phone = useMemo(() => isPhone(), []);
  const aspect = useThree((s) => s.size.width / s.size.height);
  const height = useThree((s) => s.size.height);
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
      /** Overview pose actually used: the desktop preset or the fitted phone view. */
      homePos: overviewPosition.clone(),
      homeTarget: overviewTarget.clone(),
      homeDistance: overviewPosition.distanceTo(overviewTarget),
    }),
    [],
  );

  // Phone: refit the overview to the screen (also on rotation and resize).
  useEffect(() => {
    if (!phone) return;
    tmp.homeDistance = phoneOverviewPose(aspect, tmp.homePos, tmp.homeTarget);
    const c = ref.current;
    if (!c) return;
    if (useApp.getState().mode === 'overview') {
      c.maxDistance = tmp.homeDistance * 1.05;
      c.minDistance = tmp.homeDistance * PHONE.minZoom;
      const p = tmp.homePos;
      const t = tmp.homeTarget;
      c.setLookAt(p.x, p.y, p.z, t.x, t.y, t.z, false);
    }
  }, [phone, aspect, tmp]);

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
    if (phone) {
      // map-style: drag pans along the sea, pinch zooms towards the fingers
      c.touches.one = ACTION.TOUCH_TRUCK;
      c.touches.two = ACTION.TOUCH_DOLLY_TRUCK;
      c.mouseButtons.left = ACTION.TRUCK;
      c.mouseButtons.wheel = ACTION.DOLLY;
      c.dollyToCursor = true;
      c.truckSpeed = 1.6;
    }
    const p = tmp.homePos;
    const t = tmp.homeTarget;
    c.setLookAt(p.x, p.y, p.z, t.x, t.y, t.z, false);
  }, [phone, tmp]);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;

    const freeLimits = () => {
      c.setBoundary();
      c.minDistance = 0;
      c.maxDistance = Infinity;
      c.minAzimuthAngle = -Infinity;
      c.maxAzimuthAngle = Infinity;
      c.minPolarAngle = 0;
      c.maxPolarAngle = Math.PI;
    };
    const overviewLimits = () => {
      const offset = tmp.pos.subVectors(tmp.homePos, tmp.homeTarget);
      const theta = Math.atan2(offset.x, offset.z);
      const phi = Math.acos(offset.y / offset.length());
      // the phone map pans and zooms but never rotates
      const orbit = phone ? 0 : 1;
      c.minAzimuthAngle = theta - CAM.orbitAzimuth * orbit;
      c.maxAzimuthAngle = theta + CAM.orbitAzimuth * orbit;
      c.minPolarAngle = phi - CAM.orbitPolarUp * orbit;
      c.maxPolarAngle = phi + CAM.orbitPolarDown * orbit;
      if (phone) {
        c.setBoundary(MAP_BOUNDS);
        c.minDistance = tmp.homeDistance * PHONE.minZoom;
        c.maxDistance = tmp.homeDistance * 1.05;
      }
    };
    const go = (pos: Vector3, target: Vector3) => {
      if (reduced) {
        // A quick fade hides an instant cut instead of a camera flight.
        useApp.getState().flashCut(() => {
          c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, false);
          if (phone) tl.night = tl.orbit = useApp.getState().mode === 'demos' ? 1 : 0;
        });
        return Promise.resolve();
      }
      return c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, true);
    };

    if (mode === 'demos') {
      c.enabled = false;
      freeLimits();
      go(demosPosition, demosTarget);
    } else if (mode === 'focused' && focusedId) {
      const b = getWorld().islands.find((i) => i.content.id === focusedId);
      if (!b) return;
      c.enabled = false;
      freeLimits();
      if (phone) phoneFocusPose(b.content, b.top, aspect, height, tmp.pos, tmp.target);
      else focusPose(b.content, b.top, tmp.pos, tmp.target);
      go(tmp.pos.clone(), tmp.target.clone());
    } else if (mode === 'overview') {
      c.normalizeRotations();
      c.getPosition(tmp.pos);
      const atOverview = tmp.pos.distanceTo(tmp.homePos) < 0.5;
      const settle = () => {
        if (useApp.getState().mode !== 'overview') return;
        overviewLimits();
        c.enabled = true;
      };
      if (atOverview) settle();
      else {
        const flight = go(tmp.homePos, tmp.homeTarget);
        // phone: fingers may take over mid-flight, the home view is inside the limits
        if (phone) settle();
        else flight.then(settle);
      }
    } else if (mode === 'scroll') {
      c.enabled = false;
      freeLimits();
      c.getPosition(tmp.entryPos);
      c.getTarget(tmp.entryTarget);
      // Leaving a focused island: glide back to the path instead of snapping.
      tmp.blend = tmp.entryPos.distanceTo(overviewPosition) < 0.5 || reduced ? 1 : 0;
    }
    // aspect is read when a move starts, a resize alone does not re-fly the camera
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, focusedId, reduced, tmp, phone]);

  useFrame((_, dt) => {
    const c = ref.current;
    if (!c) return;
    if (mode === 'scroll') {
      pathPose(tl.at, tmp.pathPos, tmp.pathTarget);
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
    if (phone) {
      // No scroll story here: night falls and lifts with the flight to the demos and back.
      const up = mode === 'demos';
      if (!reduced) {
        const step = dt / PHONE.demosSeconds;
        tl.orbit = Math.min(1, Math.max(0, tl.orbit + (up ? step : -step)));
        tl.night = tl.orbit;
      }
      useApp.getState().setOrbitOpen(up && tl.orbit > timeline.orbitOpen);
    }
    c.getPosition(tmp.pos);
    useApp.getState().setInClouds(tmp.pos.y > clouds.bottom - 8);
  });

  return <CameraControls ref={ref} />;
}

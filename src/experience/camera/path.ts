import { CatmullRomCurve3, Vector3 } from 'three';
import { camera as CAM, cameraPath, overviewView } from '../../config/theme';
import type { Island } from '../../content/site';
import { smoothstep } from '../../lib/random';

const positions = new CatmullRomCurve3(
  cameraPath.map((k) => new Vector3(...k.position)),
  false,
  'centripetal',
);
const targets = new CatmullRomCurve3(
  cameraPath.map((k) => new Vector3(...k.target)),
  false,
  'centripetal',
);

export const overviewPosition = new Vector3(...overviewView.position);
export const overviewTarget = new Vector3(...overviewView.target);

/**
 * Camera pose along the scroll flight. Keys are spaced in scroll progress (`at`), each key
 * maps to an evenly spaced spline parameter, and every segment eases in and out a little.
 */
export function pathPose(progress: number, outPos: Vector3, outTarget: Vector3) {
  const keys = cameraPath;
  const n = keys.length - 1;
  if (progress <= keys[0].at) {
    outPos.copy(overviewPosition);
    outTarget.copy(overviewTarget);
    return;
  }
  let i = 0;
  while (i < n - 1 && progress > keys[i + 1].at) i++;
  const local = Math.min(1, (progress - keys[i].at) / (keys[i + 1].at - keys[i].at));
  const eased = local * 0.5 + smoothstep(0, 1, local) * 0.5;
  const u = (i + eased) / n;
  positions.getPoint(u, outPos);
  targets.getPoint(u, outTarget);
}

/** Preset viewpoint for an island, shifted sideways so the island clears the info card. */
export function focusPose(island: Island, top: number, outPos: Vector3, outTarget: Vector3) {
  const { azimuth, elevation, distance } = island.camera;
  const az = (azimuth * Math.PI) / 180;
  const el = (elevation * Math.PI) / 180;
  const [x, z] = island.position;
  outTarget.set(x, Math.max(2.5, top * 0.38), z);
  outPos.set(
    outTarget.x + Math.sin(az) * Math.cos(el) * distance,
    outTarget.y + Math.sin(el) * distance,
    outTarget.z + Math.cos(az) * Math.cos(el) * distance,
  );
  const shift = distance * CAM.focusLateralShift;
  const rightX = Math.cos(az);
  const rightZ = -Math.sin(az);
  outPos.x += rightX * shift;
  outPos.z += rightZ * shift;
  outTarget.x += rightX * shift;
  outTarget.z += rightZ * shift;
}

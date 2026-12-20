import { CatmullRomCurve3, PerspectiveCamera, Vector3 } from 'three';
import { camera as CAM, cameraPath, overviewView, phone } from '../../config/theme';
import { islands, type Island } from '../../content/site';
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

/* ---------- phone map ---------- */

const UP = new Vector3(0, 1, 0);
const fitCam = new PerspectiveCamera();
const probe = new Vector3();
const dir = new Vector3();

/**
 * Phone overview: the map seen from the east, so its long west-east axis runs down the tall
 * screen. The distance is the smallest that keeps every island inside the frame, clear of
 * the title at the top and the navbar at the bottom.
 */
export function phoneOverviewPose(aspect: number, outPos: Vector3, outTarget: Vector3) {
  const { azimuth, elevation, margin } = phone.overview;
  const az = (azimuth * Math.PI) / 180;
  const el = (elevation * Math.PI) / 180;
  dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  // centre of the archipelago
  outTarget.set(0, 0, 0);
  for (const i of islands) outTarget.add(probe.set(i.position[0], 0, i.position[1]));
  outTarget.divideScalar(islands.length);

  fitCam.fov = CAM.fov;
  fitCam.aspect = aspect;
  fitCam.updateProjectionMatrix();
  const fits = (d: number) => {
    fitCam.position.copy(outTarget).addScaledVector(dir, d);
    fitCam.lookAt(outTarget);
    fitCam.updateMatrixWorld();
    for (const i of islands) {
      for (const [dx, dz, y] of [
        [-1, 0, 0],
        [1, 0, 0],
        [0, -1, 0],
        [0, 1, 0],
        [0, 0, 14],
      ]) {
        probe.set(i.position[0] + dx * i.radius, y, i.position[1] + dz * i.radius);
        probe.project(fitCam);
        if (Math.abs(probe.x) > 1 - margin.side) return false;
        if (probe.y > 1 - margin.top || probe.y < -1 + margin.bottom) return false;
      }
    }
    return true;
  };
  let lo = 30;
  let hi = 900;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    if (fits(mid)) hi = mid;
    else lo = mid;
  }
  outPos.copy(outTarget).addScaledVector(dir, hi);
  return hi;
}

/**
 * Phone focus: the island's preset angle, far enough back that the island fits both the
 * narrow width and the band left free between the title and the peeking sheet, then shifted
 * so it sits in the middle of that band. `height` is the canvas height in CSS px.
 */
export function phoneFocusPose(
  island: Island,
  top: number,
  aspect: number,
  height: number,
  outPos: Vector3,
  outTarget: Vector3,
) {
  const { azimuth, elevation, distance } = island.camera;
  const az = (azimuth * Math.PI) / 180;
  const el = (elevation * Math.PI) / 180;
  const halfV = Math.tan((CAM.fov * Math.PI) / 360);
  const halfH = halfV * aspect;

  // the free band, as a share of the screen, and its centre in NDC
  const bandTop = phone.clear.top;
  const bandBottom = height - phone.clear.nav - phone.clear.peek - 8;
  const band = Math.max(0.2, (bandBottom - bandTop) / height);
  const centreNdc = 1 - (bandTop + bandBottom) / height;

  // half the island's on-screen height: its footprint seen at this angle plus the landmark
  const halfTall = (island.radius * Math.sin(el) + top * Math.cos(el)) * 0.6;
  const d = Math.max(
    distance,
    (island.radius * phone.focusFill) / halfH,
    halfTall / (halfV * band),
  );

  const [x, z] = island.position;
  outTarget.set(x, Math.max(2.5, top * 0.38), z);
  dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  outPos.copy(outTarget).addScaledVector(dir, d);
  // screen-up vector of this view, then slide camera and target down so the island rises
  const view = probe.copy(dir).negate();
  const up = UP.clone().addScaledVector(view, -view.dot(UP)).normalize();
  const k = centreNdc * d * halfV;
  outPos.addScaledVector(up, -k);
  outTarget.addScaledVector(up, -k);
}

import { Color, Vector3 } from 'three';
import { celestial, palettes, space, windowGlow, type Palette } from '../../config/theme';
import { smoothstep } from '../../lib/random';

/**
 * Shared uniforms for every custom shader. Materials hold references to these objects, so a
 * single per-frame update of the atmosphere recolors the whole scene.
 */
export const shared = {
  uTime: { value: 0 },
  uNight: { value: 0 },
  uSkyTop: { value: new Color() },
  uSkyHorizon: { value: new Color() },
  uSunGlow: { value: new Color() },
  uSunColor: { value: new Color() },
  uSunIntensity: { value: 1 },
  uSunDir: { value: new Vector3() },
  uLightDir: { value: new Vector3() },
  uMoonDir: { value: new Vector3(...celestial.moon).normalize() },
  uMoonOpacity: { value: 0 },
  uHemiSky: { value: new Color() },
  uHemiIntensity: { value: 1 },
  uWaterDeep: { value: new Color() },
  uWaterShallow: { value: new Color() },
  uWaterFoam: { value: new Color() },
  uWaterSpecular: { value: 1 },
  uStarOpacity: { value: 0 },
  uWindowDay: { value: new Color() },
  uWindowGlow: { value: new Color(windowGlow) },
  uWindowLights: { value: 0 },
  uTwinkle: { value: 1 },
};

/** Numbers and colors that are applied to Three.js lights, fog and clouds. */
export interface AtmosphereState {
  sunColor: Color;
  sunIntensity: number;
  hemiSky: Color;
  hemiGround: Color;
  hemiIntensity: number;
  fogColor: Color;
  fogNear: number;
  fogFar: number;
  cloudColor: Color;
}

const cache = new Map<string, Color>();
const col = (hex: string) => {
  let c = cache.get(hex);
  if (!c) {
    c = new Color(hex);
    cache.set(hex, c);
  }
  return c;
};

const out: AtmosphereState = {
  sunColor: new Color(),
  sunIntensity: 1,
  hemiSky: new Color(),
  hemiGround: new Color(),
  hemiIntensity: 1,
  fogColor: new Color(),
  fogNear: 100,
  fogFar: 500,
  cloudColor: new Color(),
};

/** Last evaluated atmosphere, for consumers that run after the Atmosphere component. */
export const atmosphereState: Readonly<AtmosphereState> = out;

const sunDay = new Vector3(...celestial.sunDay).normalize();
const sunDusk = new Vector3(...celestial.sunDusk).normalize();
const sunNight = new Vector3(...celestial.sunNight).normalize();
const moonDir = new Vector3(...celestial.moon).normalize();

type ColorKey = {
  [K in keyof Palette]: Palette[K] extends string ? K : never;
}[keyof Palette];

function mixColor(target: Color, a: Palette, b: Palette, key: ColorKey, t: number) {
  return target.lerpColors(col(a[key]), col(b[key]), t);
}

/**
 * Evaluates the day/dusk/night palette at `night` (0 to 1) and writes shared uniforms.
 * `orbit` (0 to 1) then takes the night sky out into space, and `rise` (0 to 1) on to the
 * open sky behind the portrait.
 */
export function updateAtmosphere(night: number, orbit = 0, rise = 0): AtmosphereState {
  const first = night < 0.5;
  const a = first ? palettes.day : palettes.dusk;
  const b = first ? palettes.dusk : palettes.night;
  const t = first ? night * 2 : (night - 0.5) * 2;
  const num = (k: keyof Palette) => (a[k] as number) + ((b[k] as number) - (a[k] as number)) * t;

  const s = shared;
  s.uNight.value = night;
  mixColor(s.uSkyTop.value, a, b, 'skyTop', t);
  mixColor(s.uSkyHorizon.value, a, b, 'skyHorizon', t);
  mixColor(s.uSunGlow.value, a, b, 'sunGlow', t);
  mixColor(s.uSunColor.value, a, b, 'sunColor', t);
  s.uSunIntensity.value = num('sunIntensity');
  mixColor(s.uHemiSky.value, a, b, 'hemiSky', t);
  s.uHemiIntensity.value = num('hemiIntensity');
  mixColor(s.uWaterDeep.value, a, b, 'waterDeep', t);
  mixColor(s.uWaterShallow.value, a, b, 'waterShallow', t);
  mixColor(s.uWaterFoam.value, a, b, 'waterFoam', t);
  s.uWaterSpecular.value = num('waterSpecular');
  s.uStarOpacity.value = num('starOpacity');
  s.uMoonOpacity.value = num('moonOpacity');
  mixColor(s.uWindowDay.value, a, b, 'windowColor', t);
  s.uWindowLights.value = num('windowLights');

  if (orbit > 0) {
    // a little of the night's blue comes back behind the portrait, so it stands out
    const deep = orbit * (1 - 0.75 * smoothstep(0.1, 0.85, rise));
    s.uSkyTop.value.lerp(col(space.skyTop), deep);
    s.uSkyHorizon.value.lerp(col(space.skyHorizon), deep);
    // the moon stays behind, the project sun takes its place
    s.uMoonOpacity.value *= Math.max(0, 1 - orbit * 1.8);
  }

  // Sun path: day -> dusk -> below the horizon. The moon becomes the key light at night.
  if (first) s.uSunDir.value.lerpVectors(sunDay, sunDusk, t).normalize();
  else s.uSunDir.value.lerpVectors(sunDusk, sunNight, t).normalize();
  const moonWeight = smoothstep(0.55, 0.9, night);
  s.uLightDir.value.lerpVectors(s.uSunDir.value, moonDir, moonWeight).normalize();

  out.sunColor.copy(s.uSunColor.value);
  out.sunIntensity = s.uSunIntensity.value;
  out.hemiSky.copy(s.uHemiSky.value);
  mixColor(out.hemiGround, a, b, 'hemiGround', t);
  out.hemiIntensity = s.uHemiIntensity.value;
  mixColor(out.fogColor, a, b, 'fogColor', t);
  out.fogNear = num('fogNear');
  out.fogFar = num('fogFar');
  mixColor(out.cloudColor, a, b, 'cloudColor', t);
  return out;
}

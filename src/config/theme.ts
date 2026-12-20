/**
 * Every visual tuning value lives here: palettes for day, dusk and night, lighting, fog,
 * scroll timeline breakpoints, the camera flight path, cloud layer and the portrait trail.
 * Colors are sRGB hex strings. Values between keyframes are interpolated at runtime.
 */

export type Vec3 = [number, number, number];

export interface Palette {
  skyTop: string;
  skyHorizon: string;
  /** Glow around the sun disc and on the horizon below it. */
  sunGlow: string;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  waterDeep: string;
  waterShallow: string;
  waterFoam: string;
  waterSpecular: number;
  cloudColor: string;
  /** Window glass color. Lerps to `windowGlow` as night falls. */
  windowColor: string;
  starOpacity: number;
  moonOpacity: number;
  /** 0 = windows dark, 1 = fully lit. */
  windowLights: number;
}

/** Three keyframes. The night ramp goes day (0) -> dusk (0.5) -> night (1). */
export const palettes: Record<'day' | 'dusk' | 'night', Palette> = {
  day: {
    skyTop: '#4e9fd6',
    skyHorizon: '#cfe9ef',
    sunGlow: '#fff1c9',
    sunColor: '#fff3dd',
    sunIntensity: 2.6,
    hemiSky: '#cfeaff',
    hemiGround: '#5b7f63',
    hemiIntensity: 1.35,
    fogColor: '#cfe6ec',
    fogNear: 170,
    fogFar: 560,
    waterDeep: '#1b6f93',
    waterShallow: '#3fc1c4',
    waterFoam: '#f2fbf9',
    waterSpecular: 0.25,
    cloudColor: '#ffffff',
    windowColor: '#2f4356',
    starOpacity: 0,
    moonOpacity: 0,
    windowLights: 0,
  },
  dusk: {
    skyTop: '#33407c',
    skyHorizon: '#f2a36e',
    sunGlow: '#ffb06a',
    sunColor: '#ff9d63',
    sunIntensity: 1.7,
    hemiSky: '#d79a8c',
    hemiGround: '#2c3552',
    hemiIntensity: 0.95,
    fogColor: '#c98a7e',
    fogNear: 150,
    fogFar: 520,
    waterDeep: '#253f73',
    waterShallow: '#c98476',
    waterFoam: '#ffd9c2',
    waterSpecular: 0.8,
    cloudColor: '#e9b3a6',
    windowColor: '#6b5244',
    starOpacity: 0.25,
    moonOpacity: 0.2,
    windowLights: 0.55,
  },
  night: {
    skyTop: '#040a1f',
    skyHorizon: '#18284f',
    sunGlow: '#2a3d74',
    sunColor: '#9fb6ff',
    sunIntensity: 0.75,
    hemiSky: '#3a4f8f',
    hemiGround: '#0a1024',
    hemiIntensity: 0.55,
    fogColor: '#18284f',
    fogNear: 140,
    fogFar: 620,
    waterDeep: '#06112e',
    waterShallow: '#1b3a6a',
    waterFoam: '#8fb0e6',
    waterSpecular: 0.6,
    cloudColor: '#4f6299',
    windowColor: '#ffbf66',
    starOpacity: 1,
    moonOpacity: 1,
    windowLights: 1,
  },
};

/** Directions point from the scene towards the light source. */
export const celestial = {
  sunDay: [0.45, 0.78, -0.42] as Vec3,
  sunDusk: [0.18, 0.06, -1] as Vec3,
  sunNight: [0.1, -0.35, -1] as Vec3,
  /** The moon takes over as key light at night. */
  moon: [-0.36, 0.42, -1] as Vec3,
  sunSize: 0.035,
  moonSize: 0.022,
};

/** Warm window glow at night. */
export const windowGlow = '#ffc56b';

/**
 * Scroll timeline. Progress runs from 0 (top of page) to 1 (portrait fully composed).
 * All values are fractions of the scroll before the portrait hold.
 */
export const timeline = {
  /** Height of the scroll track in viewport heights (acts 1 to 3), without the hold. */
  trackLength: 6,
  /**
   * Extra scroll after the portrait is composed, in viewport heights. The stage stays pinned
   * while the visitor keeps scrolling, so they stop on the portrait and try the liquid trail.
   */
  portraitHold: 1.5,
  holdEnd: 0.1,
  nightStart: 0.1,
  nightEnd: 0.5,
  /** Portrait (act 3) fades in over this range, starting as the camera leaves the clouds. */
  portraitStart: 0.72,
  portraitEnd: 0.88,
  /** Map title and hints fade out over this range. */
  chromeFadeStart: 0.1,
  chromeFadeEnd: 0.3,
};

/**
 * Camera flight. `at` is timeline progress. Positions and targets are interpolated with a
 * Catmull-Rom spline. The first key must equal the overview view.
 */
export const overviewView = {
  position: [0, 72, 106] as Vec3,
  target: [0, 0, -1] as Vec3,
};

export const cameraPath: { at: number; position: Vec3; target: Vec3 }[] = [
  { at: 0.1, position: overviewView.position, target: overviewView.target },
  // pull back and lift the gaze: sunset on the horizon, islands in the lower half
  { at: 0.28, position: [0, 62, 132], target: [0, 8, -40] },
  // night has fallen, windows lit, the camera starts to climb
  { at: 0.45, position: [0, 72, 150], target: [0, 18, -60] },
  // just under the cloud base
  { at: 0.58, position: [0, 118, 162], target: [0, 122, -60] },
  // inside the clouds
  { at: 0.68, position: [0, 166, 150], target: [0, 172, -80] },
  // breaking out above the cloud sea
  { at: 0.8, position: [0, 210, 135], target: [0, 222, -100] },
  { at: 1.0, position: [0, 228, 126], target: [0, 246, -120] },
];

export const camera = {
  fov: 40,
  near: 0.5,
  far: 3200,
  /** Gentle drag orbit in overview only, in radians around the overview angle. */
  orbitAzimuth: 0.28,
  orbitPolarUp: 0.1,
  orbitPolarDown: 0.08,
  /** Smooth time for focus transitions in seconds (camera-controls). */
  transitionSmoothTime: 0.75,
  /** How far the focused island shifts left to make room for the info card. */
  focusLateralShift: 0.17,
};

/** The phone map (portrait screens): camera framing and touch limits. */
export const phone = {
  overview: {
    /** Seen from the east, so the map's long axis runs down the screen. */
    azimuth: 90,
    elevation: 58,
    /** Free space in NDC units: title on top, navbar at the bottom. */
    margin: { side: 0.04, top: 0.2, bottom: 0.2 },
  },
  /** Island width as a multiple of its radius that fits the screen width when focused. */
  focusFill: 1.5,
  /** Screen space the focused island must stay clear of, in CSS px. */
  clear: { top: 72, nav: 62, peek: 228 },
  /** Milliseconds the expanded sheet takes to shrink before the camera flies on. */
  collapseMs: 280,
  /** Closest pinch zoom, as a share of the overview distance. */
  minZoom: 0.3,
};

export const clouds = {
  /** Bottom and top of the cloud layer. The navbar hides once the camera passes `bottom`. */
  bottom: 140,
  top: 192,
  opacity: 0.88,
  /** Puffs closer than this to the camera fade out instead of clipping through the lens. */
  fade: 26,
  /** Wide, thin layer seen from above in act 3. */
  sea: {
    count: 30,
    spread: [900, 640] as [number, number],
    centerZ: -250,
    segments: 9,
    volume: 96,
  },
  /** Dense bank sitting on the flight path, so the camera really passes through cloud. */
  bank: {
    count: 7,
    center: [0, 166, 140] as Vec3,
    spread: [170, 80] as [number, number],
    segments: 12,
    volume: 62,
  },
};

export const water = {
  size: 1400,
  segments: 120,
  waveHeight: 0.42,
  waveSpeed: 0.55,
  floorY: -8,
};

export const islandsStyle = {
  /** Landmarks are modelled at 1x and scaled up uniformly. */
  landmarkScale: 1.35,
  /** Trees per unit of island radius. */
  treeDensity: 1.7,
  /** Low-poly terrain colors from shoreline to peak. */
  sandWet: '#cdb47e',
  sand: '#ead7a4',
  grass: '#7fb36a',
  grassDark: '#5f9a58',
  rock: '#8d8f7d',
  peak: '#c3bfa4',
  underwater: '#b9a774',
  hoverEmissive: '#ffe1a8',
  hoverIntensity: 0.22,
  treeTrunk: '#7a5a3c',
  treeLeaf: '#4f9a58',
  treeLeafAlt: '#6fb35e',
  pine: '#3f7f57',
  rockProp: '#9a9a8a',
};

/** Liquid cursor trail reveal (act 3). */
export const trail = {
  /** Resolution of the trail buffer relative to the viewport. */
  resolutionScale: 0.35,
  /** Seconds for the trail to fall to ~37% (exponential decay time constant). */
  decay: 1.0,
  /** Brush radius as a fraction of the viewport height. */
  radius: 0.115,
  strength: 0.85,
  /** How much the trail diffuses each frame (0 to 1). */
  spread: 0.55,
  /** Threshold and softness used by the reveal mask. */
  threshold: 0.3,
  edge: 0.08,
  /** Liquid edge distortion. */
  noiseScale: 3.2,
  noiseAmount: 0.24,
  /** Portrait height as a fraction of the viewport height. */
  portraitHeight: 0.86,
  /** Vertical centre of the name, from the top of the viewport (0 to 1). */
  nameY: 0.27,
  /** How strongly the liquid bends the name behind it. */
  refraction: 0.0016,
  /** Color of the liquid sheen over the night sky. */
  sheen: '#cfe0ff',
};

/** UI palette shared with CSS custom properties (see styles/global.css). */
export const ui = {
  ink: '#0c1630',
  lamp: '#ffc56b',
  text: '#e9eef5',
};

/** Renderer limits. */
export const renderer = {
  maxDpr: 1.5,
};

/** Landmark materials (flat vertex colors). */
/** The hackathon crew on the Projects island. */
export const crewColors = {
  skin: ['#c68a62', '#a8714f', '#d9a27c'],
  hair: '#2a211c',
  shirts: ['#3f6fb0', '#d9534f', '#2f8f8a'],
  pants: '#2b3343',
  check: '#f4f1e6',
};

export const landmarkColors = {
  stone: '#e9e1cf',
  stoneDark: '#c9bfa8',
  column: '#f7f3ea',
  roof: '#4f5f86',
  roofWarm: '#b85c45',
  wallLight: '#eef1f4',
  wallWarm: '#d9774f',
  glassBlue: '#5f86b0',
  glassBlueLight: '#86a6c8',
  metal: '#8b95a5',
  metalDark: '#3a4252',
  dome: '#d9dee7',
  battery: '#4fb37a',
  batteryCap: '#d0d6de',
  mastRed: '#d9534f',
  mastWhite: '#f2f2f2',
  gold: '#e6b04a',
  wood: '#a0714a',
  crate: '#c1915c',
  crane: '#f2b134',
  serverRack: '#2b3343',
  books: ['#c0504d', '#3f6fb0', '#7fae4c', '#e9b949', '#7d5ba6', '#2f8f8a', '#d0703c'],
  pages: '#f4ecd8',
  copper: '#5f9e8b',
  signBoard: '#f7f8fa',
  ledGreen: '#59f0a5',
  ledCyan: '#5ad1ff',
  signalRed: '#ff5a4f',
};

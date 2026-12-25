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
 * Scroll story, in screens (viewport heights) scrolled from the top of the page. The camera
 * only ever goes up: map, clouds, project demos, then the portrait and name.
 */
export const timeline = {
  /** The map holds still until here. */
  mapEnd: 0.3,
  /** Map title and hints fade out over this range. */
  mapFade: [0.3, 0.95],
  /** Night falls over this range. */
  night: [0.35, 1.5],
  /** The planets come closer over this range, starting inside the clouds. */
  orbit: [2.15, 3.35],
  /** Shares of the way there (and then of the rise past them) where the carousel can be used. */
  orbitOpen: 0.74,
  orbitClose: 0.32,
  /** The camera leaves the demos behind and rises to the portrait. Before it, they hold. */
  rise: [4.15, 5],
  /** The portrait and name come in over this range. */
  portrait: [4.4, 4.95],
  /** End of the story: until here the portrait holds, so visitors can try the liquid trail. */
  end: 5.9,
};

/**
 * Camera flight. `at` is in screens, like the timeline. The camera stays on the middle line
 * of the map (x = 0): `y` is its height, `z` its distance and `pitch` how far it looks up, in
 * degrees. Heights and pitches only go up, and two equal keys in a row are a hold.
 */
export const overviewView = {
  position: [0, 72, 106] as Vec3,
  target: [0, 0, -1] as Vec3,
};

/** In front of the project planets, just above the clouds. */
export const orbitView = { y: 238, z: 26, pitch: 16 };

export const cameraPath: { at: number; y: number; z: number; pitch: number }[] = [
  // pull back and lift the gaze: sunset on the horizon, islands in the lower half
  { at: 0.95, y: 76, z: 130, pitch: -23 },
  // night has fallen, windows lit, the camera starts to climb
  { at: 1.5, y: 90, z: 152, pitch: -17 },
  // just under the cloud base
  { at: 1.98, y: 128, z: 160, pitch: 1 },
  // inside the clouds
  { at: 2.33, y: 168, z: 152, pitch: 11 },
  // breaking out above the cloud sea, the planets ahead
  { at: 2.68, y: 201, z: 122, pitch: 14 },
  { at: timeline.orbit[1], ...orbitView },
  { at: timeline.rise[0], ...orbitView },
  // past the planets and out to the shooting stars, where the portrait stands
  { at: timeline.rise[1], y: 350, z: 26, pitch: 32 },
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
  /** Seconds for night to fall on the flight up to the project demos. */
  demosSeconds: 1.9,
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
  /** Wide, thin layer the camera breaks out of. */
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

/** Liquid cursor trail reveal over the portrait. */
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

/** The night sky once the camera has left the clouds for the project planets. */
export const space = {
  skyTop: '#03060f',
  /** Same ink as the page below, so the stage runs into it without an edge. */
  skyHorizon: '#0c1630',
};

/**
 * The shooting stars around the portrait. They share one wide orbit time, so they follow each
 * other at an even distance and never catch up. Sizes are in world units at `distance`, where
 * the screen is 80 units high.
 */
export const shootingStars = {
  distance: 110,
  /** Seconds for one turn. */
  period: 20,
  /** Where the first star starts, in degrees. With reduced motion they stay there. */
  start: 178,
  /** Share of the half screen width an orbit reaches, and how far it leans into the depth. */
  reach: 0.86,
  depth: 45,
  /** Height of the orbits' middle, and their half height. */
  middle: -0.5,
  rise: 11,
  /** One orbit per star: lean to the side in degrees, and the color of its light. */
  orbits: [
    { lean: -8, color: '#8fb8ff' },
    { lean: 1, color: '#ffc56b' },
    { lean: 9, color: '#7fe0b0' },
  ],
  /** Length of the tail as a share of the turn, and its width at the head in px at 900 px. */
  tail: 0.2,
  tailWidth: 7,
  /** Height of the words. */
  word: 2.7,
  /** Small stars between here and the planets that stream past on the way up. */
  passing: 420,
};

/** The solar system of the project demos: sun, planets and the orbit they share. */
export const orbit = {
  /** Depth of the orbit in world units. Its width follows the screen. */
  depth: 20,
  /** Size of the windows beside the active one, relative to it. */
  sideScale: 0.58,
  /** How quickly the orbit settles on the chosen project (higher is snappier). */
  settle: 4.6,
  /** Planet radius as a share of the active window's height, and the sun relative to it. */
  planetSize: 0.25,
  sunSize: 0.95,
  /** How far the sun rises above the active planet, in planet radii. */
  sunRise: 0.56,
  sun: ['#ffc56b', '#ffb14e', '#ffd894'],
  route: '#ffc56b',
  /** Dots along the orbit. */
  dots: 130,
  /** Soft light from the camera's side, and the color of faces no light reaches. */
  fill: '#dfe6ff',
  shade: '#2a3560',
  tomato: {
    skin: ['#e8493c', '#d93b32', '#f05c47'],
    leaf: ['#4f9a58', '#6fb35e'],
    ring: '#ff9a4d',
    ringOff: '#5b3a4a',
  },
  /** The 3D logos: half their height in planet radii. They stand on their window. */
  logoSize: 0.74,
  /** Their size beside the front, and how fast they turn (radians per second). */
  logoAside: 0.62,
  logoTurn: 0.6,
  /** TwinKO's face, colors of its logo. */
  ko: { face: '#f4f1ea', edge: '#1b1b1f', ink: '#161616', cheek: '#edb9ae' },
  /** GNOME's foot, with the lights of the session tracker around it. */
  gnome: {
    foot: '#4a86cf',
    /** The session lights: working, done, needs you. */
    lights: ['#ffb02e', '#2ec27e', '#ff4d43'],
  },
  /** Casement's dachshund, colors of the dog on its website. `size` is relative to the logos. */
  dachshund: {
    size: 0.86,
    coat: ['#b95a28', '#ab5021', '#c4642f'],
    tan: ['#f0a75a', '#e89b4c'],
    ear: ['#7a3515', '#6e2e11'],
    ink: '#1d0d05',
    collar: '#c9f04b',
  },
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

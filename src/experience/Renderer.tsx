import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { SRGBColorSpace, type Camera, type Object3D, type Scene, type WebGLRenderer } from 'three';
import { isDebug } from '../lib/device';
import { useApp } from '../lib/store';
import { tl } from '../lib/timeline';
import { NEAR_LAYER, starsLive } from './comets/live';
import { PortraitPass } from './portrait/PortraitPass';

// Relative to the page, so the site also works under a sub-path (GitHub Pages).
const PORTRAITS = ['portrait/portrait-a.webp', 'portrait/portrait-b.webp'];

declare global {
  interface Window {
    __perf?: { fps: number; calls: number; triangles: number; frames: number; strokes: number };
  }
}

/**
 * Draws the whole scene once behind the loader, hidden and off-screen objects included, so
 * every geometry and texture is on the graphics card before the flight. Otherwise the first
 * frame with the planets in it would stutter.
 */
function drawEverything(gl: WebGLRenderer, scene: Scene, camera: Camera) {
  const hidden: Object3D[] = [];
  const culled: Object3D[] = [];
  scene.traverse((o) => {
    if (!o.visible) hidden.push(o);
    if (o.frustumCulled) culled.push(o);
  });
  for (const o of hidden) o.visible = true;
  for (const o of culled) o.frustumCulled = false;
  gl.render(scene, camera);
  camera.layers.set(NEAR_LAYER);
  gl.render(scene, camera);
  camera.layers.set(0);
  for (const o of hidden) o.visible = false;
  for (const o of culled) o.frustumCulled = true;
}

/**
 * Owns the render loop (priority 1 replaces R3F's default render): the world first, then the
 * portrait pass on top in the same context, then the shooting stars nearer than the portrait. Also warms up shaders before the loader lifts.
 */
export function Renderer() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const dpr = useThree((s) => s.viewport.dpr);
  const reduced = useApp((s) => s.reducedMotion);
  const setSceneReady = useApp((s) => s.setSceneReady);

  const [texA, texB] = useTexture(PORTRAITS, (textures) => {
    for (const t of textures) {
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 4;
    }
  });
  const pass = useMemo(() => new PortraitPass(texA, texB), [texA, texB]);
  // attach in the effect (not the constructor) so React StrictMode's mount, unmount, mount
  // in development re-attaches the listeners; three.js re-creates freed GPU resources
  useEffect(() => {
    pass.attach(gl.domElement);
    return () => pass.dispose();
  }, [pass, gl]);
  useEffect(() => pass.setSize(size.width, size.height, dpr), [pass, size, dpr]);

  // Warm-up: wait for the display font, compile every program, then draw a couple of frames.
  useEffect(() => {
    let alive = true;
    gl.info.autoReset = false;
    (async () => {
      try {
        await document.fonts.load('900 100px "Big Shoulders Display"');
      } catch {
        /* the fallback font is fine */
      }
      if (!alive) return;
      pass.drawName();
      await gl.compileAsync(scene, camera);
      await pass.compile(gl);
      if (!alive) return;
      drawEverything(gl, scene, camera);
      pass.warmUp(gl);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (alive) setSceneReady();
        }),
      );
    })();
    return () => {
      alive = false;
    };
  }, [gl, scene, camera, pass, setSceneReady]);

  const stats = useRef({ frames: 0, acc: 0, el: null as HTMLElement | null, debug: isDebug() });
  const wasVisible = useRef(false);

  useFrame((_, dt) => {
    gl.info.reset();
    gl.autoClear = true;
    gl.render(scene, camera);

    const o = tl.portrait;
    if (o > 0.001) {
      pass.update(gl, dt, o, reduced);
      gl.autoClear = false;
      gl.clearDepth();
      pass.render(gl);
      gl.autoClear = true;
      wasVisible.current = true;
    } else if (wasVisible.current) {
      pass.reset();
      wasVisible.current = false;
    }

    // the shooting stars on the near half of their orbit pass in front of the portrait
    if (starsLive.root) {
      gl.autoClear = false;
      gl.clearDepth();
      camera.layers.set(NEAR_LAYER);
      gl.render(starsLive.root, camera);
      camera.layers.set(0);
      gl.autoClear = true;
    }

    const s = stats.current;
    s.frames++;
    s.acc += dt;
    if (s.acc >= 0.5) {
      const fps = s.frames / s.acc;
      window.__perf = {
        fps,
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        frames: (window.__perf?.frames ?? 0) + s.frames,
        strokes: pass.strokes,
      };
      if (s.debug) {
        s.el ??= document.getElementById('debug');
        if (s.el)
          s.el.textContent = `${fps.toFixed(0)} fps\n${gl.info.render.calls} calls\n${(gl.info.render.triangles / 1000).toFixed(1)}k tris\ndpr ${gl.getPixelRatio()}`;
      }
      s.frames = 0;
      s.acc = 0;
    }
  }, 1);

  return null;
}

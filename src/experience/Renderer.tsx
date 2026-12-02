import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { isDebug } from '../lib/device';
import { useApp } from '../lib/store';

declare global {
  interface Window {
    __perf?: { fps: number; calls: number; triangles: number; frames: number };
  }
}

/** Owns the render loop (priority 1) and warms up shaders before the loader lifts. */
export function Renderer() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const setSceneReady = useApp((s) => s.setSceneReady);

  useEffect(() => {
    let alive = true;
    gl.info.autoReset = false;
    (async () => {
      await gl.compileAsync(scene, camera);
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (alive) setSceneReady();
        }),
      );
    })();
    return () => {
      alive = false;
    };
  }, [gl, scene, camera, setSceneReady]);

  const stats = useRef({ frames: 0, acc: 0, el: null as HTMLElement | null, debug: isDebug() });

  useFrame((_, dt) => {
    gl.info.reset();
    gl.render(scene, camera);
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
      };
      if (s.debug) {
        s.el ??= document.getElementById('debug');
        if (s.el) s.el.textContent = `${fps.toFixed(0)} fps\n${gl.info.render.calls} calls`;
      }
      s.frames = 0;
      s.acc = 0;
    }
  }, 1);

  return null;
}

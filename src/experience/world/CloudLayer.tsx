import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Cloud, Clouds } from '@react-three/drei';
import { Group, MeshBasicMaterial, type Material } from 'three';
import { clouds as C } from '../../config/theme';
import { mulberry32 } from '../../lib/random';
import { atmosphereState } from './atmosphere';

const CLOUD_TEXTURE = 'textures/cloud.png';

/**
 * The layer the camera climbs through in act 2. A modest number of instanced billboard
 * puffs (drei Clouds, one draw call) spread above the archipelago. Unlit, tinted by the
 * palette, so moonlit clouds stay lighter than the night sky.
 */
export function CloudLayer() {
  const group = useRef<Group>(null);
  const material = useRef<Material | null>(null);

  const puffs = useMemo(() => {
    const rand = mulberry32(4242);
    const layerY = () => C.bottom + 10 + rand() * (C.top - C.bottom - 20);
    const sea = Array.from({ length: C.sea.count }, () => ({
      position: [
        (rand() - 0.5) * C.sea.spread[0],
        layerY(),
        C.sea.centerZ + (rand() - 0.5) * C.sea.spread[1],
      ] as [number, number, number],
      bounds: [90 + rand() * 60, 5 + rand() * 5, 60 + rand() * 50] as [number, number, number],
      segments: C.sea.segments,
      volume: C.sea.volume,
    }));
    const bank = Array.from({ length: C.bank.count }, () => ({
      position: [
        C.bank.center[0] + (rand() - 0.5) * C.bank.spread[0],
        C.bank.center[1] + (rand() - 0.5) * 30,
        C.bank.center[2] + (rand() - 0.5) * C.bank.spread[1],
      ] as [number, number, number],
      bounds: [40 + rand() * 30, 10 + rand() * 6, 30 + rand() * 20] as [number, number, number],
      segments: C.bank.segments,
      volume: C.bank.volume,
    }));
    return [...sea, ...bank].map((p, i) => ({ ...p, key: i, seed: i + 1 }));
  }, []);
  const limit = C.sea.count * C.sea.segments + C.bank.count * C.bank.segments;

  useFrame(() => {
    if (!material.current) {
      group.current?.traverse((o) => {
        const m = (o as unknown as { material?: Material }).material;
        if (m && !material.current) material.current = m;
      });
    }
    const m = material.current as MeshBasicMaterial | null;
    if (m?.color) m.color.copy(atmosphereState.cloudColor);
  });

  return (
    <group ref={group}>
      <Clouds material={MeshBasicMaterial} texture={CLOUD_TEXTURE} limit={limit}>
        {puffs.map((p) => (
          <Cloud
            key={p.key}
            seed={p.seed}
            position={p.position}
            bounds={p.bounds}
            segments={p.segments}
            volume={p.volume}
            smallestVolume={0.45}
            concentrate="inside"
            growth={3}
            speed={0.04}
            opacity={C.opacity}
            fade={C.fade}
            color="#ffffff"
          />
        ))}
      </Clouds>
    </group>
  );
}

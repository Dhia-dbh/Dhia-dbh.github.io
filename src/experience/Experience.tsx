import { useEffect } from 'react';
import { useApp } from '../lib/store';

/** Phase 1 placeholder. The 3D experience lands in the next phase. */
export default function Experience() {
  const setSceneReady = useApp((s) => s.setSceneReady);
  useEffect(() => setSceneReady(), [setSceneReady]);
  return <main className="stage" />;
}

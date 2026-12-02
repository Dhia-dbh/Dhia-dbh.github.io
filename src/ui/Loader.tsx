import { useEffect, useState } from 'react';
import { loaderPhrases } from '../content/site';
import { useApp } from '../lib/store';

const MIN_DISPLAY_MS = 1500;
const PHRASE_MS = 1300;
const FADE_OUT_MS = 700;

/**
 * Full-screen loader. Stays up until the 3D scene reports ready (assets loaded, shaders
 * compiled, first frames drawn) and at least MIN_DISPLAY_MS have passed.
 */
export function Loader() {
  const ready = useApp((s) => s.sceneReady);
  const [minElapsed, setMinElapsed] = useState(false);
  const [phrase, setPhrase] = useState(0);
  const [gone, setGone] = useState(false);
  const done = ready && minElapsed;

  useEffect(() => {
    const t = window.setTimeout(() => setMinElapsed(true), MIN_DISPLAY_MS);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (done) return;
    const t = window.setInterval(() => setPhrase((p) => (p + 1) % loaderPhrases.length), PHRASE_MS);
    return () => window.clearInterval(t);
  }, [done]);

  useEffect(() => {
    if (!done) return;
    document.documentElement.classList.remove('is-loading');
    const t = window.setTimeout(() => setGone(true), FADE_OUT_MS);
    return () => window.clearTimeout(t);
  }, [done]);

  useEffect(() => {
    document.documentElement.classList.add('is-loading');
  }, []);

  if (gone) return null;

  return (
    <div className={`loader${done ? ' loader--done' : ''}`} role="status" aria-live="polite">
      <p className="loader__name">Dhia Ben Hamouda</p>
      <p key={phrase} className="loader__phrase">
        {loaderPhrases[phrase]}
      </p>
      <span className="sr-only">{done ? 'Loaded' : 'Loading the island map'}</span>
    </div>
  );
}

import { profile } from '../content/site';

/** Corner texts around the portrait, faded in by the scroll timeline. */
export function PortraitChrome() {
  return (
    <>
      <div className="stage__foot" data-fade="portrait" />
      <p className="corner corner--left" data-fade="portrait">
        <strong>{profile.focus}</strong>
        {profile.tagline}
      </p>
      <p className="corner corner--right" data-fade="portrait">
        {profile.status}
      </p>
      {/* the shooting stars carry these words, drawn in 3D */}
      <p className="sr-only">{profile.steps.join(', ')}</p>
    </>
  );
}

import { profile } from '../content/site';

/** Act 3 corner text around the portrait, faded in by the scroll timeline. */
export function PortraitChrome() {
  return (
    <>
      <p className="corner corner--left" data-fade="portrait">
        <strong>{profile.focus}</strong>
        {profile.tagline}
      </p>
      <p className="corner corner--right" data-fade="portrait">
        {profile.status}
      </p>
    </>
  );
}

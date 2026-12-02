import { profile } from '../content/site';

/** Act 1 overlay text. Fades out as night falls (driven by the scroll timeline). */
export function MapChrome() {
  return (
    <>
      <p className="map-title" data-fade="map" aria-hidden="true">
        <span className="map-title__name">{profile.name}</span>
        <span className="map-title__role">
          {profile.role}, {profile.focus}
        </span>
      </p>
      <p className="map-hint" data-fade="map">
        Drag to look around. Click an island to open it. Scroll to let night fall.
      </p>
    </>
  );
}

import { profile } from '../content/site';

/** Act 1 overlay text. Fades out as night falls (driven by the scroll timeline). */
export function MapChrome({ phone = false }: { phone?: boolean }) {
  return (
    <>
      <p className="map-title" data-fade="map" aria-hidden="true">
        <span className="map-title__name">{profile.name}</span>
        <span className="map-title__role">
          {profile.role}, {profile.focus}
        </span>
      </p>
      {phone ? (
        <p className="map-hint">Tap an island or the menu below. Pinch to zoom.</p>
      ) : (
        <p className="map-hint" data-fade="map">
          Drag to look around. <br />
          Scroll to let night fall.
        </p>
      )}
    </>
  );
}

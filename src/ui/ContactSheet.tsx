import { profile } from '../content/site';
import { ContactForm } from './ContactForm';
import { IconDownload, IconMail } from './icons';

/** Phone map: about and contact in a bottom sheet, the phone's version of the last page. */
export function ContactSheet({ onClose }: { onClose: () => void }) {
  return (
    <section className="card card--contact" aria-labelledby="contact-sheet-title">
      <div className="contact-sheet__head">
        <img
          className="contact-sheet__portrait"
          src="portrait/graduation-face.webp"
          alt={`${profile.name} at graduation`}
          width={360}
          height={360}
          decoding="async"
        />
        <div>
          <h2 id="contact-sheet-title" className="card__title">
            {profile.name}
          </h2>
          <p className="card__org">
            {profile.role}, {profile.focus}
          </p>
        </div>
      </div>
      <p className="card__summary">{profile.summary}</p>
      <p className="contact-sheet__status">{profile.status}</p>

      <a className="contact__email" href={`mailto:${profile.email}`}>
        <IconMail size={18} />
        {profile.email}
      </a>
      <a
        className="btn btn--primary contact-sheet__cv"
        href={profile.links.cv}
        download="BenHamouda_Dhia-CV.pdf"
      >
        <IconDownload size={16} />
        Download CV (PDF)
      </a>

      <h3 className="card__block-head contact-sheet__form-title">Send me a message</h3>
      <ContactForm />

      <p className="card__note">
        Prefer to read everything on one page? <a href="?lite">Open the list view</a>.
      </p>

      <div className="card__actions">
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Back to map
        </button>
      </div>
    </section>
  );
}

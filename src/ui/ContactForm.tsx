import { useState, type FormEvent } from 'react';
import { profile } from '../content/site';

type Status = 'idle' | 'sending' | 'sent' | 'error';

/**
 * Message form. GitHub Pages has no server, so the message goes through FormSubmit, which
 * emails it to `profile.email` with the visitor's address as reply-to. No API key lives in
 * the page. The hidden `_honey` field catches bots that fill in every input.
 */
export function ContactForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [replyTo, setReplyTo] = useState('');

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (data.get('_honey')) return;
    const email = String(data.get('email'));
    setStatus('sending');
    try {
      const res = await fetch(profile.contactEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email,
          _replyto: email,
          _subject: `Portfolio: ${String(data.get('subject'))}`,
          message: String(data.get('message')),
          _template: 'table',
          _captcha: 'false',
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { success?: string | boolean };
      if (!res.ok || String(json.success) !== 'true') throw new Error('not sent');
      setReplyTo(email);
      setStatus('sent');
      form.reset();
    } catch {
      setStatus('error');
    }
  };

  if (status === 'sent') {
    return (
      <div className="form__done" role="status">
        <p className="form__done-title">Message sent</p>
        <p>Thanks for writing. I'll reply to {replyTo}.</p>
        <button type="button" className="btn" onClick={() => setStatus('idle')}>
          Write another message
        </button>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <label className="form__field">
        <span>Your email</span>
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label className="form__field">
        <span>Subject</span>
        <input name="subject" type="text" maxLength={120} required />
      </label>
      <label className="form__field">
        <span>Message</span>
        <textarea name="message" rows={6} maxLength={5000} required data-lenis-prevent />
      </label>
      <input
        className="form__honey"
        name="_honey"
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />
      <div className="form__foot">
        <button type="submit" className="btn btn--primary" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : 'Send message'}
        </button>
        {status === 'error' && (
          <p className="form__error" role="alert">
            The message didn't go through. Try again, or email me at{' '}
            <a href={`mailto:${profile.email}`}>{profile.email}</a>.
          </p>
        )}
      </div>
    </form>
  );
}

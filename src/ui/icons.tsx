import type { ReactNode } from 'react';

/** Inline icons. Brand marks: GitHub Octicons (MIT) and Simple Icons LinkedIn (CC0). */

interface IconProps {
  size?: number;
  className?: string;
}

function Stroke({ size = 16, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function IconExternal({ size = 12, className = 'icon-ext' }: IconProps) {
  return (
    <Stroke size={size} className={className}>
      <path d="M6 3.5h6.5V10M12.5 3.5 4 12" />
    </Stroke>
  );
}

export function IconDownload(p: IconProps) {
  return (
    <Stroke {...p}>
      <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" />
    </Stroke>
  );
}

export function IconMail(p: IconProps) {
  return (
    <Stroke {...p}>
      <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
      <path d="m2.5 4.5 5.5 4.25 5.5-4.25" />
    </Stroke>
  );
}

export function IconMonitor(p: IconProps) {
  return (
    <Stroke {...p}>
      <rect x="2" y="2.5" width="12" height="8" rx="1" />
      <path d="M5.5 13.5h5M8 10.5v3" />
    </Stroke>
  );
}

export function IconChevron({ dir, size = 16 }: IconProps & { dir: 'left' | 'right' }) {
  return (
    <Stroke size={size}>
      <path d={dir === 'left' ? 'M10 3 5 8l5 5' : 'M6 3l5 5-5 5'} />
    </Stroke>
  );
}

export function IconPlay(p: IconProps) {
  return (
    <Stroke {...p}>
      <path d="M5 3.2v9.6L12.8 8 5 3.2Z" fill="currentColor" />
    </Stroke>
  );
}

export function IconPause(p: IconProps) {
  return (
    <Stroke {...p}>
      <path d="M5.5 3.5v9M10.5 3.5v9" strokeWidth="2.6" />
    </Stroke>
  );
}

export function IconGitHub({ size = 16, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
    </svg>
  );
}

export function IconLinkedIn({ size = 16, className }: IconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

/** Brand icon for a URL, if it has one. */
export function BrandIcon({ href, size = 16 }: { href: string; size?: number }) {
  if (href.includes('github.com')) return <IconGitHub size={size} />;
  if (/linkedin\.com|lnkd\.in/.test(href)) return <IconLinkedIn size={size} />;
  return null;
}

/**
 * Link to another site: opens in a new tab and always shows the external arrow, with a
 * spoken hint for screen readers.
 */
export function ExternalLink({
  href,
  className,
  label,
  children,
  title,
}: {
  href: string;
  className?: string;
  /** Accessible name when the visible content is only an icon. */
  label?: string;
  title?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label ? `${label} (opens in a new tab)` : undefined}
      title={title}
    >
      {children}
      <IconExternal />
      {!label && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  );
}

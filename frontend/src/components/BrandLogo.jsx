// Hackline logo: two offset rounded bars plus the Bricolage wordmark.
export default function BrandLogo({ variant = 'primary', decorative = false, className = '' }) {
  const compact = variant === 'mark';
  const dark = variant === 'dark';
  return <span
    className={`hh-logo ${compact ? 'hh-logo-mark' : 'hh-logo-lockup'} ${dark ? 'hh-logo-on-dark' : ''} ${className}`}
    role={decorative ? undefined : 'img'}
    aria-label={decorative ? undefined : 'Hackline'}
    aria-hidden={decorative || undefined}
  >
    <svg className="hh-logo-symbol" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="2" y="5" width="13" height="5" rx="2.5" fill="currentColor" />
      <rect className="hh-logo-accent" x="9" y="14" width="13" height="5" rx="2.5" fill="currentColor" />
    </svg>
    {!compact && <span className="hh-logo-wordmark">Hackline</span>}
  </span>;
}

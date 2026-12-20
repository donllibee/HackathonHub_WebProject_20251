import primary from '../assets/brand/logo-primary.svg';
import dark from '../assets/brand/logo-dark.svg';
import mark from '../assets/brand/brand-mark.svg';

const variants = { primary, dark, mark };

// Canvas clear space is part of each approved SVG. Never crop or recolor it.
export default function BrandLogo({ variant = 'primary', decorative = false, className = '' }) {
  const compact = variant === 'mark';
  return <img src={variants[variant] || primary} alt={decorative ? '' : 'HackathonHub'} aria-hidden={decorative || undefined}
    width={compact ? 96 : 480} height={compact ? 96 : 112}
    className={`hh-logo ${compact ? 'hh-logo-mark' : 'hh-logo-lockup'} ${className}`} />;
}

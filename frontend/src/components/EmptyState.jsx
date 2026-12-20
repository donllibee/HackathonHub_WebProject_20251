import { Link } from 'react-router-dom';
import artwork from '../assets/brand/connected-nodes.svg';

// Empty list placeholder with optional call to action.
export default function EmptyState({ title, hint, to, cta, artwork: showArtwork = false, className = '' }) {
  return (
    <div className={`hh-card hh-empty rounded-xl border border-slate-200 bg-white p-6 text-center ${className}`}>
      {showArtwork && <img src={artwork} alt="" aria-hidden="true" width={640} height={320} loading="lazy" className="mx-auto mb-4 h-auto w-28 max-w-full" />}
      <p className="hh-empty-title font-semibold">{title}</p>
      {hint && <p className="mt-2 text-sm text-slate-600">{hint}</p>}
      {to && cta && <Link to={to} className="mt-4 inline-block font-medium text-indigo-700 underline">{cta}</Link>}
    </div>
  );
}

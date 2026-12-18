import { Link } from 'react-router-dom';

// Empty list placeholder with optional call to action.
export default function EmptyState({ title, hint, to, cta, className = '' }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-6 text-center ${className}`}>
      <p className="font-semibold">{title}</p>
      {hint && <p className="mt-2 text-sm text-slate-600">{hint}</p>}
      {to && cta && <Link to={to} className="mt-4 inline-block font-medium text-indigo-700 underline">{cta}</Link>}
    </div>
  );
}

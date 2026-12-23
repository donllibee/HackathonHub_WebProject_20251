// Presentation only: callers retain their domain labels, palettes and fallbacks.
export default function Badge({ children, className = '' }) {
  return <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${className}`}>{children}</span>;
}

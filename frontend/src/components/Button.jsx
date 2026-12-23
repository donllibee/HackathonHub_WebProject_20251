const variants = {
  primary: 'bg-hh-brand text-white hover:bg-hh-deep disabled:cursor-wait',
  secondary: 'border border-slate-400 text-slate-700 hover:bg-slate-100 disabled:cursor-wait',
  danger: 'bg-red-700 text-white hover:bg-red-800 disabled:cursor-wait',
  dangerOutline: 'border border-red-200 text-red-700 hover:border-red-300 hover:bg-red-50',
  dangerGhost: 'text-red-700 hover:bg-red-50 hover:text-red-800',
  ghost: 'text-slate-700 hover:bg-slate-100',
  text: 'text-indigo-700 no-underline hover:text-indigo-800',
};

export function buttonClassName(variant = 'primary', density = 'standard') {
  const spacing = { compact: 'min-h-[var(--hh-control-compact)] px-3 py-2', standard: 'min-h-[var(--hh-component-button-minHeight)] px-4 py-2.5', comfortable: 'min-h-[var(--hh-control-standard)] px-5 py-3' };
  return `hh-button hh-motion inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold text-center disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${spacing[density] || spacing.standard} ${variants[variant] || variants.primary}`;
}

export default function Button({ variant = 'primary', density = 'standard', busy, disabled, children, className = '', type = 'button', ...props }) {
  return (
    <button type={type} disabled={busy || disabled} aria-busy={busy || undefined} className={`${buttonClassName(variant, density)} ${className}`} {...props}>
      {busy ? 'Đang xử lý…' : children}
    </button>
  );
}

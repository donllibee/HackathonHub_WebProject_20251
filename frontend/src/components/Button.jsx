const variants = {
  primary: 'rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60',
  secondary: 'rounded-lg border border-slate-400 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-wait disabled:opacity-60',
  danger: 'rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800 disabled:cursor-wait disabled:opacity-60',
  ghost: 'rounded-lg px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60',
  text: 'rounded font-medium text-indigo-700 underline underline-offset-4 hover:text-indigo-800 disabled:opacity-50',
};

export function buttonClassName(variant = 'primary') {
  return `inline-flex min-h-11 items-center justify-center gap-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 ${variants[variant] || variants.primary}`;
}

export default function Button({ variant = 'primary', busy, disabled, children, className = '', type = 'button', ...props }) {
  return (
    <button type={type} disabled={busy || disabled} aria-busy={busy || undefined} className={`${buttonClassName(variant)} ${className}`} {...props}>
      {busy ? 'Đang xử lý…' : children}
    </button>
  );
}

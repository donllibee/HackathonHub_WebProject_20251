// Shared styled input/select/textarea control for forms.
// Wraps the raw element so labels stay simple: <label>Tên <Input name="x" /></label>
export default function Input({ as: Tag = 'input', density = 'comfortable', className = '', ...props }) {
  const spacing = { compact: 'min-h-[var(--hh-control-compact)] px-3 py-2', standard: 'min-h-[var(--hh-control-standard)] px-3 py-2.5', comfortable: 'min-h-[var(--hh-control-comfortable)] p-3' };
  return <Tag className={`hh-input hh-motion mt-2 w-full min-w-0 rounded-lg border border-slate-400 text-base leading-6 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60 ${spacing[density] || spacing.comfortable} ${className}`} {...props} />;
}

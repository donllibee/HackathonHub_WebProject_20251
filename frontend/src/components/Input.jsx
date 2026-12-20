// Shared styled input/select/textarea control for forms.
// Wraps the raw element so labels stay simple: <label>Tên <Input name="x" /></label>
export default function Input({ as: Tag = 'input', className = '', ...props }) {
  return <Tag className={`hh-input hh-motion mt-2 w-full min-w-0 rounded-lg border border-slate-400 p-3 ${className}`} {...props} />;
}

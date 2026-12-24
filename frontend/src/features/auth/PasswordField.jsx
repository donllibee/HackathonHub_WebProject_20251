import { useState } from 'react';
import Input from '../../components/Input.jsx';
export default function PasswordField({ id, label, error, descriptionId, ...props }) {
  const [visible, setVisible] = useState(false);
  return <div>
    <label htmlFor={id} className="text-sm font-semibold text-slate-800">{label}</label>
    <div className="relative">
      <Input density="comfortable" {...props} id={id} type={visible ? 'text' : 'password'} aria-invalid={Boolean(error)} aria-describedby={[descriptionId, error && `${id}-error`].filter(Boolean).join(' ') || undefined} className="pr-14 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700" />
      <button type="button" aria-label={`${visible ? 'Ẩn' : 'Hiện'} ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(v => !v)} className="absolute right-1 bottom-1 flex h-10 w-11 items-center justify-center rounded-lg text-indigo-700 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-700">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{visible && <path d="m3 3 18 18"/>}</svg>
      </button>
    </div>
    {error && <p id={`${id}-error`} className="mt-1 text-sm text-red-700">{error}</p>}
  </div>;
}

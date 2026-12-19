import { useEffect, useId, useRef, useState } from 'react';
import Button from '../../components/Button.jsx';
import HackathonForm from './HackathonForm.jsx';

export default function HackathonEditor({ item, onSaved, onCancel }) {
  const dialog = useRef(null);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    const padding = document.body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbar > 0) document.body.style.paddingRight = `${parseFloat(getComputedStyle(document.body).paddingRight) + scrollbar}px`;
    document.body.style.overflow = 'hidden';
    element.showModal();
    element.querySelector('input')?.focus();
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = padding;
      requestAnimationFrame(() => { if (previous?.isConnected) previous.focus(); });
    };
  }, []);
  return <dialog ref={dialog} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); if (!pending.current) onCancel(); }} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50">
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white p-5 sm:px-6"><h2 id={titleId} className="text-xl font-bold">{item?._id ? 'Sửa Hackathon' : 'Thêm Hackathon'}</h2><Button variant="ghost" disabled={busy} aria-label="Đóng biểu mẫu" onClick={() => { if (!pending.current) onCancel(); }}>Đóng</Button></header>
    <HackathonForm modal item={item?._id ? item : null} onBusyChange={value => { pending.current = value; setBusy(value); }} onCancel={onCancel} onSaved={onSaved} />
  </dialog>;
}

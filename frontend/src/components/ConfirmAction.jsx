import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Button from './Button.jsx';
import ErrorMessage from './ErrorMessage.jsx';
import { ManagementIcon } from './AdminManagementUI.jsx';
import { containDialogFocus } from './dialogFocus.js';

// Shared presentation from the bookmark confirmation; callers own the action.
export function ConfirmDialog({ dialogRef, cancelRef, titleId, descriptionId, title, description,
  confirmLabel, cancelLabel = 'Hủy', danger = true, icon = 'security', busy, error, onCancel, onConfirm }) {
  return <dialog ref={dialogRef} aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}
    aria-busy={busy || undefined} tabIndex={-1} onKeyDown={containDialogFocus}
    onCancel={event => { event.preventDefault(); onCancel(); }}
    className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xl backdrop:bg-slate-900/40">
    <header className="flex items-start gap-3">
      <span aria-hidden="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${danger ? 'bg-red-50 text-red-700' : 'bg-indigo-50 text-indigo-700'}`}><ManagementIcon name={icon} /></span>
      <h2 id={titleId} className="min-w-0 break-words pt-1.5 text-lg font-bold">{title}</h2>
    </header>
    <p id={descriptionId} className="break-words text-sm leading-6 text-slate-600">{description}</p>
    <ErrorMessage message={error} />
    <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
      <Button ref={cancelRef} variant="secondary" disabled={busy} onClick={onCancel}>{cancelLabel}</Button>
      <Button variant={danger ? 'danger' : 'primary'} busy={busy} onClick={onConfirm}>{confirmLabel}</Button>
    </footer>
  </dialog>;
}

// Mount per account/resource so an old confirmation cannot cross contexts.
export default function ConfirmAction({ children, title, description, confirmLabel, onConfirm,
  danger = true, icon, disabled, busy: externalBusy, ...buttonProps }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const dialog = useRef(null), cancel = useRef(null), trigger = useRef(null);
  const pending = useRef(false), mounted = useRef(false), id = useId();
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (!open) return;
    const element = dialog.current, button = trigger.current, overflow = document.body.style.overflow;
    element.showModal(); cancel.current?.focus(); document.body.style.overflow = 'hidden';
    return () => {
      element.close(); document.body.style.overflow = overflow;
      if (button?.isConnected) button.focus();
    };
  }, [open]);
  function dismiss() { if (!pending.current) setOpen(false); }
  async function submit() {
    if (!open || pending.current || disabled || externalBusy) return;
    pending.current = true; setBusy(true); setError('');
    try {
      const accepted = await onConfirm();
      if (mounted.current) {
        if (accepted === false) setError('Không thể hoàn tất thao tác. Vui lòng thử lại.');
        else setOpen(false);
      }
    } catch (e) {
      if (mounted.current) setError(e.response?.data?.message || e.message || 'Không thể hoàn tất thao tác. Vui lòng thử lại.');
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return <>
    <Button {...buttonProps} ref={trigger} disabled={disabled || open} busy={externalBusy}
      onClick={() => { setError(''); setOpen(true); }}>{children}</Button>
    {open && createPortal(<ConfirmDialog dialogRef={dialog} cancelRef={cancel}
      titleId={`${id}-title`} descriptionId={`${id}-description`} title={title} description={description}
      confirmLabel={confirmLabel} danger={danger} icon={icon} busy={busy} error={error}
      onCancel={dismiss} onConfirm={submit} />, document.body)}
  </>;
}

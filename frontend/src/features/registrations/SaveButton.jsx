import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useRegistrations } from './RegistrationsContext.jsx';
import Button from '../../components/Button.jsx';
import { containDialogFocus } from '../../components/dialogFocus.js';
import './bookmark.css';

// Shared bookmark interaction for Discovery, Detail and Saved Hackathons.
export default function SaveButton({ hackathonId, compact = false, disabled = false }) {
  const { user } = useAuth();
  const { savedIds, items, loading, owner, save, remove, isPending } = useRegistrations();
  const location = useLocation();
  const [confirmation, setConfirmation] = useState(null);
  const dialog = useRef(null), cancel = useRef(null), trigger = useRef(null);
  const current = useRef({ owner, hackathonId }); current.current = { owner, hackathonId };
  const existing = items.find(item => item.hackathonId === hackathonId);
  const saved = savedIds.has(hackathonId);
  const busy = isPending(hackathonId);
  const confirming = confirmation?.owner === owner && confirmation?.hackathonId === hackathonId;
  useEffect(() => {
    if (!confirming) return;
    const element = dialog.current, button = trigger.current;
    const overflow = document.body.style.overflow;
    element.showModal(); cancel.current?.focus(); document.body.style.overflow = 'hidden';
    return () => {
      element.close(); document.body.style.overflow = overflow;
      if (button?.isConnected) button.focus();
    };
  }, [confirming]);
  const icon = <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7"><path d="M6 4h12v17l-6-4-6 4z" /></svg>;
  if (!user) return <Link className="hh-bookmark" aria-label="Đăng nhập để lưu cuộc thi" to="/login" state={{ from: location.pathname + location.search }}>{icon}{!compact && 'Đăng nhập để lưu'}</Link>;
  async function toggle(confirmed = false) {
    if (disabled || loading || isPending(hackathonId)) return;
    if (existing && !confirmed && (existing.status === 'registered' || !existing.hackathon || existing.hackathon.archived)) {
      setConfirmation({ owner, hackathonId, item: existing }); return;
    }
    const startedOwner = owner, startedId = hackathonId;
    try {
      const accepted = existing ? await remove(existing._id) : await save(hackathonId);
      if (accepted && current.current.owner === startedOwner && current.current.hackathonId === startedId) setConfirmation(null);
    } catch {
      // Leave the modal's inert layer so the shared error toast is visible.
      if (current.current.owner === startedOwner && current.current.hackathonId === startedId) setConfirmation(null);
    }
  }
  return <>
    <button ref={trigger} type="button" aria-busy={busy || undefined} aria-pressed={saved}
      aria-label={saved ? 'Bỏ lưu cuộc thi' : 'Lưu cuộc thi'} title={saved ? 'Bỏ lưu' : 'Lưu cuộc thi'}
      className={`hh-bookmark ${saved ? 'is-saved' : ''}`} disabled={disabled || loading || busy} onClick={() => toggle()}>
      {icon}{!compact && (saved ? 'Đã lưu' : 'Lưu cuộc thi')}
    </button>
    {confirming && <dialog ref={dialog} aria-modal="true" aria-labelledby="unsave-title" aria-describedby="unsave-description"
      onKeyDown={containDialogFocus} onCancel={event => { event.preventDefault(); if (!isPending(hackathonId)) setConfirmation(null); }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-slate-900/40">
      <h2 id="unsave-title" className="text-lg font-bold">Bỏ lưu Hackathon?</h2>
      <p id="unsave-description">{confirmation.item.status === 'registered' ? 'Thao tác này xóa trạng thái Đã đăng ký bạn đã ghi nhận, không hủy đăng ký tại ban tổ chức.' : 'Cuộc thi không còn khả dụng để lưu lại.'} Không thể hoàn tác thao tác này.</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button ref={cancel} variant="secondary" disabled={busy} onClick={() => setConfirmation(null)}>Giữ lại</Button>
        <Button variant="danger" busy={busy} onClick={() => toggle(true)}>Bỏ lưu</Button>
      </div>
    </dialog>}
  </>;
}

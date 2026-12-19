import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Avatar from './Avatar.jsx';
export default function AccountDropdown({ user, logout, placement = 'bottom' }) {
  const [open, setOpen] = useState(false); const [pinned, setPinned] = useState(false);
  const container = useRef(null); const trigger = useRef(null); const panel = useRef(null); const id = useId(); const location = useLocation();
  const panelPosition = placement === 'right'
    ? 'absolute left-full bottom-0 z-50 w-64 max-w-[calc(100vw-5rem)] pl-3'
    : 'absolute right-0 top-full z-50 w-64 max-w-[calc(100vw-2rem)] pt-2';
  function close() { setOpen(false); setPinned(false); }
  useEffect(() => { close(); }, [location.pathname, location.search, location.hash]);
  useEffect(() => {
    const outside = event => { if (!container.current?.contains(event.target)) close(); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  return <div ref={container} className="relative" onPointerEnter={event => { if (event.pointerType === 'mouse' && window.matchMedia('(hover: hover)').matches) setOpen(true); }} onPointerLeave={() => { if (!pinned) setOpen(false); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }} onKeyDown={event => {
    if (event.key === 'Escape') { close(); trigger.current?.focus(); }
    if (event.key === 'ArrowDown' && event.target === trigger.current) { event.preventDefault(); setOpen(true); setPinned(true); requestAnimationFrame(() => panel.current?.querySelector('a')?.focus()); }
  }}>
    <button ref={trigger} type="button" aria-label="Menu tài khoản" aria-expanded={open} aria-controls={id} className="rounded-full p-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700" onClick={() => { if (pinned) close(); else { setPinned(true); setOpen(true); } }}><Avatar name={user.name} color={user.profile?.avatarColor} size="sm" /></button>
    <div id={id} ref={panel} hidden={!open} className={panelPosition}><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg shadow-slate-200/60"><div className="flex items-center gap-3 border-b border-slate-100 p-4"><Avatar name={user.name} color={user.profile?.avatarColor} size="sm" /><div className="min-w-0"><p className="break-words font-semibold text-slate-900">{user.name}</p><p className="mt-1 text-xs text-slate-500">{user.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}</p></div></div><div className="space-y-1 p-2"><Link className="block rounded-lg px-3 py-3 text-slate-700 hover:bg-indigo-50 focus-visible:outline-indigo-700" to="/profile" onClick={close}>{user.role === 'admin' ? 'Hồ sơ cá nhân' : 'Hồ sơ của tôi'}</Link><Link className="block rounded-lg px-3 py-3 text-slate-700 hover:bg-indigo-50 focus-visible:outline-indigo-700" to="/account/security" onClick={close}>Bảo mật tài khoản</Link></div><div className="border-t border-slate-100 p-2"><button type="button" className="w-full rounded-lg px-3 py-3 text-left text-red-700 hover:bg-red-50" onClick={() => { close(); logout(); }}>Đăng xuất</button></div></div></div>
  </div>;
}

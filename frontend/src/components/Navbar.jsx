import { useEffect, useId, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AccountDropdown from './AccountDropdown.jsx';
import BrandLogo from './BrandLogo.jsx';
import ThemeToggle from '../features/theme/ThemeToggle.jsx';
import { containDialogFocus } from './dialogFocus.js';

function NavIcon({ name }) {
  const props = {
    className: 'hh-icon-navigation shrink-0',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };
  switch (name) {
    case 'hackathons':
      return <svg {...props}><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" /><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" /><path d="M4 22h16" /><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" /><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" /><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" /></svg>;
    case 'teams':
      return <svg {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
    case 'tasks':
      return <svg {...props}><polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>;
    case 'saved':
      return <svg {...props}><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z" /></svg>;
    case 'schedule':
      return <svg {...props}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></svg>;
    case 'dashboard':
      return <svg {...props}><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></svg>;
    case 'admin':
      return <svg {...props}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></svg>;
    case 'login':
      return <svg {...props}><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" x2="3" y1="12" y2="12" /></svg>;
    default:
      return null;
  }
}

const userGroups = [
  { heading: 'HACKATHON', links: [['/', 'Khám phá', 'hackathons'], ['/my-hackathons', 'Đã lưu', 'saved']] },
  { heading: 'WORKSPACE', links: [['/teams', 'Đội thi', 'teams'], ['/my-tasks', 'Công việc', 'tasks'], ['/schedule', 'Lịch', 'schedule']] },
];

const railItemClass = ({ isActive }) =>
  `flex h-11 items-center gap-3 overflow-hidden rounded-xl px-2.5 text-sm font-medium motion-safe:transition-colors ${
    isActive
      ? 'bg-slate-100 text-slate-900 font-semibold'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

const mobileItemClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium motion-safe:transition-colors ${
    isActive
      ? 'bg-slate-100 text-slate-900 font-semibold'
      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
  }`;

export default function Navbar() {
  const { user, logout, sessionId } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerId = useId();
  const drawer = useRef(null);
  const drawerTrigger = useRef(null);
  const drawerClose = useRef(null);
  const location = useLocation();
  const groups = user?.role === 'admin' ? [{ links: [['/admin/dashboard', 'Tổng quan', 'dashboard'], ['/admin/hackathons', 'Quản lý Hackathon', 'admin'], ['/admin/users', 'Quản lý người dùng', 'teams']] }] : userGroups;
  const home = user?.role === 'admin' ? '/admin/dashboard' : '/';

  useEffect(() => { setMobileOpen(false); }, [location.pathname, location.search, location.hash]);
  useEffect(() => {
    if (!mobileOpen) return;
    const element = drawer.current;
    const trigger = drawerTrigger.current;
    const overflow = document.body.style.overflow;
    const desktop = window.matchMedia('(min-width: 768px)');
    if (desktop.matches) { setMobileOpen(false); return; }
    element.showModal();
    drawerClose.current?.focus();
    document.body.style.overflow = 'hidden';
    const onDesktop = event => { if (event.matches) setMobileOpen(false); };
    desktop.addEventListener('change', onDesktop);
    return () => {
      desktop.removeEventListener('change', onDesktop);
      element.close();
      document.body.style.overflow = overflow;
      if (trigger?.isConnected && trigger.getClientRects().length) trigger.focus();
    };
  }, [mobileOpen]);

  return (
    <>
      <aside
        aria-label="Thanh điều hướng bên trái"
        className="hh-navigation group fixed inset-y-0 left-0 z-40 hidden w-16 flex-col border-r border-hh-border bg-hh-panel motion-safe:transition-[width] motion-safe:duration-200 hover:w-60 focus-within:w-60 md:flex"
      >
        <div className="flex h-16 items-center border-b border-slate-200/70 px-3">
          <NavLink to={home} aria-label="Trang chủ Hackahub" className="flex min-h-11 min-w-0 items-center">
            <BrandLogo variant="mark" decorative className="hh-rail-mark w-10" />
            <BrandLogo decorative className="hh-rail-lockup w-48" />
          </NavLink>
        </div>

        <nav aria-label="Điều hướng chính" className={`flex flex-1 flex-col ${user?.role === 'admin' ? 'gap-1.5' : 'gap-6'} overflow-x-hidden overflow-y-auto px-3 py-4`}>
          {groups.map(({ heading, links }) => <div key={heading || 'admin'} className={heading ? 'space-y-1' : 'contents'}>
            {heading && <p className="mb-2 truncate px-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">{heading}</p>}
            {links.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end={to === '/'} title={user?.role === 'admin' ? label : undefined} className={railItemClass}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                <NavIcon name={icon} />
              </span>
              <span className="whitespace-nowrap opacity-0 motion-safe:transition-opacity motion-safe:duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                {label}
              </span>
            </NavLink>
          ))}</div>)}
        </nav>

        <div className="border-t border-slate-200/70 p-2.5">
          <ThemeToggle
            className="mb-1.5 flex h-11 w-full items-center gap-3 overflow-hidden rounded-xl px-2.5 text-sm font-medium text-slate-600 motion-safe:transition-colors hover:bg-slate-100 hover:text-slate-900"
            labelClassName="whitespace-nowrap opacity-0 motion-safe:transition-opacity motion-safe:duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
          />
          {user ? (
            <div className="flex items-center gap-2.5">
              <AccountDropdown key={`${user._id}:${sessionId.current}:rail`} user={user} logout={logout} placement="right" />
              <div className="pointer-events-none min-w-0 overflow-hidden opacity-0 motion-safe:transition-opacity motion-safe:duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                <p className="truncate text-xs text-slate-500">{user.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}</p>
              </div>
            </div>
          ) : (
            <NavLink to="/login" title="Đăng nhập" className={railItemClass}>
              <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                <NavIcon name="login" />
              </span>
              <span className="whitespace-nowrap opacity-0 motion-safe:transition-opacity motion-safe:duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                Đăng nhập
              </span>
            </NavLink>
          )}
        </div>
      </aside>

      <header className="sticky top-0 z-40 border-b border-hh-border bg-hh-panel md:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              ref={drawerTrigger}
              type="button"
              aria-label={mobileOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
              aria-expanded={mobileOpen}
              aria-controls={drawerId}
              onClick={() => setMobileOpen(open => !open)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {mobileOpen ? (
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                ) : (
                  <>
                    <line x1="4" y1="6" x2="20" y2="6" />
                    <line x1="4" y1="12" x2="20" y2="12" />
                    <line x1="4" y1="18" x2="20" y2="18" />
                  </>
                )}
              </svg>
            </button>
            <NavLink to={home} aria-label="Trang chủ Hackahub" className="flex min-h-11 min-w-0 items-center"><BrandLogo variant="mark" decorative className="w-10 min-[400px]:hidden" /><BrandLogo decorative className="hidden w-40 min-[400px]:block" /></NavLink>
          </div>
          <div className="flex items-center gap-1 text-sm font-medium">
            <ThemeToggle className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100" labelClassName="sr-only" />
            {user ? (
              <AccountDropdown key={`${user._id}:${sessionId.current}:mobile`} user={user} logout={logout} placement="bottom" />
            ) : (
              <NavLink to="/login" className="hh-link rounded-lg px-3 py-2 hover:bg-indigo-50">Đăng nhập</NavLink>
            )}
          </div>
        </div>
      </header>

      {mobileOpen && (
        <dialog
          ref={drawer}
          id={drawerId}
          aria-label="Menu điều hướng di động"
          className="hh-mobile-drawer"
          onKeyDown={containDialogFocus}
          onCancel={event => { event.preventDefault(); setMobileOpen(false); }}
          onClick={event => { if (event.target === event.currentTarget) setMobileOpen(false); }}
        >
          <nav
            aria-label="Menu điều hướng di động"
            className="hh-navigation relative flex h-full w-64 max-w-[80vw] flex-col border-r border-hh-border bg-hh-panel shadow-xl"
          >
            <div className="flex h-14 items-center justify-between gap-2 border-b border-slate-200 px-4">
              <NavLink to={home} aria-label="Trang chủ Hackahub" onClick={() => setMobileOpen(false)} className="flex min-h-11 items-center">
                <BrandLogo variant="mark" decorative className="w-10 min-[400px]:hidden" />
                <BrandLogo decorative className="hidden w-40 min-[400px]:block" />
              </NavLink>
              <button
                ref={drawerClose}
                type="button"
                aria-label="Đóng menu"
                onClick={() => setMobileOpen(false)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
            <div className={`flex flex-1 flex-col ${user?.role === 'admin' ? 'gap-1' : 'gap-6'} overflow-y-auto p-3`}>
              {groups.map(({ heading, links }) => <div key={heading || 'admin'} className={heading ? 'space-y-1' : 'contents'}>
                {heading && <p className="mb-2 px-3 text-[11px] font-medium uppercase tracking-wide text-slate-500">{heading}</p>}
                {links.map(([to, label, icon]) => (
                <NavLink key={to} to={to} end={to === '/'} className={mobileItemClass} onClick={() => setMobileOpen(false)}>
                  <NavIcon name={icon} />
                  <span>{label}</span>
                </NavLink>
              ))}</div>)}
            </div>
            <div className="border-t border-slate-200 p-3">
              <ThemeToggle className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-100" labelClassName="" />
            </div>
          </nav>
        </dialog>
      )}
    </>
  );
}

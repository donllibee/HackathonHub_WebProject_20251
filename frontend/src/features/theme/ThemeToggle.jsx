import { useEffect, useState } from 'react';
import { COLOR_MODE_EVENT, COLOR_MODE_STORAGE_KEY, applyColorMode, currentColorMode, normalizeColorMode, readStoredColorMode, systemColorMode } from './colorMode.js';

function SunIcon() {
  return <svg aria-hidden="true" className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></svg>;
}

function MoonIcon() {
  return <svg aria-hidden="true" className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" /></svg>;
}

export default function ThemeToggle({ className = '', labelClassName = '' }) {
  const [mode, setMode] = useState(() => currentColorMode());

  useEffect(() => {
    const sync = event => setMode(normalizeColorMode(event.detail) || currentColorMode());
    const onStorage = event => {
      if (event.key !== COLOR_MODE_STORAGE_KEY) return;
      const next = normalizeColorMode(event.newValue);
      if (next) setMode(applyColorMode(next, { persist: false }));
    };
    window.addEventListener(COLOR_MODE_EVENT, sync);
    window.addEventListener('storage', onStorage);
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onSystemChange = event => {
      if (!readStoredColorMode()) setMode(applyColorMode(event.matches ? 'dark' : 'light', { persist: false }));
    };
    media?.addEventListener?.('change', onSystemChange);
    return () => {
      window.removeEventListener(COLOR_MODE_EVENT, sync);
      window.removeEventListener('storage', onStorage);
      media?.removeEventListener?.('change', onSystemChange);
    };
  }, []);

  const dark = mode === 'dark';
  const action = dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';
  return (
    <button
      type="button"
      onClick={() => setMode(applyColorMode(dark ? 'light' : 'dark'))}
      aria-label={action}
      className={className}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
      <span className={labelClassName}>{dark ? 'Giao diện sáng' : 'Giao diện tối'}</span>
    </button>
  );
}

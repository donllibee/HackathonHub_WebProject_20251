// Shared color-mode helpers for the GitHub light/dark themes.
export const COLOR_MODE_STORAGE_KEY = 'hackahub-color-mode';
export const COLOR_MODE_EVENT = 'hackahub-color-mode-change';
const MODES = new Set(['light', 'dark']);

export function normalizeColorMode(value) {
  return MODES.has(value) ? value : null;
}

export function systemColorMode() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function readStoredColorMode() {
  try {
    return typeof localStorage !== 'undefined' ? normalizeColorMode(localStorage.getItem(COLOR_MODE_STORAGE_KEY)) : null;
  } catch {
    return null;
  }
}

export function currentColorMode() {
  if (typeof document === 'undefined') return 'light';
  return normalizeColorMode(document.documentElement.dataset.colorMode) || readStoredColorMode() || systemColorMode();
}

export function applyColorMode(mode, { persist = true } = {}) {
  const next = normalizeColorMode(mode) || 'light';
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.colorMode = next;
    document.documentElement.style.colorScheme = next;
  }
  if (persist) {
    try { localStorage.setItem(COLOR_MODE_STORAGE_KEY, next); } catch { /* storage can be unavailable */ }
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(COLOR_MODE_EVENT, { detail: next }));
  return next;
}

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';
import { safeAuthTarget } from '../features/auth/authValidation.js';
import { onboardingDestination } from '../features/profile/onboarding.js';

let server, Navbar, ProtectedRoute;
before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', plugins: [{
    name: 'navigation-test-auth', enforce: 'pre', transform(code, id) {
      if (!['Navbar', 'ProtectedRoute'].some(name => id.replaceAll('\\', '/').endsWith(`/components/${name}.jsx`))) return;
      return code.replace(/import \{ useAuth \} from '[^']+';/, 'const useAuth = () => globalThis.__navigationAuth;')
        .replace('useState(false)', 'useState(true)'); // Include the open mobile drawer in SSR.
    },
  }] });
  Navbar = (await server.ssrLoadModule('/src/components/Navbar.jsx')).default;
  ProtectedRoute = (await server.ssrLoadModule('/src/components/ProtectedRoute.jsx')).default;
});
after(async () => { await server?.close(); delete globalThis.__navigationAuth; });
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('UI3 protected feedback preserves loading, session retry and role guard boundaries', () => {
  const originalStorage = globalThis.sessionStorage;
  try {
    let stored = false;
    globalThis.sessionStorage = { getItem: () => stored ? 'test-session' : null };
    const view = auth => {
      globalThis.__navigationAuth = { refresh() {}, ...auth };
      return renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(ProtectedRoute, { role: 'admin' })));
    };
    assert.match(view({ loading: true }), /role="status"/);
    assert.equal(view({ user: null }), '');
    const denied = view({ user: { role: 'user' } });
    assert.match(denied, /403/);
    assert.match(denied, /role="alert"/);
    assert.match(denied, /href="\/"/);
    stored = true;
    const retry = view({ error: 'Session unavailable', user: { role: 'admin' } });
    assert.match(retry, /Session unavailable/);
    assert.match(retry, /<button/);
    assert.doesNotMatch(retry, /403/);
    assert.equal(view({ user: { role: 'admin' } }), ''); // Outlet with no child route.
  } finally { globalThis.sessionStorage = originalStorage; }
});
function render(role, path) {
  globalThis.__navigationAuth = { user: role ? { _id: 'test', name: 'Test', role } : null, logout() {}, sessionId: { current: 1 } };
  return renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(Navbar)));
}
test('NAV-T01/02/06/08 SSR desktop and open mobile drawer share ordered user links and groups', () => {
  for (const role of ['user', null]) {
    const html = render(role, '/');
    const navs = [...html.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/g)].map(match => match[1]);
    assert.equal(navs.length, 2);
    for (const nav of navs) {
      assert.deepEqual([...nav.matchAll(/<a\b(?=[^>]*class="[^"]*text-sm)[^>]*href="([^"]+)"/g)].map(match => match[1]), ['/', '/my-hackathons', '/teams', '/my-tasks', '/schedule']);
      assert.match(nav, /HACKATHON/); assert.match(nav, /WORKSPACE/);
      assert.match(nav, /Khám phá/); assert.doesNotMatch(nav, /Tổng quan|title=/);
    }
    assert.match(html, /aria-label="Trang chủ HackathonHub"[^>]*href="\/"/);
  }
});
test('NAV-T02/09 SSR active route is exact at root and nested for workspace; admin links preserved', () => {
  for (const path of ['/', '/teams/123', '/my-tasks', '/my-hackathons', '/schedule']) {
    const html = render('user', path);
    assert.equal((html.match(/<a\b(?=[^>]*class="[^"]*text-sm)[^>]*aria-current="page"/g) || []).length, 2);
  }
  const html = render('admin', '/admin/dashboard');
  assert.match(html, /Tổng quan/); assert.match(html, /Quản lý Hackathon/); assert.match(html, /Quản lý người dùng/);
  assert.doesNotMatch(html, /WORKSPACE|HACKATHON/);
  assert.match(html, /aria-label="Trang chủ HackathonHub"[^>]*href="\/admin\/dashboard"/);
});
test('NAV-T03/04 safe destination helpers preserve deep links and reject unsafe targets', () => {
  for (const target of [undefined, 'https://evil.test', '//evil.test', '/\\evil', '/bad\npath']) assert.equal(safeAuthTarget(target), '/');
  for (const target of ['/teams/123/board?x=1#task', '/schedule', '/my-hackathons?status=saved']) {
    assert.equal(safeAuthTarget(target), target); assert.equal(onboardingDestination(target), target);
  }
  assert.equal(safeAuthTarget(undefined, '/admin/dashboard'), '/admin/dashboard');
  assert.equal(onboardingDestination('/login'), '/');
});
test('NAV-T03/05/10 source contract keeps protected legacy redirect and role fallback', () => {
  const app = read('../App.jsx');
  assert.match(app, /path="dashboard" element=\{<Navigate to="\/" replace \/>\}/);
  assert.doesNotMatch(app, /import Dashboard/);
  assert.match(app, /<ProtectedRoute/); assert.match(app, /<OnboardingGuard/);
  assert.match(read('../features/auth/AuthForm.jsx'), /identity.role === 'admin' \? '\/admin\/dashboard' : '\/'/);
  assert.match(read('../features/auth/AuthForm.jsx'), /identity.onboardingCompleted === false \? '\/onboarding'/);
});

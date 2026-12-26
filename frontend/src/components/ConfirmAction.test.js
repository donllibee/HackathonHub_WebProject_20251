import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

let server, Action, Dialog, Security, Admin, active, fixture;
const saved = { document: globalThis.document, sessionStorage: globalThis.sessionStorage };
const hooks = globalThis.__confirmHooks = {
  useState(initial) {
    const runner = active, slot = runner.cursor++;
    if (!(slot in runner.slots)) runner.slots[slot] = typeof initial === 'function' ? initial() : initial;
    return [runner.slots[slot], value => { runner.slots[slot] = typeof value === 'function' ? value(runner.slots[slot]) : value; }];
  },
  useRef(initial) { const slot = active.cursor++; return active.slots[slot] ||= { current: initial }; },
  useId: () => 'confirmation',
  useEffect(effect, deps) {
    const runner = active, slot = runner.cursor++, previous = runner.slots[slot];
    if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) {
      runner.effects.push(() => { previous?.cleanup?.(); runner.slots[slot] = { deps, cleanup: effect() }; });
    }
  },
};
function nodes(tree) {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  if (!tree || typeof tree !== 'object') return [];
  if (tree.type?.name === 'ConfirmDialog') return nodes(tree.type(tree.props));
  return [tree, ...nodes(tree.props?.children)];
}
const find = (tree, predicate) => nodes(tree).find(predicate);
const button = (tree, label) => find(tree, node => node.props?.children === label && node.props.onClick);
const modal = runner => find(runner.tree, node => node.type === 'dialog');
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
class Runner {
  slots = []; cursor = 0; effects = [];
  constructor(component, props = {}) { this.component = component; this.props = props; }
  render() {
    active = this; this.cursor = 0; this.effects = [];
    this.tree = this.component(this.props);
    for (const node of nodes(this.tree)) if (node.props?.ref) node.props.ref.current = node.type === 'dialog' ? fixture.dialog : node.props.children === 'Hủy' ? fixture.cancel : fixture.trigger;
    for (const effect of this.effects) effect();
    return this.tree;
  }
  dispose() { for (const slot of this.slots) slot?.cleanup?.(); }
}
function reset() {
  fixture = globalThis.__confirmFixture = {
    dialog: { showModal() { fixture.open = true; }, close() { fixture.open = false; } },
    cancel: { focus() { fixture.focus = 'cancel'; } },
    trigger: { isConnected: true, focus() { fixture.focus = 'trigger'; } },
    auth: { sessionId: { current: 1 }, logout() { fixture.loggedOut = true; } },
    navigate(...args) { fixture.navigation = args; },
    logoutAll: async () => {}, archive: async () => {}, restore: async () => {},
    list: { data: { items: [{ _id: 'h', title: '<Hackathon>', archived: false }] } },
  };
  globalThis.document = { body: { style: { overflow: 'auto' } } };
  globalThis.sessionStorage = { getItem: () => 'same-token' };
}
before(async () => {
  server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), appType: 'custom', server: { middlewareMode: true, hmr: false },
    plugins: [{ name: 'confirmation-boundaries', enforce: 'pre', transform(code, id) {
      if (!['ConfirmAction', 'AccountSecurity', 'AdminHackathons'].some(name => id.replaceAll('\\', '/').endsWith(`/${name}.jsx`))) return;
      return code.replace(/import \{ ([^}]+) \} from 'react';/, 'const { $1 } = globalThis.__confirmHooks;')
        .replace(/import \{ createPortal \} from 'react-dom';/, 'const createPortal = child => child;')
        .replace(/import \{ useAuth \} from '[^']+';/, 'const useAuth = () => globalThis.__confirmFixture.auth;')
        .replace(/import \{ useNavigate \} from 'react-router-dom';/, 'const useNavigate = () => globalThis.__confirmFixture.navigate;')
        .replace(/import \{ changePassword, requestEmailChange, logoutAll \} from '[^']+';/, 'const logoutAll = (...args) => globalThis.__confirmFixture.logoutAll(...args);')
        .replace(/import \{ useSearchParams \} from 'react-router-dom';/, 'const useSearchParams = () => [new URLSearchParams(), () => {}];')
        .replace(/import useHackathons from '[^']+';/, 'const useHackathons = () => globalThis.__confirmFixture.list;')
        .replace(/import \{ archiveHackathon, restoreHackathon \} from '[^']+';/, 'const archiveHackathon = (...args) => globalThis.__confirmFixture.archive(...args); const restoreHackathon = (...args) => globalThis.__confirmFixture.restore(...args);');
    } }],
  });
  const shared = await server.ssrLoadModule('/src/components/ConfirmAction.jsx'); Action = shared.default; Dialog = shared.ConfirmDialog;
  Security = (await server.ssrLoadModule('/src/features/profile/AccountSecurity.jsx')).LogoutAllSection;
  Admin = (await server.ssrLoadModule('/src/pages/AdminHackathons.jsx')).default;
});
after(async () => { await server?.close(); Object.assign(globalThis, saved); delete globalThis.__confirmHooks; delete globalThis.__confirmFixture; });

test('confirmation focuses cancel, cancels without action, restores focus/scroll and blocks Escape/duplicates while pending', async () => {
  reset(); let calls = 0; const request = deferred();
  const r = new Runner(Action, { children: 'Open', title: 'Confirm', confirmLabel: 'Delete', onConfirm: () => { calls++; return request.promise; } }); r.render();
  button(r.tree, 'Open').props.onClick(); r.render(); assert.equal(fixture.open, true); assert.equal(fixture.focus, 'cancel'); assert.equal(document.body.style.overflow, 'hidden');
  modal(r).props.onCancel({ preventDefault() {} }); r.render(); assert.equal(modal(r), undefined); assert.equal(calls, 0); assert.equal(fixture.focus, 'trigger'); assert.equal(document.body.style.overflow, 'auto');
  button(r.tree, 'Open').props.onClick(); r.render(); button(r.tree, 'Hủy').props.onClick(); r.render(); assert.equal(calls, 0);
  button(r.tree, 'Open').props.onClick(); r.render();
  const submit = button(r.tree, 'Delete').props.onClick; const running = submit(); submit(); r.render();
  assert.equal(calls, 1); assert.equal(button(r.tree, 'Delete').props.variant, 'danger'); assert.equal(button(r.tree, 'Delete').props.busy, true); assert.equal(button(r.tree, 'Hủy').props.disabled, true);
  modal(r).props.onCancel({ preventDefault() {} }); r.render(); assert.ok(modal(r));
  request.resolve(); await running; r.render(); assert.equal(modal(r), undefined); assert.equal(fixture.focus, 'trigger'); r.dispose();
});

test('confirmation keeps API errors in modal, allows retry and cleans up on unmount during a request', async () => {
  reset(); let calls = 0;
  const r = new Runner(Action, { children: 'Open', confirmLabel: 'Restore', danger: false, onConfirm: async () => { if (++calls === 1) throw { response: { data: { message: 'Permission denied' } } }; } });
  r.render(); button(r.tree, 'Open').props.onClick(); r.render(); await button(r.tree, 'Restore').props.onClick(); r.render();
  assert.ok(find(r.tree, node => node.props?.message === 'Permission denied')); assert.equal(button(r.tree, 'Restore').props.variant, 'primary');
  await button(r.tree, 'Restore').props.onClick(); r.render(); assert.equal(modal(r), undefined); assert.equal(calls, 2); r.dispose();
  const request = deferred(); const unmount = new Runner(Action, { children: 'Open', confirmLabel: 'Go', onConfirm: () => request.promise });
  unmount.render(); button(unmount.tree, 'Open').props.onClick(); unmount.render(); const running = button(unmount.tree, 'Go').props.onClick(); unmount.dispose();
  assert.equal(document.body.style.overflow, 'auto'); assert.equal(fixture.open, false); request.resolve(); await running;
});

test('logout-all only calls the existing API after confirmation, preserves session on failure and ignores stale success', async () => {
  reset(); let calls = 0; let request = deferred(); fixture.logoutAll = () => { calls++; return request.promise; };
  const security = new Runner(Security); security.render();
  const actionNode = find(security.tree, node => node.type?.name === 'ConfirmAction');
  const action = new Runner(Action, actionNode.props); action.render(); button(action.tree, 'Đăng xuất tất cả thiết bị').props.onClick(); action.render();
  button(action.tree, 'Hủy').props.onClick(); action.render(); assert.equal(calls, 0);
  button(action.tree, 'Đăng xuất tất cả thiết bị').props.onClick(); action.render(); const run = button(action.tree, 'Đăng xuất tất cả').props.onClick();
  request.reject({ response: { data: { message: 'Server unavailable' } } }); await run; action.render();
  assert.ok(find(action.tree, node => node.props?.message === 'Server unavailable')); assert.equal(fixture.loggedOut, undefined);
  request = deferred(); const retry = button(action.tree, 'Đăng xuất tất cả').props.onClick(); request.resolve(); await retry;
  assert.equal(fixture.loggedOut, true); assert.equal(fixture.navigation[0], '/login'); assert.equal(fixture.navigation[1].replace, true); action.dispose(); security.dispose();
  reset(); request = deferred(); fixture.logoutAll = () => request.promise;
  const stale = new Runner(Security); stale.render(); const pending = find(stale.tree, node => node.type?.name === 'ConfirmAction').props.onConfirm(); fixture.auth.sessionId.current++; request.resolve(); await pending;
  assert.equal(fixture.loggedOut, undefined); stale.dispose();
});

test('admin archive/restore uses original IDs, red archive and primary restore; errors remain retryable', async () => {
  for (const archived of [false, true]) {
    reset(); fixture.list.data.items[0].archived = archived; let calls = 0;
    fixture[archived ? 'restore' : 'archive'] = async id => { calls++; assert.equal(id, 'h'); if (calls === 1) throw { response: { data: { message: 'Forbidden' } } }; };
    const r = new Runner(Admin); r.render(); const node = find(r.tree, n => n.type?.name === 'ConfirmAction'); assert.equal(node.props.danger, !archived); assert.equal(calls, 0);
    await assert.rejects(node.props.onConfirm()); await node.props.onConfirm(); r.render(); assert.equal(calls, 2); assert.ok(find(r.tree, n => n.props?.role === 'status')); r.dispose();
  }
});

test('all three draft reload actions preserve draft on failure and apply existing updates only after a successful load', async () => {
  // Execute the actual JSX callback bodies in isolation; the modal lifecycle is tested above.
  for (const path of ['../pages/Profile.jsx', '../pages/Onboarding.jsx', '../features/profile/PrivacyForm.jsx']) {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    const body = source.match(/onConfirm=\{async \(\) => \{ (const value = await loadProfile\(\);.*?) \}\}/)[1];
    let value, updates = [];
    const names = ['loadProfile', 'setDraft', 'clone', 'setConflict', 'setError', 'setStep', 'resumeStep', 'setErrors', 'setSkill', 'setSkillError', 'onReload'];
    const setters = [async () => value, draft => updates.push(draft), structuredClone, ...Array.from({ length: 8 }, () => () => {})];
    const run = new Function(...names, `return (async () => { ${body} })();`);
    await assert.rejects(run(...setters), /Bản nháp vẫn được giữ/); assert.equal(updates.length, 0);
    value = { name: 'Latest', privacy: { visibility: 'private' } }; await run(...setters); assert.equal(updates.length, 1);
  }
});

test('frontend application source has no native dialog calls or aliases', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  function scan(path) {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const full = join(path, entry.name); if (entry.isDirectory()) scan(full);
      else if (/\.[cm]?[jt]sx?$/.test(entry.name) && !entry.name.includes('.test.')) {
        const source = readFileSync(full, 'utf8');
        assert.doesNotMatch(source, /(?:window|globalThis|self)\s*(?:\.\s*(?:alert|confirm|prompt)\b|\[\s*['"](?:alert|confirm|prompt)['"]\s*\])/, full);
        // The email verification handler named confirm is a local function, not a browser dialog.
        const calls = source.replace(/async function confirm\(\)/g, '').match(/(?<![\w.])(?:alert|confirm|prompt)\s*\(/g);
        assert.equal(calls, null, full);
      }
    }
  }
  scan(root); assert.equal(typeof Dialog, 'function');
});

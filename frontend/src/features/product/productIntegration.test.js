import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

// Exercise the real component handlers with deterministic hooks and deferred API
// responses. This is not a DOM/browser or database integration test.
let server, modules = {}, active;
const fixture = globalThis.__productTest = {};
const realFormData = globalThis.FormData;
const realWindow = globalThis.window;
const realDocument = globalThis.document;
const realStorage = globalThis.sessionStorage;
const hooks = globalThis.__productHooks = {
  createContext: () => ({ Provider: 'test-context-provider' }),
  useMemo: compute => compute(),
  useCallback: callback => callback,
  useState: initial => {
    const runner = active, slot = runner.cursor++;
    if (!(slot in runner.slots)) runner.slots[slot] = typeof initial === 'function' ? initial() : initial;
    return [runner.slots[slot], value => {
      const next = typeof value === 'function' ? value(runner.slots[slot]) : value;
      if (!Object.is(next, runner.slots[slot])) { runner.slots[slot] = next; runner.dirty = true; }
    }];
  },
  useRef: initial => {
    const slot = active.cursor++;
    return active.slots[slot] ||= { current: initial };
  },
  useId: () => 'test-id',
  useEffect: (effect, deps) => {
    const runner = active, slot = runner.cursor++, old = runner.slots[slot];
    if (!old || deps.some((value, i) => !Object.is(value, old.deps[i]))) {
      runner.effects.push(() => { old?.cleanup?.(); runner.slots[slot] = { deps, cleanup: effect() }; });
    }
  },
};
function nodes(tree) {
  if (tree == null || typeof tree === 'boolean') return [];
  if (['TaskDetailModal', 'ConfirmDialog'].includes(tree?.type?.name)) return nodes(tree.type(tree.props));
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  return typeof tree === 'object' ? [tree, ...nodes(tree.props?.children), ...nodes(tree.props?.actions)] : [];
}
function text(tree) {
  if (tree == null || typeof tree === 'boolean') return '';
  if (Array.isArray(tree)) return tree.map(text).join('');
  return typeof tree === 'object' ? (tree.props?.title || '') + text(tree.props?.children) : String(tree);
}
const find = (tree, predicate) => nodes(tree).find(predicate);
const button = (tree, label) => find(tree, n => typeof n.props?.onClick === 'function' && text(n) === label);
const form = tree => find(tree, n => n.type === 'form' && n.props.ref);
const memberDialog = tree => find(tree, n => n.type === 'dialog' && n.props['aria-labelledby'] === 'member-action-title');
const event = values => ({ preventDefault() {}, currentTarget: values });
const trigger = { isConnected: true, closest() { return { open: true, querySelector: () => trigger }; }, showModal() { fixture.modal = true; }, close() { fixture.modal = false; }, focus(value) { fixture.focus = value; fixture.focusCount = (fixture.focusCount || 0) + 1; }, scrollIntoView(value) { fixture.scroll = value; } };
const click = node => node.props.onClick({ currentTarget: trigger });
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
class Runner {
  slots = []; effects = []; cursor = 0; dirty = true;
  constructor(component, props = {}) { this.component = component; this.props = props; }
  render() {
    let passes = 0;
    do {
      assert.ok(++passes < 12, 'hooks settle');
      this.dirty = false; this.cursor = 0; this.effects = []; active = this;
      this.tree = this.component(this.props);
      for (const node of nodes(this.tree)) if (node.props?.ref) node.props.ref.current = trigger;
      for (const effect of this.effects) effect();
    } while (this.dirty);
    return this.tree;
  }
  async flush() { await new Promise(resolve => setImmediate(resolve)); return this.render(); }
  dispose() { for (const slot of this.slots) slot?.cleanup?.(); }
}
before(async () => {
  const names = ['MyTasks', 'TeamDetail', 'ProfileLink', 'PublicProfile', 'MyHackathons', 'Teams', 'HackathonDetail', 'HackathonCard', 'HackathonForm', 'Filters', 'SaveButton', 'RegistrationsContext', 'Schedule'];
  server = await createServer({
    root: fileURLToPath(new URL('../../../', import.meta.url)), appType: 'custom',
    server: { middlewareMode: true, hmr: false },
    plugins: [{ name: 'product-test-boundaries', enforce: 'pre', transform(code, id) {
      if (!names.some(name => id.replaceAll('\\', '/').endsWith(`/${name}.jsx`))) return;
      return code
        .replace('function PersonalTaskWorkspace()', 'export function PersonalTaskWorkspace()')
        .replace('function CalendarWorkspace()', 'export function CalendarWorkspace()')
        .replace(/import loadCalendar from '[^']+';/, 'const loadCalendar = (...args) => globalThis.__productTest.loadCalendar(...args);')
        .replace(/import \{ getMyTasks \} from '[^']+';/, 'const getMyTasks = (...args) => globalThis.__productTest.getMyTasks(...args);')
        .replace(/import \{ ([^}]+) \} from 'react';/, 'const { $1 } = globalThis.__productHooks;')
        .replace(/import \{ ([^}]+) \} from 'react-router-dom';/, (_, imports) => {
          const names = imports.split(', '), mocked = names.filter(n => n.startsWith('use'));
          return `import { ${names.filter(n => !n.startsWith('use')).join(', ')} } from 'react-router-dom';\n` + mocked.map(n => `const ${n} = () => globalThis.__productTest.${n}();`).join('\n');
        })
        .replace(/import \{ useAuth \} from '[^']+';/, 'const useAuth = () => globalThis.__productTest.auth;')
        .replace(/import \{ useRegistrations \} from '[^']+';/, 'const useRegistrations = () => globalThis.__productTest.registrations;')
        .replace(/import usePersonalData from '[^']+';/, 'const usePersonalData = () => globalThis.__productTest.personal;')
        .replace(/import \{ (teamsApi|registrationsApi) \} from '[^']+';/g, 'const $1 = new Proxy({}, { get: (_, key) => globalThis.__productTest.$1[key] });')
        .replace(/import \{ getPublicProfile, getProfilePreview \} from '[^']+';/, 'const getPublicProfile = (...args) => globalThis.__productTest.getPublicProfile(...args); const getProfilePreview = getPublicProfile;')
        .replace(/import \{ (getHackathon|listHackathons|saveHackathon) \} from '[^']+';/g, 'const $1 = (...args) => globalThis.__productTest.$1(...args);');
    } }],
  });
  for (const name of names) {
    const loaded = await server.ssrLoadModule(`/src/${name === 'ProfileLink' ? 'components' : ['SaveButton', 'RegistrationsContext'].includes(name) ? 'features/registrations' : ['HackathonCard', 'HackathonForm', 'Filters'].includes(name) ? 'features/hackathons' : 'pages'}/${name}.jsx`);
    modules[name] = name === 'MyTasks' ? loaded.PersonalTaskWorkspace : name === 'RegistrationsContext' ? loaded.RegistrationsProvider : name === 'Schedule' ? loaded.CalendarWorkspace : loaded.default;
  }
  globalThis.FormData = class { constructor(values) { this.values = values; } *[Symbol.iterator]() { yield* Object.entries(this.values); } get(key) { return this.values[key]; } };
  globalThis.window = { matchMedia: () => ({ matches: true }), confirm: () => true };
  globalThis.document = { body: { style: { overflow: '' } }, addEventListener() {}, removeEventListener() {} };
  globalThis.sessionStorage = { getItem: () => fixture.token };
});
after(async () => { await server?.close(); globalThis.FormData = realFormData; globalThis.window = realWindow; globalThis.document = realDocument; globalThis.sessionStorage = realStorage; delete globalThis.__productTest; delete globalThis.__productHooks; });
function reset() {
  window.confirm = () => true;
  fixture.token = 'test-session';
  fixture.auth = { user: { _id: 'leader', name: 'Leader' }, sessionId: { current: 1 } };
  fixture.useNavigationType = () => 'PUSH';
  fixture.useParams = () => ({ id: 'team' });
  fixture.useNavigate = () => () => {};
  fixture.useLocation = () => ({ pathname: '/', search: '?q=AI&page=3', state: null });
  fixture.query = new URLSearchParams('q=AI&page=3');
  fixture.useSearchParams = () => [fixture.query, value => { fixture.query = new URLSearchParams(value); }];
  fixture.team = { _id: 'team', name: 'Team', leaderId: 'leader', members: [{ _id: 'leader', name: 'Leader' }, { _id: 'member', name: 'Member', avatarColor: 'emerald' }] };
  fixture.tasks = [
    { _id: 'a', title: 'Alpha', status: 'todo', assigneeId: 'leader', dueDate: '2020-01-01' },
    { _id: 'b', title: 'Beta', status: 'done', assigneeId: 'member', dueDate: '2020-01-01' },
    { _id: 'c', title: 'Alpha future', status: 'in_progress', assigneeId: 'member', dueDate: '2099-01-01' },
  ];
  fixture.teamsApi = { detail: async () => fixture.team, tasks: async () => fixture.tasks, status: async () => {}, reviewTask: async () => {}, saveTask: async () => {}, list: async () => [], create: async () => {}, publicByHackathon: async () => [], updateVisibility: async () => fixture.team, requestJoin: async () => {}, joinRequests: async () => [], reviewJoinRequest: async () => {}, join: async () => fixture.team, leave: async () => {}, remove: async () => {}, inviteStatus: async () => ({ hasActiveCode: false, expiresAt: null }), createInvite: async () => ({ inviteCode: 'A1B2C3', expiresAt: new Date(Date.now() + 600000).toISOString() }), revokeInvite: async () => {} };
  fixture.registrations = { items: [], savedIds: new Set(), isPending: () => false, loading: false, error: '', reload() {} };
  fixture.registrationsApi = { status: async () => {}, remove: async () => {} };
  fixture.item = { _id: 'h', title: 'AI', registrationDeadline: '2099-01-01', startDate: '2099-02-01', registrationUrl: 'https://example.com' };
  fixture.getHackathon = async () => fixture.item;
  fixture.listHackathons = async () => ({ items: [fixture.item], total: 51 });
}
async function teamRunner() { reset(); const runner = new Runner(modules.TeamDetail); runner.render(); await runner.flush(); return runner; }
const payload = { title: 'Draft', description: '', assigneeId: 'leader', status: 'todo', dueDate: '2030-01-01T12:00' };

const detailDialog = tree => find(tree, n => n.type === 'dialog' && n.props['aria-labelledby'] === 'task-detail-title');
const reviewDialog = tree => find(detailDialog(tree), n => n.props?.id === 'task-review-heading') ? detailDialog(tree) : undefined;
const cards = tree => nodes(tree).filter(n => n.type === 'button' && n.props.className?.includes('kanban-card '));
function openCard(r, title = 'Alpha') { click(cards(r.tree).find(n => text(n).startsWith(title))); r.render(); }
function editCard(r, title = 'Alpha') { openCard(r, title); click(button(detailDialog(r.tree), 'Sửa')); r.render(); }
function closeCard(r) { click(find(detailDialog(r.tree), n => n.props?.['aria-label'] === 'Đóng chi tiết Task')); r.render(); }
async function reviewRunner() {
  const r = await teamRunner();
  fixture.tasks.push({ _id: 'review', title: 'Review task', status: 'in_review', assigneeId: 'member', dueDate: '2099-01-01' });
  fixture.useParams = () => ({ id: 'review-team' }); r.render(); await r.flush();
  openCard(r, 'Review task'); click(button(r.tree, 'Duyệt Task')); r.render(); return r;
}
const reviewForm = r => find(reviewDialog(r.tree), n => n.type === 'form');
const reviewComment = r => find(reviewDialog(r.tree), n => n.props?.as === 'textarea');

test('TeamDetail tabs default to tasks, preserve URL/state and do not reload APIs on navigation', async () => {
  reset(); fixture.team.visibility = 'public';
  const calls = { detail: 0, tasks: 0, invite: 0, requests: 0 };
  fixture.teamsApi.detail = async () => { calls.detail++; return fixture.team; };
  fixture.teamsApi.tasks = async () => { calls.tasks++; return fixture.tasks; };
  fixture.teamsApi.inviteStatus = async () => { calls.invite++; return { hasActiveCode: false }; };
  fixture.teamsApi.joinRequests = async () => { calls.requests++; return []; };
  const state = { fromMyTasks: '/my-tasks?status=todo' }; const navigations = [];
  fixture.useLocation = () => ({ pathname: '/teams/team', search: `?${fixture.query}`, state });
  fixture.useSearchParams = () => [fixture.query, (value, options) => { fixture.query = new URLSearchParams(value); navigations.push(options); }];
  const r = new Runner(modules.TeamDetail); r.render(); await r.flush(); await r.flush();
  const panel = key => find(r.tree, n => n.props?.id === `team-panel-${key}`);
  assert.equal(panel('tasks').props.hidden, false); assert.equal(panel('team').props.hidden, true);
  const baseline = { ...calls };
  click(button(r.tree, 'Quản lý đội')); r.render(); await r.flush();
  assert.equal(fixture.query.get('tab'), 'team'); assert.equal(fixture.query.get('q'), 'AI'); assert.equal(fixture.query.get('page'), '3');
  assert.deepEqual(navigations, [{ state, preventScrollReset: true }]);
  assert.equal(panel('team').props.hidden, false); assert.equal(panel('tasks').props.hidden, true);
  assert.ok(button(panel('team'), 'Xóa đội')); assert.equal(button(panel('tasks'), 'Xóa đội'), undefined);
  assert.equal(nodes(panel('team')).filter(n => n.props?.onClick).at(-1).props.children, 'Xóa đội');
  click(button(r.tree, 'Công việc')); r.render(); await r.flush();
  assert.equal(fixture.query.get('tab'), 'tasks'); assert.deepEqual(calls, baseline);
  for (const value of ['team', 'tasks', 'invalid', '']) {
    fixture.query = new URLSearchParams(value ? `tab=${value}` : ''); r.render(); await r.flush();
    assert.equal(panel('team').props.hidden, value !== 'team');
    assert.equal(panel('tasks').props.hidden, value === 'team');
  }
  assert.deepEqual(calls, baseline); r.dispose();
});

test('TeamDetail tabs retain filters, editor identity, invite and modal state', async () => {
  const r = await teamRunner();
  try {
  click(button(r.tree, '+ Tạo Task')); r.render(); const key = form(r.tree).key;
  find(r.tree, n => n.props?.placeholder === 'Theo tiêu đề…').props.onChange({ target: { value: 'Alpha' } }); r.render();
  click(button(r.tree, 'Quản lý đội')); r.render();
  await click(button(r.tree, 'Tạo mã mời')); await r.flush();
  click(button(r.tree, 'Công việc')); r.render();
  assert.equal(form(r.tree).key, key);
  assert.equal(find(r.tree, n => n.props?.placeholder === 'Theo tiêu đề…').props.value, 'Alpha');
  assert.match(text(r.tree), /A1B2C3/);
  openCard(r); const dialogText = text(detailDialog(r.tree));
  fixture.query = new URLSearchParams('tab=team'); r.render();
  assert.equal(text(detailDialog(r.tree)), dialogText);
  fixture.query = new URLSearchParams('tab=tasks'); r.render();
  assert.ok(detailDialog(r.tree)); closeCard(r);
  } finally { r.dispose(); }
});

test('TeamDetail tabs support arrow, Home and End keyboard navigation', async () => {
  const r = await teamRunner();
  const tabs = nodes(r.tree).filter(n => n.props?.role === 'tab'); let focused = 1;
  const controls = tabs.map((node, index) => ({ focus() { focused = index; }, click() { node.props.onClick(); } }));
  const list = find(r.tree, n => n.props?.role === 'tablist');
  try {
    for (const [key, expected] of [['ArrowRight', 0], ['ArrowLeft', 1], ['Home', 0], ['End', 1]]) {
      document.activeElement = controls[focused]; let prevented = false;
      list.props.onKeyDown({ key, currentTarget: { querySelectorAll: () => controls }, preventDefault() { prevented = true; } });
      assert.equal(focused, expected); assert.equal(prevented, true);
    }
  } finally { delete document.activeElement; r.dispose(); }
});

test('Kanban review requires a comment, blocks duplicates and retains failed drafts before approve/reject', async () => {
  for (const decision of ['approve', 'reject']) {
    const r = await reviewRunner(); let calls = 0, sent;
    const request = deferred(); fixture.teamsApi.reviewTask = (...args) => { calls++; sent = args; return request.promise; };
    assert.equal(reviewComment(r).props.required, true);
    reviewComment(r).props.onChange({ target: { value: '   ' } }); r.render();
    await reviewForm(r).props.onSubmit(event()); r.render(); assert.equal(calls, 0);
    assert.ok(find(reviewDialog(r.tree), n => n.props?.role === 'alert'));
    find(reviewDialog(r.tree), n => n.props?.type === 'radio' && n.props.value === decision).props.onChange();
    reviewComment(r).props.onChange({ target: { value: ' Draft comment ' } }); r.render();
    const submit = reviewForm(r).props.onSubmit;
    const first = submit(event()); submit(event()); r.render(); assert.equal(calls, 1);
    assert.equal(reviewComment(r).props.disabled, true);
    reviewDialog(r.tree).props.onCancel(event()); r.render(); assert.ok(reviewDialog(r.tree));
    request.reject({ response: { data: { message: 'Review failed' } } }); await first; await r.flush();
    assert.equal(reviewComment(r).props.value, ' Draft comment ');
    assert.equal(find(reviewDialog(r.tree), n => n.props?.type === 'radio' && n.props.value === decision).props.checked, true);
    assert.ok(find(reviewDialog(r.tree), n => n.props?.message === 'Review failed'));
    fixture.teamsApi.reviewTask = async (...args) => { sent = args; };
    await reviewForm(r).props.onSubmit(event()); await r.flush();
    assert.deepEqual(sent, ['review-team', 'review', decision, 'Draft comment']);
    assert.equal(reviewDialog(r.tree), undefined); r.dispose();
  }
});

test('Kanban review ignores stale success/failure and handlers after route/session/user changes or disposal', async () => {
  for (const change of ['route', 'session', 'user', 'unmount']) for (const fail of [false, true]) {
    const r = await reviewRunner(), request = deferred(); let calls = 0;
    fixture.teamsApi.reviewTask = () => { calls++; return request.promise; };
    reviewComment(r).props.onChange({ target: { value: 'Draft' } }); r.render();
    const submit = reviewForm(r).props.onSubmit, running = submit(event());
    if (change === 'route') fixture.useParams = () => ({ id: 'new-team' });
    if (change === 'session') fixture.auth.sessionId.current++;
    if (change === 'user') fixture.auth.user = { _id: 'member' };
    if (change === 'unmount') r.dispose(); else { r.render(); await r.flush(); }
    await submit(event()); assert.equal(calls, 1);
    if (fail) request.reject({ response: { data: { message: 'Stale review' } } }); else request.resolve();
    await running;
    if (change !== 'unmount') {
      await r.flush(); assert.equal(reviewDialog(r.tree), undefined);
      assert.ok(!find(r.tree, n => n.props?.message === 'Stale review'));
      assert.ok(!text(r.tree).includes('Đã duyệt hoàn thành công việc')); r.dispose();
    }
  }
});

test('Kanban review cancel/Escape restores focus and preserves draft on reopening', async () => {
  const r = await reviewRunner(); reviewComment(r).props.onChange({ target: { value: 'Unsent draft' } }); r.render();
  const focused = fixture.focusCount; reviewDialog(r.tree).props.onCancel(event()); r.render();
  assert.equal(reviewDialog(r.tree), undefined); assert.ok(fixture.focusCount > focused);
  openCard(r, 'Review task'); click(button(r.tree, 'Duyệt Task')); r.render(); assert.equal(reviewComment(r).props.value, 'Unsent draft');
  click(button(reviewDialog(r.tree), 'Hủy')); r.render(); assert.equal(reviewDialog(r.tree), undefined); r.dispose();
});

test('Kanban compact cards expose only summaries; one dialog retains full escaped content and permissions', async () => {
  const r = await reviewRunner(); closeCard(r);
  const long = '<script>long</script>' + 'x'.repeat(500);
  fixture.tasks[0] = { ...fixture.tasks[0], title: long, description: 'Full description ' + long, lastReviewDecision: 'rejected', reviewComment: 'Feedback ' + long };
  fixture.tasks[1] = { ...fixture.tasks[1], assigneeId: null, formerAssigneeLabel: 'Former member', reviewComment: long };
  fixture.tasks[2] = { ...fixture.tasks[2], reviewComment: 'Hidden without rejected decision' };
  fixture.useParams = () => ({ id: 'long-team' }); r.render(); await r.flush();
  assert.equal(cards(r.tree).length, 4);
  for (const card of cards(r.tree)) {
    assert.equal(card.props['aria-haspopup'], 'dialog');
    assert.equal(nodes(card).filter(n => ['details', 'article', 'footer'].includes(n.type) || n.props?.variant).length, 0);
    assert.ok(!text(card).includes('Full description')); assert.ok(!text(card).includes('Feedback '));
  }
  openCard(r, long);
  assert.equal(nodes(r.tree).filter(n => n.type === 'dialog').length, 1);
  assert.ok(text(detailDialog(r.tree)).includes('Full description ' + long));
  assert.ok(text(detailDialog(r.tree)).includes('Feedback ' + long));
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, r.tree));
  assert.ok(html.includes('&lt;script&gt;long&lt;/script&gt;')); assert.ok(!html.includes('<script>long</script>'));
  let claimed, deleted = 0, reopened = 0;
  fixture.teamsApi.status = async (...args) => { claimed = args; };
  await click(button(r.tree, 'Nhận việc')); await r.flush(); assert.equal(claimed[2], 'in_progress'); closeCard(r);
  fixture.teamsApi.deleteTask = async () => { deleted++; }; fixture.teamsApi.reopenTask = async () => { reopened++; };
  openCard(r, 'Beta'); click(button(r.tree, 'Mở lại')); r.render();
  assert.match(text(detailDialog(r.tree)), /giao lại cho Trưởng nhóm/);
  click(button(detailDialog(r.tree), 'Hủy')); r.render(); assert.equal(reopened, 0);
  click(button(r.tree, 'Mở lại')); r.render(); await click(button(r.tree, 'Xác nhận mở lại')); await r.flush(); assert.equal(reopened, 1);
  click(button(r.tree, 'Xóa Task')); r.render(); click(button(detailDialog(r.tree), 'Hủy')); r.render(); assert.equal(deleted, 0);
  click(button(r.tree, 'Xóa Task')); r.render(); await click(button(r.tree, 'Xác nhận xóa')); await r.flush(); assert.equal(deleted, 1); assert.equal(detailDialog(r.tree), undefined);
  fixture.auth.user = { _id: 'member' }; r.render(); await r.flush(); openCard(r, 'Alpha future');
  for (const label of ['Sửa', 'Xóa Task', 'Duyệt Task', 'Mở lại']) assert.equal(button(r.tree, label), undefined);
  assert.ok(!text(detailDialog(r.tree)).includes('Hidden without rejected decision'));
  await click(button(r.tree, 'Gửi duyệt')); await r.flush(); assert.equal(claimed[2], 'in_review');
  fixture.auth.user = { _id: 'outside-admin', role: 'admin' }; r.render(); await r.flush(); openCard(r, long);
  for (const label of ['Sửa', 'Xóa Task', 'Duyệt Task', 'Mở lại', 'Nhận việc', 'Gửi duyệt']) assert.equal(button(r.tree, label), undefined);
  r.dispose();
});

test('Kanban dialog traps keyboard focus, Escape closes and restores card focus', async () => {
  const r = await teamRunner(); openCard(r);
  let focused;
  const controls = ['first', 'last'].map(name => ({ tabIndex: 0, matches: () => false, getClientRects: () => [1], focus() { focused = name; } }));
  const dom = { querySelectorAll: () => controls, contains: () => true, ownerDocument: { activeElement: controls[1] } };
  detailDialog(r.tree).props.onKeyDown({ key: 'Tab', currentTarget: dom, preventDefault() {} }); assert.equal(focused, 'first');
  dom.ownerDocument.activeElement = controls[0];
  detailDialog(r.tree).props.onKeyDown({ key: 'Tab', shiftKey: true, currentTarget: dom, preventDefault() {} }); assert.equal(focused, 'last');
  const before = fixture.focusCount; detailDialog(r.tree).props.onCancel(event()); r.render();
  assert.equal(detailDialog(r.tree), undefined); assert.ok(fixture.focusCount > before);
  r.dispose();
});

test('Kanban delete confirmation retains errors, blocks duplicate submissions and ignores stale completion', async () => {
  for (const stale of [false, true]) {
    const r = await teamRunner(); openCard(r);
    click(button(r.tree, 'Xóa Task')); r.render();
    const request = deferred(); let calls = 0;
    fixture.teamsApi.deleteTask = () => { calls++; return request.promise; };
    const confirm = button(r.tree, 'Xác nhận xóa').props.onClick;
    const running = confirm(); confirm(); r.render(); assert.equal(calls, 1);
    detailDialog(r.tree).props.onCancel(event()); r.render(); assert.ok(detailDialog(r.tree));
    if (stale) { fixture.useParams = () => ({ id: 'different-team' }); r.render(); await r.flush(); await confirm(); assert.equal(calls, 1); }
    request.reject({ response: { data: { message: 'Delete failed' } } }); await running; await r.flush();
    if (stale) { assert.equal(detailDialog(r.tree), undefined); assert.ok(!find(r.tree, n => n.props?.message === 'Delete failed')); }
    else { assert.ok(button(detailDialog(r.tree), 'Xác nhận xóa')); assert.ok(find(detailDialog(r.tree), n => n.props?.message === 'Delete failed')); }
    r.dispose();
  }
});

test('Kanban edit confirms reassignment in the same dialog and retains drafts on cancellation/failure', async () => {
  const r = await teamRunner(); editCard(r);
  const key = form(r.tree).key, title = find(form(r.tree), n => n.props?.name === 'title');
  assert.equal(title.props.required, true); assert.equal(title.props.maxLength, 200);
  assert.equal(find(form(r.tree), n => n.props?.name === 'dueDate').props.required, true);
  form(r.tree).props.onSubmit(event({ ...payload, assigneeId: 'member' })); r.render();
  assert.equal(nodes(r.tree).filter(n => n.type === 'dialog').length, 1);
  assert.ok(find(detailDialog(r.tree), n => n.props?.hidden === true));
  click(nodes(detailDialog(r.tree)).filter(n => n.props?.onClick && text(n) === 'Hủy').at(-1)); r.render(); assert.equal(form(r.tree).key, key);
  form(r.tree).props.onSubmit(event({ ...payload, assigneeId: 'member' })); r.render();
  let calls = 0, sent; const request = deferred();
  fixture.teamsApi.saveTask = (...args) => { calls++; sent = args; return request.promise; };
  const confirm = button(r.tree, 'Xác nhận giao lại').props.onClick;
  const running = confirm(); confirm(); r.render(); assert.equal(calls, 1);
  request.reject(new Error('offline')); await running; await r.flush();
  assert.ok(find(detailDialog(r.tree), n => n.props?.message?.includes('Không kết nối')));
  assert.equal(form(r.tree).key, key);
  fixture.teamsApi.saveTask = async (...args) => { sent = args; };
  await button(r.tree, 'Xác nhận giao lại').props.onClick(); await r.flush();
  assert.equal(sent[1], 'a'); assert.equal(sent[2].assigneeId, 'member');
  assert.equal(form(r.tree), undefined); assert.ok(detailDialog(r.tree)); r.dispose();
});

test('MR1.1 member presentation preserves private fields, profile destinations and role actions with long content', async () => {
  const r = await teamRunner();
  const longName = 'Nguyễn'.repeat(35) + '<script>';
  const longEmail = 'member'.repeat(35) + '@example.test';
  fixture.team.members[1] = { ...fixture.team.members[1], name: longName, email: longEmail };
  fixture.team.members.push({ _id: 'private', name: 'Private member' });
  r.render();
  const section = () => nodes(r.tree).filter(n => n.type === 'section' && nodes(n).some(child => child.type === 'h2' && text(child).replace(/\s/g, '') === 'Thànhviên3')).at(-1);
  const html = () => renderToStaticMarkup(React.createElement(MemoryRouter, null, section()));
  const leaderHtml = html();
  assert.ok(leaderHtml.includes('Thành viên <span'));
  assert.ok(leaderHtml.includes('>3</span>'));
  assert.ok(leaderHtml.includes('md:grid-cols-2'));
  assert.ok(leaderHtml.includes('auto-rows-fr'));
  assert.equal((leaderHtml.match(/h-11 w-11/g) || []).length, 3);
  assert.ok(leaderHtml.includes('&lt;script&gt;')); assert.ok(!leaderHtml.includes('<script>'));
  assert.ok(leaderHtml.includes(longEmail));
  assert.equal(nodes(section()).filter(n => n.type === 'p').length, 1, 'only permitted email is rendered');
  assert.ok(leaderHtml.includes('href="/profile"')); assert.ok(leaderHtml.includes('href="/users/member"'));
  assert.ok(leaderHtml.includes('>Bạn</span>')); assert.ok(!leaderHtml.includes('(Trưởng nhóm)'));
  assert.equal(nodes(section()).filter(n => n.type?.name === 'Badge').length, 4, 'count and all member roles use Badge');
  assert.equal(button(r.tree, 'Xóa đội').props.variant, 'dangerOutline');
  assert.equal(button(section(), 'Xóa đội'), undefined, 'destructive action moved below management content');
  assert.equal(button(section(), 'Xóa thành viên').props.variant, 'dangerGhost');
  const profile = appearance => renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(modules.ProfileLink, { member: fixture.team.members[0], appearance })));
  assert.ok(profile().includes('hh-link'), 'profile navigation uses shared link styling');
  assert.ok(profile().includes('h-9 w-9'));
  const assigneeHtml = profile('assignee');
  assert.ok(assigneeHtml.includes('hh-link')); assert.ok(assigneeHtml.includes('focus-visible:outline-2'));
  assert.ok(assigneeHtml.includes('h-9 w-9')); assert.ok(assigneeHtml.includes('href="/profile"'));
  assert.equal(nodes(r.tree).filter(n => n.type?.name === 'ProfileLink' && n.props.appearance === 'assignee').length, 0);
  openCard(r); assert.equal(nodes(detailDialog(r.tree)).filter(n => n.type?.name === 'ProfileLink').length, 1); closeCard(r);
  fixture.auth.user = { _id: 'member' }; r.render(); await r.flush();
  assert.equal(button(section(), 'Xóa thành viên'), undefined);
  assert.equal(button(section(), 'Xóa đội'), undefined);
  assert.equal(button(r.tree, 'Rời khỏi nhóm').props.variant, 'dangerOutline');
  click(button(r.tree, 'Rời khỏi nhóm')); r.render();
  assert.equal(find(memberDialog(r.tree), n => n.props?.as === 'select').props.density, 'compact');
  assert.equal(button(memberDialog(r.tree), 'Xác nhận rời nhóm').props.variant, 'danger');
  r.dispose();
});

test('MR1 member removal passes reassignment, blocks duplicates and retains failures in the modal', async () => {
  const r = await teamRunner(); const request = deferred(); const calls = [];
  fixture.teamsApi.remove = (...args) => { calls.push(args); return request.promise; };
  click(button(r.tree, 'Xóa thành viên')); r.render();
  assert.equal(fixture.modal, true); assert.equal(document.body.style.overflow, 'hidden');
  const confirm = button(memberDialog(r.tree), 'Xóa thành viên');
  confirm.props.onClick(); confirm.props.onClick(); assert.deepEqual(calls, [['team', 'member', 'leader']]);
  r.render();
  const dialog = find(r.tree, n => n.type === 'dialog'); let prevented = false;
  dialog.props.onCancel({ preventDefault() { prevented = true; } }); r.render();
  assert.equal(prevented, true); assert.ok(find(r.tree, n => n.type === 'dialog'));
  request.reject({ response: { data: { message: 'remove failed' } } }); await r.flush();
  assert.ok(find(find(r.tree, n => n.type === 'dialog'), n => n.props?.message === 'remove failed'));
  fixture.teamsApi.remove = async (...args) => calls.push(args);
  await click(button(memberDialog(r.tree), 'Xóa thành viên')); await r.flush(); await r.flush();
  assert.equal(find(r.tree, n => n.type === 'dialog'), undefined); assert.equal(document.body.style.overflow, '');
  assert.match(text(r.tree), /Đã xóa Member/); r.dispose();
});

test('MR1 leave/delete success navigate once; cancel/Escape restore focus and member permissions hold', async () => {
  for (const type of ['leave', 'delete']) {
    const r = await teamRunner(); const navigations = []; fixture.useNavigate = () => (...args) => navigations.push(args);
    if (type === 'leave') { fixture.auth.user = { _id: 'member', name: 'Member' }; r.render(); await r.flush(); }
    r.render(); const label = type === 'leave' ? 'Rời khỏi nhóm' : 'Xóa đội';
    assert.equal(button(r.tree, type === 'leave' ? 'Xóa đội' : 'Rời khỏi nhóm'), undefined);
    click(button(r.tree, label)); r.render();
    const dialog = find(r.tree, n => n.type === 'dialog');
    assert.equal(typeof dialog.props.onKeyDown, 'function');
    const focusCount = fixture.focusCount;
    dialog.props.onCancel({ preventDefault() {} }); r.render();
    assert.equal(find(r.tree, n => n.type === 'dialog'), undefined); assert.equal(fixture.modal, false);
    assert.equal(fixture.focusCount, focusCount + 1, 'cancel returns focus to the connected trigger');
    let calls = 0; const request = deferred(); fixture.teamsApi[type === 'leave' ? 'leave' : 'destroy'] = () => { calls++; return request.promise; };
    click(button(r.tree, label)); r.render();
    const submit = button(memberDialog(r.tree), type === 'leave' ? 'Xác nhận rời nhóm' : 'Xóa đội');
    const pending = click(submit); click(submit); assert.equal(calls, 1);
    request.resolve(); await pending; await r.flush();
    assert.deepEqual(navigations, [['/teams', { replace: true }]]); r.dispose();
  }
});

test('MR1 member operations ignore route A→B→A, user/session changes and unmount; stale handlers cannot execute', async () => {
  for (const type of ['leave', 'remove', 'delete']) for (const change of ['route', 'user', 'session', 'unmount']) {
    const r = await teamRunner(); const navigations = []; fixture.useNavigate = () => (...args) => navigations.push(args);
    if (type === 'leave') { fixture.auth.user = { _id: 'member' }; r.render(); await r.flush(); }
    r.render(); const request = deferred(); let calls = 0;
    fixture.teamsApi[type === 'delete' ? 'destroy' : type] = () => { calls++; return request.promise; };
    click(button(r.tree, type === 'leave' ? 'Rời khỏi nhóm' : type === 'remove' ? 'Xóa thành viên' : 'Xóa đội')); r.render();
    const confirm = button(memberDialog(r.tree), type === 'leave' ? 'Xác nhận rời nhóm' : type === 'remove' ? 'Xóa thành viên' : 'Xóa đội');
    const pending = click(confirm);
    if (change === 'route') { fixture.useParams = () => ({ id: 'B' }); r.render(); await r.flush(); fixture.useParams = () => ({ id: 'team' }); r.render(); await r.flush(); }
    if (change === 'user') { fixture.auth.user = { _id: 'other' }; r.render(); await r.flush(); }
    if (change === 'session') fixture.auth.sessionId.current++; // before rerender
    if (change === 'unmount') r.dispose();
    const snapshot = r.slots.slice();
    if (change === 'user' || change === 'unmount') request.reject({ response: { data: { message: 'stale member error' } } });
    else request.resolve();
    await pending; await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(r.slots, snapshot, `${type}/${change} must not apply success/error/finally`);
    await click(confirm); assert.equal(calls, 1, 'stale confirmation cannot start another request');
    assert.deepEqual(navigations, []); if (change !== 'unmount') r.dispose();
  }
});

test('MR1 current leave/delete errors remain actionable and a changed context resets modal/picker state', async () => {
  for (const type of ['leave', 'delete']) {
    const r = await teamRunner(); const navigations = []; fixture.useNavigate = () => (...args) => navigations.push(args);
    if (type === 'leave') { fixture.auth.user = { _id: 'member' }; r.render(); await r.flush(); }
    r.render(); fixture.teamsApi[type === 'leave' ? 'leave' : 'destroy'] = async () => { throw new Error('offline'); };
    click(button(r.tree, type === 'leave' ? 'Rời khỏi nhóm' : 'Xóa đội')); r.render();
    await click(button(memberDialog(r.tree), type === 'leave' ? 'Xác nhận rời nhóm' : 'Xóa đội')); await r.flush();
    assert.ok(find(memberDialog(r.tree), n => n.props?.message));
    assert.equal(button(memberDialog(r.tree), type === 'leave' ? 'Xác nhận rời nhóm' : 'Xóa đội').props.busy, false);
    assert.deepEqual(navigations, []);
    fixture.auth.sessionId.current++; r.render(); await r.flush(); assert.equal(memberDialog(r.tree), undefined);
    if (type === 'delete') {
      click(button(r.tree, '+ Tạo Task')); r.render(); click(find(form(r.tree), n => n.props?.['aria-haspopup'] === 'listbox')); r.render();
      assert.ok(find(r.tree, n => n.props?.role === 'listbox'));
      fixture.useParams = () => ({ id: 'new-team' }); r.render(); await r.flush();
      assert.equal(form(r.tree), undefined); assert.equal(find(r.tree, n => n.props?.role === 'listbox'), undefined);
    }
    r.dispose();
  }
});

test('member action API errors appear only in the modal and clear on cancel/reopen', async () => {
  for (const type of ['delete', 'leave', 'remove']) {
    const r = await teamRunner();
    if (type === 'leave') { fixture.auth.user = { _id: 'member' }; r.render(); await r.flush(); }
    const label = type === 'delete' ? 'Xóa đội' : type === 'leave' ? 'Rời khỏi nhóm' : 'Xóa thành viên';
    const confirmLabel = type === 'leave' ? 'Xác nhận rời nhóm' : label;
    const message = 'Không tìm thấy endpoint.';
    fixture.teamsApi[type === 'delete' ? 'destroy' : type] = async () => { throw { response: { status: 404, data: { message } } }; };
    click(button(r.tree, label)); r.render();
    await click(button(memberDialog(r.tree), confirmLabel)); await r.flush();
    assert.ok(find(memberDialog(r.tree), n => n.props?.message === message));
    assert.equal(nodes(r.tree).filter(n => n.props?.message === message).length, 1);
    click(button(memberDialog(r.tree), 'Hủy')); r.render();
    assert.equal(find(r.tree, n => n.props?.message === message), undefined);
    click(button(r.tree, label)); r.render();
    assert.equal(find(memberDialog(r.tree), n => n.props?.message), undefined);
    r.dispose();
  }
});

test('MR1 assignee picker preserves done/former assignment, deadlines and keyboard selection', async () => {
  const r = await teamRunner(); fixture.tasks[1] = { ...fixture.tasks[1], assigneeId: null, formerAssigneeLabel: 'someone we used to know' };
  fixture.useParams = () => ({ id: 'fresh' }); r.render(); await r.flush();
  editCard(r, 'Beta');
  assert.match(text(form(r.tree)), /someone we used to know/);
  assert.equal(find(form(r.tree), n => n.props?.['aria-haspopup'] === 'listbox').props.disabled, true);
  let sent; fixture.teamsApi.saveTask = async (...args) => { sent = args[2]; };
  form(r.tree).props.onSubmit(event({ ...payload, status: undefined })); await r.flush();
  assert.equal(Object.hasOwn(sent, 'assigneeId'), false);
  closeCard(r); click(button(r.tree, '+ Tạo Task')); r.render();
  click(find(form(r.tree), n => n.props?.['aria-haspopup'] === 'listbox')); r.render();
  const picker = find(form(r.tree), n => n.props?.role === 'listbox');
  let focused = ''; const options = ['first', 'last'].map(name => ({ focus() { focused = name; } }));
  document.activeElement = options[0];
  picker.props.onKeyDown({ key: 'End', preventDefault() {}, currentTarget: { querySelectorAll: () => options } }); assert.equal(focused, 'last');
  picker.props.onKeyDown({ key: 'ArrowUp', preventDefault() {}, currentTarget: { querySelectorAll: () => options } }); assert.equal(focused, 'last');
  click(nodes(picker).find(n => n.props?.role === 'option' && text(n).includes('Member'))); r.render();
  assert.equal(find(form(r.tree), n => n.props?.name === 'assigneeId').props.value, 'member');
  assert.equal(find(form(r.tree), n => n.props?.name === 'dueDate').props.required, true);
  r.dispose(); delete document.activeElement;
});

test('MR1 public activity uses team route and shared Badge without bypassing shared visibility', async () => {
  reset(); fixture.useParams = () => ({ userId: 'member' });
  const data = { name: 'Member', profile: {}, mutualTeams: [], sharedStatistics: { teamCount: 1, assignedCount: 1, doneCount: 0 },
    sharedActivity: [{ _id: 'task', title: 'Shared task', team: { _id: 'team' }, status: 'todo', updatedAt: '2026-12-23' }] };
  fixture.getPublicProfile = async () => data;
  const r = new Runner(modules.PublicProfile); r.render(); await r.flush();
  assert.equal(find(r.tree, n => text(n) === 'Shared task' && n.props?.to).props.to, '/teams/team');
  assert.ok(find(r.tree, n => n.type?.name === 'Badge'));
  fixture.getPublicProfile = async () => ({ ...data, sharedStatistics: undefined }); fixture.useParams = () => ({ userId: 'other' });
  r.render(); await r.flush(); assert.equal(find(r.tree, n => text(n) === 'Shared task' && n.props?.to), undefined); r.dispose();
});

test('Bookmark uses outline/filled icons, preserves guest return URL and never confirms ordinary unsave', async () => {
  reset(); fixture.auth.user = null;
  const r = new Runner(modules.SaveButton, { hackathonId: 'h', compact: true }); r.render();
  assert.equal(r.tree.props.to, '/login'); assert.equal(r.tree.props.state.from, '/?q=AI&page=3');
  fixture.auth.user = { _id: 'leader' };
  let saves = 0, removes = 0;
  Object.assign(fixture.registrations, { owner: 'leader', save: async () => { saves++; }, remove: async () => { removes++; } });
  window.confirm = () => { throw new Error('Native confirmation must not run'); };
  r.render();
  const control = () => find(r.tree, n => n.type === 'button');
  assert.equal(find(r.tree, n => n.type === 'svg').props.fill, 'none');
  await control().props.onClick(); assert.equal(saves, 1);
  fixture.registrations.savedIds.add('h');
  fixture.registrations.items = [{ _id: 'record', hackathonId: 'h', status: 'saved', hackathon: fixture.item }]; r.render();
  assert.equal(control().props['aria-pressed'], true);
  assert.equal(find(r.tree, n => n.type === 'svg').props.fill, 'currentColor');
  assert.match(control().props.className, /is-saved/);
  await control().props.onClick(); assert.equal(removes, 1);
  fixture.registrations.isPending = () => true; r.render();
  assert.equal(control().props.disabled, true); await control().props.onClick(); assert.equal(removes, 1);
  r.dispose();
});

test('Bookmark uses styled modal only for registered, archived or missing references; cancel and failure preserve data', async () => {
  for (const patch of [{ status: 'registered' }, { hackathon: { archived: true } }, { hackathon: null }]) {
    reset(); let removes = 0;
    Object.assign(fixture.registrations, { owner: 'leader', savedIds: new Set(['h']), items: [{ _id: 'r', hackathonId: 'h', status: 'saved', hackathon: fixture.item, ...patch }], remove: async () => { removes++; throw new Error('offline'); } });
    const r = new Runner(modules.SaveButton, { hackathonId: 'h', compact: true }); r.render();
    const control = () => find(r.tree, n => n.type === 'button');
    await control().props.onClick(); r.render(); assert.equal(removes, 0);
    let modal = find(r.tree, n => n.type === 'dialog'); assert.ok(modal); assert.equal(modal.props.onKeyDown.name, 'containDialogFocus');
    assert.match(text(modal), /Không thể hoàn tác/);
    if (patch.status) assert.match(text(modal), /không hủy đăng ký tại ban tổ chức/);
    modal.props.onCancel(event()); r.render(); assert.equal(find(r.tree, n => n.type === 'dialog'), undefined);
    await control().props.onClick(); r.render(); await button(find(r.tree, n => n.type === 'dialog'), 'Bỏ lưu').props.onClick(); await r.flush();
    assert.equal(removes, 1); assert.equal(find(r.tree, n => n.type === 'dialog'), undefined); assert.equal(control().props['aria-pressed'], true);
    fixture.registrations.owner = 'other'; r.render(); assert.equal(find(r.tree, n => n.type === 'dialog'), undefined); r.dispose();
  }
});

test('MB-T04 save success closes matching editor, duplicate submit sends once; failure preserves key', async () => {
  const r = await teamRunner(); click(button(r.tree, '+ Tạo Task')); r.render();
  const key = form(r.tree).key, request = deferred(); let count = 0;
  fixture.teamsApi.saveTask = () => { count++; return request.promise; };
  form(r.tree).props.onSubmit(event(payload)); form(r.tree).props.onSubmit(event(payload));
  assert.equal(count, 1); r.render(); assert.ok(find(r.tree, n => n.props?.type === 'submit' && n.props.busy));
  request.reject(new Error('offline')); await r.flush(); assert.equal(form(r.tree).key, key); assert.ok(find(r.tree, n => n.props?.message?.includes('Không kết nối')));
  fixture.teamsApi.saveTask = async () => {}; form(r.tree).props.onSubmit(event(payload)); await r.flush(); await r.flush(); assert.equal(form(r.tree), undefined); r.dispose();
});
test('MB-T04 status refresh and filters preserve mounted editor; counts filtered, progress global', async () => {
  const r = await teamRunner(); editCard(r); const key = form(r.tree).key;
  fixture.tasks = fixture.tasks.map(t => t._id === 'a' ? { ...t, status: 'in_progress' } : t);
  click(button(r.tree, 'Công khai')); await r.flush(); await r.flush();
  assert.equal(form(r.tree).key, key); assert.equal(find(r.tree, n => n.props?.name === 'title').props.defaultValue, 'Alpha');
  find(r.tree, n => n.props?.placeholder === 'Theo tiêu đề…').props.onChange({ target: { value: 'alpha' } }); r.render();
  find(r.tree, n => n.props?.type === 'checkbox').props.onChange({ target: { checked: true } }); r.render();
  assert.equal(form(r.tree).key, key); assert.equal(cards(r.tree).length, 1); assert.match(text(r.tree), /1\/3 hoàn thành \(33%\)/);
  assert.deepEqual(nodes(r.tree).filter(n => n.type === 'h2' && n.props.className?.includes('justify-between')).map(n => text(n)), ['Cần làm0', 'Đang thực hiện1', 'Chờ duyệt0', 'Hoàn thành0']);
  click(button(r.tree, 'Đặt lại')); r.render(); assert.equal(cards(r.tree).length, 3);
  click(button(r.tree, 'Hủy')); r.render(); assert.equal(form(r.tree), undefined); r.dispose();
});
test('MB-T04 pending edit blocks replacement, mode changes and close, and duplicate save submits once', async () => {
  const r = await teamRunner(); editCard(r);
  const request = deferred(); let calls = 0; fixture.teamsApi.saveTask = () => { calls++; return request.promise; };
  const key = form(r.tree).key;
  form(r.tree).props.onSubmit(event(payload)); form(r.tree).props.onSubmit(event(payload)); r.render();
  assert.equal(calls, 1); detailDialog(r.tree).props.onCancel(event()); r.render(); assert.ok(detailDialog(r.tree));
  click(button(r.tree, '+ Tạo Task')); r.render(); assert.equal(form(r.tree).key, key);
  request.resolve(); await r.flush(); await r.flush(); assert.equal(form(r.tree), undefined); assert.ok(detailDialog(r.tree)); r.dispose();
});
test('MB-T04 failed refresh retains editor; old mutation cannot affect a different team', async () => {
  const r = await teamRunner(); editCard(r); const key = form(r.tree).key;
  fixture.teamsApi.tasks = async () => { throw new Error('offline'); };
  click(button(r.tree, 'Công khai')); await r.flush(); await r.flush();
  assert.equal(form(r.tree).key, key); assert.ok(find(r.tree, n => n.props?.message?.includes('Không tải được đội')));
  const request = deferred(); fixture.teamsApi.saveTask = () => request.promise;
  form(r.tree).props.onSubmit(event(payload)); fixture.useParams = () => ({ id: 'other-team' }); r.render();
  request.reject({ response: { data: { message: 'stale request' } } }); await r.flush();
  assert.equal(form(r.tree), undefined); assert.ok(!find(r.tree, n => n.props?.message === 'stale request')); r.dispose();
});
test('MB-T04 Task focus respects motion preference and failed load aborts on disposal', async () => {
  const r = await teamRunner(); globalThis.window.matchMedia = () => ({ matches: false });
  click(button(r.tree, '+ Tạo Task')); r.render(); assert.equal(fixture.scroll.behavior, 'smooth'); assert.deepEqual(fixture.focus, { preventScroll: true }); r.dispose();
  const request = deferred(); fixture.teamsApi.detail = () => request.promise;
  const pending = new Runner(modules.TeamDetail); pending.render(); pending.dispose(); const old = pending.slots[0];
  request.resolve(fixture.team); await new Promise(resolve => setImmediate(resolve)); assert.equal(pending.slots[0], old);
  globalThis.window.matchMedia = () => ({ matches: true });
});
test('MB-T04 filters combine assignee/my work/overdue, done excluded, no-match/reset/empty', async () => {
  const r = await teamRunner();
  find(r.tree, n => n.props?.as === 'select' && n.props.value === '').props.onChange({ target: { value: 'member' } }); r.render();
  assert.equal(cards(r.tree).length, 2);
  find(r.tree, n => n.props?.type === 'checkbox').props.onChange({ target: { checked: true } }); r.render(); assert.match(text(r.tree), /Không có Task/);
  click(button(r.tree, 'Đặt lại bộ lọc')); r.render(); fixture.tasks = []; button(r.tree, 'Đặt lại');
  fixture.useParams = () => ({ id: 'empty' }); r.render(); await r.flush(); assert.match(text(r.tree), /Đội chưa có Task/); r.dispose();
});
test('MB-T05 member/assignee ProfileLink and optional email survive; member UI limits', async () => {
  const r = await teamRunner(); assert.equal(nodes(r.tree).filter(n => n.type?.name === 'ProfileLink').length, 2);
  assert.ok(!text(r.tree).includes('undefined')); assert.ok(nodes(r.tree).some(n => n.props?.member?.avatarColor === 'emerald'));
  fixture.auth.user = { _id: 'member' }; r.render(); await r.flush(); assert.equal(button(r.tree, '+ Tạo Task'), undefined); assert.equal(button(r.tree, 'Sửa'), undefined);
  openCard(r, 'Alpha future'); assert.equal(nodes(r.tree).filter(n => typeof n.props?.onClick === 'function' && text(n) === 'Gửi duyệt').length, 1); r.dispose();
});
test('team join management uses a private invite bar, matching public cards and confirms regeneration', async () => {
  for (const visibility of ['private', 'public']) {
    reset(); fixture.team.visibility = visibility;
    let statusCalls = 0, requestCalls = 0, created = 0, revoked = 0;
    fixture.teamsApi.inviteStatus = async () => { statusCalls++; return { hasActiveCode: false, expiresAt: null }; };
    fixture.teamsApi.joinRequests = async () => { requestCalls++; return []; };
    fixture.teamsApi.createInvite = async () => ({ inviteCode: `CODE${++created}`, expiresAt: new Date(Date.now() + 600000).toISOString() });
    fixture.teamsApi.revokeInvite = async () => { revoked++; };
    const r = new Runner(modules.TeamDetail); r.render(); await r.flush(); await r.flush();
    assert.match(text(r.tree), /Quản lý tham gia đội/);
    assert.equal(nodes(r.tree).filter(n => n.type === 'article' && n.props['aria-labelledby']?.startsWith('team-')).length, visibility === 'public' ? 2 : 1);
    assert.equal(statusCalls, 1); assert.equal(requestCalls, visibility === 'public' ? 1 : 0);
    if (visibility === 'public') assert.match(text(r.tree), /Chưa có yêu cầu tham gia/);
    else assert.ok(!text(r.tree).includes('Yêu cầu tham gia đội'));
    for (const removed of ['Mời thành viên bằng mã ở cả đội công khai và riêng tư.', 'Xem và duyệt yêu cầu từ người muốn tham gia đội công khai.', 'Chia sẻ mã mời hoặc duyệt thành viên mới cho đội.']) assert.ok(!text(r.tree).includes(removed));
    await click(button(r.tree, 'Tạo mã mời')); await r.flush(); assert.match(text(r.tree), /CODE1/);
    assert.ok(button(r.tree, 'Sao chép'));
    click(button(r.tree, 'Tạo mã mới')); r.render();
    assert.match(text(r.tree), /Tạo lại mã sẽ vô hiệu hóa mã mời hiện tại/); assert.equal(created, 1);
    click(button(r.tree, 'Hủy tạo lại')); r.render(); assert.equal(created, 1); assert.match(text(r.tree), /CODE1/);
    click(button(r.tree, 'Tạo mã mới')); r.render();
    await click(button(r.tree, 'Xác nhận tạo lại')); await r.flush(); assert.match(text(r.tree), /CODE2/);
    assert.ok(!button(r.tree, 'Xác nhận tạo lại'));
    assert.ok(!text(r.tree).includes('CODE1'));
    await click(button(r.tree, 'Hủy mã mời')); await r.flush(); assert.equal(revoked, 1);
    assert.ok(button(r.tree, 'Tạo mã mời')); r.dispose();
  }
  const r = await teamRunner(); fixture.auth.user = { _id: 'member' }; r.render(); await r.flush();
  assert.ok(!text(r.tree).includes('Quản lý tham gia đội')); r.dispose();
});

test('public invitation copy keeps manual fallback and reports successful clipboard write', async () => {
  reset(); fixture.team.visibility = 'public';
  const r = new Runner(modules.TeamDetail); r.render(); await r.flush(); await r.flush();
  await click(button(r.tree, 'Tạo mã mời')); await r.flush();
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  try {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async () => { throw new Error('denied'); } } } });
    await click(button(r.tree, 'Sao chép')); await r.flush();
    assert.ok(find(r.tree, n => n.props?.message === 'Không thể tự động sao chép. Hãy chọn và copy mã thủ công.'));
    let copied; globalThis.navigator.clipboard.writeText = async value => { copied = value; };
    await click(button(r.tree, 'Sao chép')); await r.flush();
    assert.equal(copied, 'A1B2C3'); assert.ok(button(r.tree, 'Đã sao chép ✓'));
    assert.equal(find(r.tree, n => n.props?.message === 'Không thể tự động sao chép. Hãy chọn và copy mã thủ công.'), undefined);
  } finally {
    r.dispose();
    if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator);
    else delete globalThis.navigator;
  }
});

test('public join requests count pending only and review errors preserve the actionable list', async () => {
  reset(); fixture.team.visibility = 'public';
  fixture.teamsApi.joinRequests = async () => [
    { _id: 'pending', user: { _id: 'candidate', name: '<Candidate>' }, status: 'pending', message: '<script>long text</script>', createdAt: '2026-12-26T00:00:00Z' },
    { _id: 'approved', user: null, status: 'approved', createdAt: '2026-12-25T00:00:00Z' },
  ];
  const r = new Runner(modules.TeamDetail); r.render(); await r.flush(); await r.flush();
  assert.match(text(r.tree), /1 chờ duyệt/);
  const calls = []; fixture.teamsApi.reviewJoinRequest = async (...args) => { calls.push(args); throw new Error('offline'); };
  await click(button(r.tree, 'Chấp nhận')); await r.flush();
  assert.deepEqual(calls, [['team', 'pending', 'approve']]);
  assert.ok(find(r.tree, n => n.props?.message === 'Không thể xử lý yêu cầu tham gia.'));
  fixture.teamsApi.reviewJoinRequest = async (...args) => { calls.push(args); };
  await click(button(r.tree, 'Từ chối')); await r.flush();
  assert.deepEqual(calls[1], ['team', 'pending', 'reject']); r.dispose();
});

test('CQ1-06 invite ignores A→B→A success/error/finally and blocks immediate double submit', async () => {
  const r = await teamRunner();
  const old = deferred(), current = deferred(); let calls = 0;
  fixture.teamsApi.createInvite = () => { calls++; return calls === 1 ? old.promise : current.promise; };
  const create = button(r.tree, 'Tạo mã mời');
  const first = click(create); click(create); assert.equal(calls, 1);
  fixture.useParams = () => ({ id: 'B' }); r.render(); await r.flush();
  fixture.useParams = () => ({ id: 'team' }); r.render(); await r.flush();
  const second = click(button(r.tree, 'Tạo mã mời')); r.render();
  old.resolve({ inviteCode: 'STALE', expiresAt: new Date(Date.now() + 600000).toISOString() });
  await first; await r.flush();
  assert.ok(!text(r.tree).includes('STALE')); assert.equal(button(r.tree, 'Tạo mã mời').props.busy, true);
  current.resolve({ inviteCode: 'CURRENT', expiresAt: new Date(Date.now() + 600000).toISOString() });
  await second; await r.flush(); assert.ok(text(r.tree).includes('CURRENT'));
  const revoke = deferred(); fixture.teamsApi.revokeInvite = () => revoke.promise;
  const revoking = click(button(r.tree, 'Hủy mã mời')); fixture.auth.sessionId.current++;
  r.render(); await r.flush(); revoke.reject({ response: { data: { message: 'stale revoke' } } });
  await revoking; await r.flush();
  assert.ok(!text(r.tree).includes('CURRENT')); assert.ok(!find(r.tree, n => n.props?.message === 'stale revoke'));
  r.dispose();
});
test('CQ1-06 invite status cannot overwrite creation; unmount and logout invalidate delayed operations', async () => {
  reset(); const status = deferred(); fixture.teamsApi.inviteStatus = () => status.promise;
  const r = new Runner(modules.TeamDetail); r.render(); await r.flush();
  await click(button(r.tree, 'Tạo mã mời')); await r.flush();
  status.resolve({ hasActiveCode: false, expiresAt: null }); await r.flush();
  assert.ok(text(r.tree).includes('A1B2C3'));
  const request = deferred(); fixture.teamsApi.createInvite = () => request.promise;
  click(button(r.tree, 'Tạo mã mới')); r.render();
  const generating = click(button(r.tree, 'Xác nhận tạo lại')); r.render();
  r.dispose(); const snapshot = r.slots.slice();
  request.reject(new Error('unmounted')); await generating;
  assert.deepEqual(r.slots, snapshot);
  const loggedOut = await teamRunner(); const delayed = deferred(); fixture.teamsApi.createInvite = () => delayed.promise;
  const pending = click(button(loggedOut.tree, 'Tạo mã mời'));
  fixture.auth.sessionId.current++; fixture.auth.user = null; // invalidate even before the next render
  delayed.resolve({ inviteCode: 'OTHER_SESSION', expiresAt: new Date(Date.now() + 600000).toISOString() });
  await pending; loggedOut.render(); await loggedOut.flush();
  assert.ok(!text(loggedOut.tree).includes('OTHER_SESSION')); loggedOut.dispose();
});
test('CQ1-06 visibility/review ignore late failures and new team remains usable', async () => {
  const r = await teamRunner(); const visibility = deferred(); let calls = 0;
  fixture.teamsApi.updateVisibility = () => { calls++; return visibility.promise; };
  const toggle = button(r.tree, 'Công khai'); const changing = click(toggle); click(toggle); assert.equal(calls, 1);
  fixture.useParams = () => ({ id: 'B' }); fixture.team = { ...fixture.team, visibility: 'public' };
  fixture.teamsApi.joinRequests = async () => [{ _id: 'request', status: 'pending', user: { name: 'Applicant' } }];
  r.render(); await r.flush(); await r.flush();
  const review = deferred(); fixture.teamsApi.reviewJoinRequest = () => review.promise;
  const reviewing = click(button(r.tree, 'Chấp nhận')); r.render();
  visibility.reject({ response: { data: { message: 'stale visibility' } } }); await changing; await r.flush();
  assert.ok(!find(r.tree, n => n.props?.message === 'stale visibility'));
  fixture.auth.sessionId.current++; r.render(); await r.flush();
  review.reject({ response: { data: { message: 'stale review' } } }); await reviewing; await r.flush();
  assert.ok(!find(r.tree, n => n.props?.message === 'stale review'));
  assert.equal(button(r.tree, 'Chấp nhận').props.disabled, false); r.dispose();
});
test('CQ1-06 current invite errors remain visible and visibility changes invalidate delayed invite creation', async () => {
  reset(); fixture.teamsApi.inviteStatus = async () => { throw new Error('status unavailable'); };
  const r = new Runner(modules.TeamDetail); r.render(); await r.flush(); await r.flush();
  assert.ok(find(r.tree, n => n.props?.message === 'Không tải được trạng thái mã mời.'));
  fixture.teamsApi.createInvite = async () => { throw new Error('offline'); };
  await click(button(r.tree, 'Tạo mã mời')); r.render();
  assert.ok(find(r.tree, n => n.props?.message === 'Không thể tạo mã mời.')); assert.equal(button(r.tree, 'Tạo mã mời').props.busy, false);
  const request = deferred(); fixture.teamsApi.createInvite = () => request.promise;
  const generating = click(button(r.tree, 'Tạo mã mời'));
  fixture.teamsApi.updateVisibility = async (id, visibility) => { fixture.team = { ...fixture.team, visibility }; };
  await click(button(r.tree, 'Công khai')); await r.flush(); await r.flush();
  request.resolve({ inviteCode: 'OLD_PRIVATE_CODE', expiresAt: new Date(Date.now() + 600000).toISOString() });
  await generating; await r.flush();
  await click(button(r.tree, 'Riêng tư')); await r.flush(); await r.flush();
  assert.ok(!text(r.tree).includes('OLD_PRIVATE_CODE')); assert.ok(button(r.tree, 'Tạo mã mời')); r.dispose();
});
test('MB-T01/F03 card supplies full query/page to its stretched link; detail accepts safe context and error-back', async () => {
  reset(); const card = new Runner(modules.HackathonCard, { item: fixture.item }); card.render();
  const links = nodes(card.tree).filter(n => n.props?.to === '/hackathons/h'); assert.equal(links.length, 1); assert.equal(links[0].props.state.fromSearch, '?q=AI&page=3');
  fixture.useLocation = () => ({ state: links[0].props.state }); const detail = new Runner(modules.HackathonDetail); detail.render(); await detail.flush();
  assert.equal(find(detail.tree, n => n.props?.to === '/?q=AI&page=3').props.to, '/?q=AI&page=3'); assert.equal(find(detail.tree, n => n.type?.name === 'EventHeader').props.isOpen, true);
  fixture.useLocation = () => ({ state: { fromSearch: 'https://example.com' } }); detail.render(); assert.ok(find(detail.tree, n => n.props?.to === '/'));
  fixture.getHackathon = async () => { throw new Error('offline'); }; fixture.useParams = () => ({ id: 'error' }); detail.render(); await detail.flush(); assert.ok(find(detail.tree, n => n.props?.message?.includes('Không thể kết nối'))); assert.ok(find(detail.tree, n => n.props?.to === '/'));
  card.dispose(); detail.dispose();
});

test('Offline cache shows a browser-stored Hackathon when the server is unavailable, then refreshes on retry', async () => {
  reset();
  const storage = (() => {
    const data = new Map();
    return { getItem: key => data.has(key) ? data.get(key) : null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key) };
  })();
  window.localStorage = storage;
  try {
    fixture.useParams = () => ({ id: 'cached' });
    fixture.getHackathon = async () => ({ ...fixture.item, _id: 'cached', title: 'Cached Hackathon' });
    const online = new Runner(modules.HackathonDetail);
    online.render(); await online.flush();
    assert.equal(find(online.tree, n => n.type?.name === 'EventHeader').props.item.title, 'Cached Hackathon');
    online.dispose();
    fixture.getHackathon = async () => { throw new Error('offline'); };
    const detail = new Runner(modules.HackathonDetail);
    detail.render(); await detail.flush();
    assert.equal(find(detail.tree, n => n.type?.name === 'EventHeader').props.item.title, 'Cached Hackathon');
    const notice = find(detail.tree, n => typeof n.props?.onRetry === 'function' && n.props?.savedAt !== undefined);
    assert.ok(notice);
    fixture.getHackathon = async () => ({ ...fixture.item, _id: 'cached', title: 'Fresh Hackathon' });
    notice.props.onRetry(); detail.render(); await detail.flush();
    assert.equal(find(detail.tree, n => typeof n.props?.onRetry === 'function' && n.props?.savedAt !== undefined), undefined);
    assert.equal(find(detail.tree, n => n.type?.name === 'EventHeader').props.item.title, 'Fresh Hackathon');
    detail.dispose();
  } finally {
    delete window.localStorage;
  }
});

test('Detail V2 recruitment stays lazy, loads once, refreshes and retries failure', async () => {
  reset(); let calls = 0;
  fixture.teamsApi.publicByHackathon = async () => { calls++; return []; };
  const r = new Runner(modules.HackathonDetail); r.render(); await r.flush();
  assert.equal(calls, 0);
  click(button(r.tree, 'Xem các đội tuyển thành viên')); r.render(); await r.flush();
  assert.equal(calls, 1); assert.match(text(r.tree), /Chưa có đội công khai/);
  assert.equal(button(r.tree, 'Xem các đội tuyển thành viên'), undefined);
  click(button(r.tree, 'Làm mới')); r.render(); await r.flush(); assert.equal(calls, 2);
  fixture.teamsApi.publicByHackathon = async () => { throw new Error('offline'); };
  click(button(r.tree, 'Làm mới')); r.render(); await r.flush();
  const error = find(r.tree, n => n.props?.message?.includes('Không tải được danh sách'));
  assert.equal(typeof error.props.onRetry, 'function');
  fixture.teamsApi.publicByHackathon = async () => [];
  error.props.onRetry(); r.render(); await r.flush();
  assert.equal(find(r.tree, n => n.props?.message?.includes('Không tải được danh sách')), undefined); r.dispose();
});

test('Detail V2 recruitment retains permissions, messages and failed request feedback', async () => {
  reset();
  fixture.teamsApi.publicByHackathon = async () => [
    { _id: 'member', name: 'My team', isMember: true },
    { _id: 'elsewhere', name: 'Other team', hasTeamInHackathon: true },
    { _id: 'pending', name: 'Pending team', myRequestStatus: 'pending' },
    { _id: 'rejected', name: 'Try again', myRequestStatus: 'rejected' },
  ];
  const r = new Runner(modules.HackathonDetail); r.render(); await r.flush();
  click(button(r.tree, 'Xem các đội tuyển thành viên')); r.render(); await r.flush();
  assert.ok(find(r.tree, n => n.props?.to === '/teams/member'));
  assert.match(text(r.tree), /Bạn đã thuộc một đội khác/); assert.match(text(r.tree), /Chờ Trưởng nhóm duyệt/);
  assert.equal(nodes(r.tree).filter(n => n.props?.onClick && text(n) === 'Gửi yêu cầu tham gia').length, 1);
  find(r.tree, n => n.props?.['aria-label'] === 'Lời nhắn cho đội Try again').props.onChange({ target: { value: ' hello ' } }); r.render();
  const request = deferred(); let sent;
  fixture.teamsApi.requestJoin = (id, message) => { sent = { id, message }; return request.promise; };
  click(button(r.tree, 'Gửi yêu cầu tham gia')); r.render();
  assert.deepEqual(sent, { id: 'rejected', message: 'hello' });
  assert.equal(button(r.tree, 'Gửi yêu cầu tham gia').props.disabled, true);
  request.reject(new Error('offline')); await r.flush();
  assert.ok(find(r.tree, n => n.props?.message?.includes('Không thể gửi yêu cầu')));
  assert.equal(find(r.tree, n => n.props?.['aria-label'] === 'Lời nhắn cho đội Try again').props.value, ' hello ');
  fixture.auth.user = null; r.render(); await r.flush();
  assert.equal(button(r.tree, 'Gửi yêu cầu tham gia'), undefined);
  assert.ok(find(r.tree, n => n.props?.to === '/login')); r.dispose();
});
test('MB-T06 Saved filters/status and shared Bookmark retain registration workflow', async () => {
  reset(); let reloads = 0, mutations = [];
  fixture.query = new URLSearchParams();
  fixture.registrations = { isPending: () => false, owner: 'leader:1', loaded: true, loading: false, error: '', items: [{ _id: 'r1', status: 'saved', hackathonId: 'h', hackathon: fixture.item }, { _id: 'r2', status: 'registered', hackathonId: 'old', hackathon: { ...fixture.item, title: 'Web', archived: true } }], reload() { reloads++; },
    async remove(id) { mutations.push(id); fixture.registrations.reload(); return true; } };
  // Context functions are destructured by the page, as they are in production.
  fixture.registrations.updateStatus = async (...args) => { mutations.push(args); fixture.registrations.reload(); return true; };
  const r = new Runner(modules.MyHackathons); r.render();
  assert.equal(nodes(r.tree).filter(n => n.type === 'article').length, 2);
  find(r.tree, n => n.props?.placeholder === 'Tìm kiếm Hackathon...').props.onChange({ target: { value: ' AI ' } }); r.render();
  const registered = find(r.tree, n => n.type === 'button' && text(n).startsWith('Đã đăng ký'));
  click(registered); r.render(); assert.match(text(r.tree), /Không tìm thấy Hackathon phù hợp/);
  click(button(r.tree, 'Đặt lại bộ lọc')); r.render();
  assert.equal(nodes(r.tree).filter(n => n.type === 'article').length, 1); // Reset preserves selected status tab.
  click(find(r.tree, n => n.type === 'button' && text(n).startsWith('Tất cả'))); r.render();
  assert.equal(nodes(r.tree).filter(n => n.type === 'article').length, 2);
  await click(button(r.tree, 'Đánh dấu đã đăng ký')); await r.flush();
  const bookmark = find(r.tree, n => n.type?.name === 'SaveButton' && n.props.hackathonId === 'h');
  assert.ok(bookmark); assert.equal(bookmark.props.compact, true);
  assert.equal(reloads, 1); assert.deepEqual(mutations, [['r1', 'registered']]); r.dispose();
});
test('CQ1-07 Saved handles 0/1/N pages, filter reset, mutation error/double-submit and owner change', async () => {
  reset(); fixture.query = new URLSearchParams();
  fixture.registrations = { isPending: () => false, owner: 'owner:1', items: [], loaded: true, loading: false, error: '' };
  const r = new Runner(modules.MyHackathons); r.render();
  assert.ok(find(r.tree, n => n.props?.title === 'Bạn chưa lưu Hackathon nào.'));
  fixture.registrations.items = [{ _id: 'r1', status: 'saved', hackathonId: 'h', hackathon: fixture.item }]; r.render();
  assert.equal(nodes(r.tree).filter(n => n.type === 'article').length, 1);
  const pagination = () => find(r.tree, n => n.props?.label === 'Phân trang Hackathon đã lưu');
  assert.equal(pagination().props.totalPages, 1);
  fixture.registrations.items = Array.from({ length: 25 }, (_, i) => ({ _id: `r${i}`, status: 'saved', hackathonId: `h${i}`, hackathon: { ...fixture.item, title: `Event ${i}` } })); r.render();
  assert.equal(nodes(r.tree).filter(n => n.type === 'article').length, 12); assert.equal(pagination().props.totalPages, 3);
  pagination().props.onNext(); r.render(); pagination().props.onNext(); r.render();
  assert.equal(nodes(r.tree).filter(n => n.type === 'article').length, 1);
  fixture.registrations.items = fixture.registrations.items.slice(0, 13); r.render(); assert.equal(pagination().props.page, 2);
  find(r.tree, n => n.props?.placeholder === 'Tìm kiếm Hackathon...').props.onChange({ target: { value: 'Event 0' } }); r.render();
  assert.equal(pagination().props.page, 1);
  const pending = deferred(); let calls = 0;
  fixture.registrations.updateStatus = () => { calls++; return pending.promise; }; r.render();
  const action = button(r.tree, 'Đánh dấu đã đăng ký'); const updating = click(action); assert.equal(calls, 1);
  pending.reject(new Error('offline')); await updating; await r.flush();
  assert.equal(nodes(r.tree).filter(n => n.type === 'article').length, 1); // Context owns error/rollback/duplicate protection.
  const old = deferred(); fixture.registrations.updateStatus = () => old.promise; r.render();
  const changing = click(button(r.tree, 'Đánh dấu đã đăng ký'));
  fixture.registrations = { ...fixture.registrations, owner: 'other:2', items: [] }; r.render();
  old.reject({ response: { data: { message: 'previous owner' } } }); await changing; await r.flush();
  assert.ok(!text(r.tree).includes('previous owner')); r.dispose();
});
test('CQ1-07 RegistrationsProvider eligibility, session identity, list cancellation and mutation reload', async () => {
  reset(); let reads = 0; const lists = [];
  fixture.registrationsApi.list = () => { reads++; const request = deferred(); lists.push(request); return request.promise; };
  const r = new Runner(modules.RegistrationsContext);
  const context = () => r.tree.props.value;
  fixture.auth.user = null; r.render(); assert.equal(reads, 0);
  fixture.auth.user = { _id: 'new', onboardingCompleted: false }; r.render(); assert.equal(reads, 0);
  fixture.auth.user = { _id: 'new', onboardingCompleted: true }; r.render(); assert.equal(reads, 1);
  fixture.auth.sessionId.current++; r.render(); assert.equal(reads, 2);
  lists[0].resolve([{ _id: 'stale', hackathonId: 'old', status: 'saved' }]); await r.flush(); assert.deepEqual(context().items, []);
  lists[1].resolve([{ _id: 'r', hackathonId: 'h', status: 'preparing' }]); await r.flush();
  assert.equal(context().items[0].status, 'saved');
  context().reload(); r.render(); assert.equal(reads, 3);
  fixture.registrationsApi.status = async (id, status) => ({ data: { data: { _id: id, hackathonId: 'h', status } } });
  assert.equal(await context().updateStatus('r', 'registered'), true); r.render(); assert.equal(reads, 4);
  lists[2].resolve([{ _id: 'r', hackathonId: 'h', status: 'saved' }]); await r.flush(); assert.equal(context().items[0].status, 'registered');
  const mutation = deferred(); fixture.registrationsApi.remove = () => mutation.promise;
  const removing = context().remove('r'); fixture.auth.sessionId.current++; r.render();
  mutation.resolve(); assert.equal(await removing, false); assert.deepEqual(context().items, []);
  const afterSwitch = lists.at(-1); fixture.auth.user = { _id: 'admin', role: 'admin' }; r.render();
  afterSwitch.reject(new Error('old session')); await r.flush(); assert.equal(context().error, '');
  lists.at(-1).resolve([]); await r.flush(); assert.equal(context().loaded, true);
  context().reload(); r.render(); const last = lists.at(-1); r.dispose();
  const before = r.slots.slice(); last.resolve([{ _id: 'late', hackathonId: 'h' }]); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(r.slots, before);
});
test('Bookmark provider synchronizes optimistic save/unsave and Undo across views, blocks duplicates and stale lists', async () => {
  reset();
  const initial = { _id: 'r', hackathonId: 'h', status: 'saved', hackathon: fixture.item };
  const lists = [];
  fixture.registrationsApi.list = () => { const value = deferred(); lists.push(value); return value.promise; };
  const r = new Runner(modules.RegistrationsContext); r.render(); lists[0].resolve([initial]); await r.flush();
  const context = () => r.tree.props.value;
  const notices = () => nodes(r.tree).filter(n => n.type?.name === 'RegistrationNotice');
  let removes = 0, creates = 0;
  const deleting = deferred(); fixture.registrationsApi.remove = () => { removes++; return deleting.promise; };
  context().reload(); r.render(); const staleList = lists.at(-1);
  const oldRemove = context().remove;
  const pending = oldRemove('r'); oldRemove('r'); context().updateStatus('r', 'registered'); r.render();
  assert.equal(removes, 1); assert.equal(context().isPending('h'), true);
  assert.equal(context().items.length, 0); assert.equal(context().savedIds.has('h'), false);
  fixture.registrations = context();
  const page = new Runner(modules.MyHackathons); page.render();
  assert.ok(find(page.tree, n => n.props?.title === 'Bạn chưa lưu Hackathon nào.'));
  const bookmark = new Runner(modules.SaveButton, { hackathonId: 'h', compact: true }); bookmark.render();
  assert.equal(find(bookmark.tree, n => n.type === 'button').props['aria-pressed'], false);
  assert.equal(find(bookmark.tree, n => n.type === 'button').props.disabled, true);
  staleList.resolve([initial]); await r.flush(); assert.equal(context().items.length, 0);
  deleting.resolve(); assert.equal(await pending, true); await r.flush();
  assert.equal(context().isPending('h'), false);
  const undoNotice = notices().find(n => n.props.canUndo); assert.ok(undoNotice);
  fixture.useLocation = () => ({ pathname: '/schedule', search: '' }); r.render(); // Undo survives navigation.
  const restoring = deferred(); fixture.registrationsApi.create = id => { creates++; assert.equal(id, 'h'); return restoring.promise; };
  const undo = undoNotice.props.onUndo(); undoNotice.props.onUndo(); r.render();
  assert.equal(creates, 1); assert.equal(context().savedIds.has('h'), true); assert.equal(context().items[0].status, 'saved');
  assert.equal(context().items[0].hackathon.title, initial.hackathon.title);
  lists.at(-1).resolve([]); await r.flush(); assert.equal(context().items.length, 1);
  restoring.resolve({ data: { data: { ...initial, _id: 'restored' } } }); await undo; await r.flush();
  assert.equal(context().items[0]._id, 'restored'); assert.equal(notices().some(n => n.props.canUndo), false);
  fixture.registrations = context(); page.render(); bookmark.render();
  assert.equal(nodes(page.tree).filter(n => n.type === 'article').length, 1);
  assert.equal(find(bookmark.tree, n => n.type === 'button').props['aria-pressed'], true);
  page.dispose(); bookmark.dispose(); r.dispose();
});

test('Bookmark provider rolls back failures independently, keeps registered status and ignores stale owners/unmount', async () => {
  reset();
  const a = { _id: 'a', hackathonId: 'h', status: 'registered', hackathon: fixture.item };
  const b = { _id: 'b', hackathonId: 'other', status: 'saved', hackathon: { ...fixture.item, _id: 'other' } };
  fixture.registrationsApi.list = async () => [a, b];
  const r = new Runner(modules.RegistrationsContext); r.render(); await r.flush();
  const context = () => r.tree.props.value;
  const notices = () => nodes(r.tree).filter(n => n.type?.name === 'RegistrationNotice');
  const removed = deferred(), status = deferred();
  fixture.registrationsApi.remove = () => removed.promise; fixture.registrationsApi.status = () => status.promise;
  const removing = context().remove('a').catch(() => {});
  const updating = context().updateStatus('b', 'registered'); r.render();
  assert.equal(context().items.length, 1); assert.equal(context().items[0].status, 'registered');
  removed.reject({ response: { data: { message: 'Unsave failed' } } }); await removing; await r.flush();
  assert.equal(context().items.find(i => i._id === 'a').status, 'registered');
  assert.equal(context().items.find(i => i._id === 'b').status, 'registered');
  assert.ok(notices().find(n => n.props.notice.error && n.props.notice.message === 'Unsave failed'));
  assert.equal(notices().some(n => n.props.canUndo), false);
  status.resolve({ data: { data: { ...b, status: 'registered' } } }); await updating; r.render();
  // A stale component handler cannot mutate the next account's resources.
  const oldRemove = context().remove;
  fixture.auth.sessionId.current++; r.render(); await r.flush();
  assert.equal(await oldRemove('a'), false);
  const late = deferred(); fixture.registrationsApi.remove = () => late.promise;
  const changing = context().remove('a'); fixture.auth.sessionId.current++; r.render();
  late.reject(new Error('previous session')); assert.equal(await changing, false); await r.flush();
  assert.equal(notices().length, 0);
  const unmounted = deferred(); fixture.registrationsApi.remove = () => unmounted.promise;
  const leaving = context().remove('a'); r.dispose(); const before = r.slots.slice();
  unmounted.resolve(); assert.equal(await leaving, false); assert.deepEqual(r.slots, before);
  let calls = 0; fixture.registrationsApi.create = async () => { calls++; };
  assert.equal(await context().save('new'), false); assert.equal(calls, 0);
});

test('Bookmark provider handles failed save/Undo, 409 reconciliation, obsolete Undo and irreversible records', async () => {
  reset(); let serverItems = [], creates = 0, reads = 0;
  fixture.registrationsApi.list = async () => { reads++; return serverItems; };
  const r = new Runner(modules.RegistrationsContext); r.render(); await r.flush();
  const context = () => r.tree.props.value;
  const notices = () => nodes(r.tree).filter(n => n.type?.name === 'RegistrationNotice');
  const failed = deferred(); fixture.registrationsApi.create = () => { creates++; return failed.promise; };
  const first = context().save('h').catch(() => {}); context().save('h'); r.render();
  assert.equal(creates, 1); assert.equal(context().savedIds.has('h'), true);
  serverItems = [{ _id: 'r', hackathonId: 'h', status: 'saved', hackathon: fixture.item }];
  failed.reject({ response: { status: 409, data: { message: 'Already saved' } } }); await first;
  r.render(); assert.equal(context().savedIds.has('h'), false); await r.flush();
  assert.equal(context().savedIds.has('h'), true); assert.ok(notices().find(n => n.props.notice.error));
  fixture.registrationsApi.remove = async () => { serverItems = []; };
  await context().remove('r'); await r.flush(); const undo = notices().find(n => n.props.canUndo);
  fixture.registrationsApi.create = async () => { throw new Error('offline'); };
  const readsBeforeFailure = reads;
  await undo.props.onUndo(); r.render(); assert.equal(context().savedIds.has('h'), false);
  assert.ok(notices().find(n => n.props.canUndo)); await r.flush();
  assert.equal(reads, readsBeforeFailure); assert.equal(context().error, '');
  fixture.registrationsApi.create = async () => {
    creates++; serverItems = [{ _id: 'new', hackathonId: 'h', status: 'saved', hackathon: fixture.item }];
    return { data: { data: serverItems[0] } };
  };
  await context().save('h'); await r.flush(); const count = creates;
  await undo.props.onUndo(); assert.equal(creates, count); // Old Undo cannot overwrite a newer action.
  for (const item of [{ ...serverItems[0], status: 'registered' }, { ...serverItems[0], hackathon: { archived: true } }, { ...serverItems[0], hackathon: null }]) {
    serverItems = [item]; context().reload(); r.render(); await r.flush(); await context().remove(item._id); await r.flush();
    assert.equal(notices().some(n => n.props.canUndo), false);
  }
  r.dispose();
});

test('Bookmark state updates an open Calendar after unsave, rollback, Undo and registration status changes', async () => {
  reset();
  const hackathon = { ...fixture.item, registrationDeadline: new Date().toISOString() };
  const item = { _id: 'r', hackathonId: 'h', status: 'saved', hackathon };
  fixture.registrations = { loaded: true, items: [item] };
  fixture.loadCalendar = async () => ({ saved: [{ registrationId: 'stale', status: 'saved', hackathon }], teams: [], tasks: [] });
  const r = new Runner(modules.Schedule); r.render(); await r.flush();
  const eventLinks = () => nodes(r.tree).filter(n => n.props?.event?.hackathonId === 'h');
  assert.ok(eventLinks().length > 0);
  fixture.registrations.items = []; r.render(); assert.equal(eventLinks().length, 0);
  fixture.registrations.items = [item]; r.render(); assert.ok(eventLinks().length > 0);
  fixture.registrations.items = [{ ...item, status: 'registered' }]; r.render();
  assert.ok(nodes(r.tree).some(n => n.props?.event?.status === 'registered'));
  r.dispose();
});

test('MB-T03 Teams combobox filters saved/registered hackathons, excludes archived, removes pagination', async () => {
  reset();
  fixture.registrations = {
    items: [
      { _id: 'r1', hackathonId: 'h1', status: 'saved', hackathon: { _id: 'h1', title: 'AI Summit', archived: false } },
      { _id: 'r2', hackathonId: 'h2', status: 'registered', hackathon: { _id: 'h2', title: 'Web Fest', archived: false } },
      { _id: 'r3', hackathonId: 'h3', status: 'saved', hackathon: { _id: 'h3', title: 'Old Archived', archived: true } },
    ],
    loading: false,
    error: '',
    reload() {},
  };
  const r = new Runner(modules.Teams); r.render(); await r.flush();
  assert.ok(!text(r.tree).includes('Trang 1/'));
  const combo = find(r.tree, n => n.props?.role === 'combobox');
  combo.props.onFocus(); r.render();
  assert.equal(nodes(r.tree).filter(n => n.props?.role === 'option').length, 2);
  assert.ok(!text(r.tree).includes('Old Archived'));
  combo.props.onChange({ target: { value: 'web' } }); r.render();
  const options = nodes(r.tree).filter(n => n.props?.role === 'option');
  assert.equal(options.length, 1);
  assert.match(text(options[0]), /Web Fest/);
  options[0].props.onMouseDown({ preventDefault() {} }); r.render();
  assert.equal(find(r.tree, n => n.props?.name === 'hackathonId').props.value, 'h2');
  r.dispose();
});
test('MB-T01 Filters submit trims values/resets page and summary; reset clears query', () => {
  reset(); const r = new Runner(modules.Filters); r.render(); assert.match(text(r.tree), /Đang lọc: Tên: “AI”/);
  find(r.tree, n => n.type === 'form').props.onSubmit(event({ q: ' Web ', topic: ' AI ', format: '', openOnly: 'true' })); r.render(); assert.equal(fixture.query.toString(), 'q=Web&topic=AI&openOnly=true');
  click(button(r.tree, 'Đặt lại')); r.render(); assert.equal(fixture.query.toString(), ''); r.dispose();
});

test('UI2 join preserves validation, busy cancel protection, failure and successful navigation', async () => {
  reset(); const r = new Runner(modules.Teams); r.render(); await r.flush();
  click(button(r.tree, 'Tham gia đội')); r.render();
  const dialog = () => find(r.tree, n => n.type === 'dialog');
  const joinForm = () => find(dialog(), n => n.type === 'form');
  assert.equal(fixture.modal, true); assert.equal(document.body.style.overflow, 'hidden');
  let calls = 0; const pending = deferred();
  fixture.teamsApi.join = code => { calls++; assert.equal(code, 'ABC123'); return pending.promise; };
  await joinForm().props.onSubmit(event({})); r.render(); assert.equal(calls, 0);
  find(dialog(), n => n.props?.name === 'inviteCode').props.onChange({ target: { value: 'abc123' } }); r.render();
  const submit = joinForm().props.onSubmit(event({})); r.render(); assert.equal(calls, 1);
  let prevented = false;
  dialog().props.onCancel({ preventDefault() { prevented = true; } }); r.render();
  assert.equal(prevented, true); assert.ok(dialog());
  assert.equal(find(dialog(), n => n.props?.['aria-label'] === 'Đóng').props.disabled, true);
  pending.reject({ response: { data: { message: 'Mã đã hết hạn' } } }); await submit; r.render();
  assert.equal(find(dialog(), n => n.type?.name === 'ErrorMessage').props.message, 'Mã đã hết hạn');
  assert.equal(find(dialog(), n => n.props?.name === 'inviteCode').props.value, 'ABC123');
  fixture.teamsApi.join = async () => fixture.team;
  await joinForm().props.onSubmit(event({})); r.render();
  assert.ok(find(dialog(), n => n.props?.to === '/teams/team'));
  dialog().props.onCancel({ preventDefault() {} }); r.render();
  assert.equal(dialog(), undefined); assert.equal(fixture.modal, false);
  assert.equal(document.body.style.overflow, ''); r.dispose();
});
test('MB-T02 Admin form reduced motion/focus, validation, failure, edit save and cancel', async () => {
  reset(); let saved = 0, cancelled = 0, calls = [];
  const r = new Runner(modules.HackathonForm, { item: fixture.item, onSaved: () => saved++, onCancel: () => cancelled++ }); r.render();
  assert.equal(fixture.scroll.behavior, 'instant'); assert.deepEqual(fixture.focus, { preventScroll: true });
  assert.equal(find(r.tree, n => n.props?.name === 'title').props.defaultValue, 'AI');
  const input = { title: 'AI', sourceUrl: '', registrationDeadline: '2030-02-01', startDate: '2030-01-01', endDate: '' };
  fixture.saveHackathon = async (...args) => calls.push(args);
  await form(r.tree).props.onSubmit(event(input)); r.render(); assert.match(find(r.tree, n => n.type?.name === 'ErrorMessage').props.message, /Hạn đăng ký phải/); assert.equal(calls.length, 0);
  input.registrationDeadline = '2029-01-01'; fixture.saveHackathon = async () => { throw new Error('offline'); };
  await form(r.tree).props.onSubmit(event(input)); r.render(); assert.match(find(r.tree, n => n.type?.name === 'ErrorMessage').props.message, /Không thể kết nối/); assert.equal(saved, 0);
  fixture.saveHackathon = async (...args) => calls.push(args); await form(r.tree).props.onSubmit(event(input)); r.render();
  assert.equal(saved, 1); assert.equal(calls[0][1], 'h'); assert.equal(calls[0][0].sourceUrl, null);
  click(button(r.tree, 'Hủy')); assert.equal(cancelled, 1); r.dispose();
});


test('MyTasks modal status action refreshes filtered results, preserves queries and blocks duplicates', async () => {
  reset(); fixture.query = new URLSearchParams('status=todo');
  let status = 'todo', reads = 0, writes = 0;
  fixture.getMyTasks = async params => { reads++; return { items: params.status && params.status !== status ? [] : [{ ...fixture.tasks[0], status, teamId: 'team' }], teams: [], total: status === 'todo' ? 1 : 0, page: 1, limit: 20, asOf: '2026-12-24T00:00:00Z', summary: { overdue: 1, total: 1, todo: status === 'todo' ? 1 : 0, in_progress: status === 'in_progress' ? 1 : 0, in_review: 0, done: 0, completionRate: 0 } }; };
  const r = new Runner(modules.MyTasks); r.render(); await r.flush();
  const card = find(r.tree, n => n.type?.name === 'PersonalTaskItem');
  card.props.onDetails('a'); r.render();
  const detail = find(r.tree, n => n.type?.name === 'PersonalTaskDetail'); assert.ok(detail);
  const request = deferred(); fixture.teamsApi.status = () => { writes++; return request.promise; };
  const running = detail.props.onStatus(card.props.task, 'in_progress', 'Updated');
  detail.props.onStatus(card.props.task, 'in_progress', 'Updated'); assert.equal(writes, 1);
  status = 'in_progress'; request.resolve(); await running; await r.flush(); await r.flush();
  assert.ok(reads >= 2); assert.equal(fixture.query.get('status'), 'todo');
  assert.equal(find(r.tree, n => n.type?.name === 'PersonalTaskItem'), undefined);
  assert.equal(find(r.tree, n => n.type?.name === 'PersonalTaskDetail'), undefined); r.dispose();
});


test('MyTasks overdue summary uses global count and reuses deadline filter with page reset', async () => {
  reset(); fixture.query = new URLSearchParams('page=2&status=todo&q=Alpha');
  fixture.useSearchParams = () => [fixture.query, value => { fixture.query = new URLSearchParams(typeof value === 'function' ? value(fixture.query) : value); }];
  const reads = [];
  fixture.getMyTasks = async params => {
    reads.push(params);
    return { items: [], teams: [], total: 45, page: params.page, limit: 20,
      summary: { total: 90, todo: 45, in_progress: 20, in_review: 15, done: 10, overdue: 32, completionRate: 11 } };
  };
  const r = new Runner(modules.MyTasks); r.render(); await r.flush();
  const overview = find(r.tree, n => n.type === 'dl');
  assert.equal(overview.props.children.length, 6);
  assert.ok(!overview.props.className.includes('grid-cols-5'));
  const card = overview.props.children.find(n => text(n).includes('Quá hạn'));
  assert.ok(text(card).includes('32'));
  click(button(r.tree, 'Quá hạn')); r.render(); await r.flush();
  assert.equal(fixture.query.get('deadline'), 'overdue');
  assert.equal(fixture.query.get('page'), null);
  assert.equal(reads.at(-1).page, 1);
  assert.equal(reads.at(-1).deadline, 'overdue');
  assert.equal(reads.at(-1).status, 'todo');
  assert.equal(reads.at(-1).q, 'Alpha');
  assert.equal(button(r.tree, 'Quá hạn').props['aria-pressed'], true);
  r.dispose();
});

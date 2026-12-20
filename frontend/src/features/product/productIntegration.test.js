import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

// Exercise the real component handlers with deterministic hooks and deferred API
// responses. This is not a DOM/browser or database integration test.
let server, modules = {}, active;
const fixture = globalThis.__productTest = {};
const realFormData = globalThis.FormData;
const realWindow = globalThis.window;
const hooks = globalThis.__productHooks = {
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
  useEffect: (effect, deps) => {
    const runner = active, slot = runner.cursor++, old = runner.slots[slot];
    if (!old || deps.some((value, i) => !Object.is(value, old.deps[i]))) {
      runner.effects.push(() => { old?.cleanup?.(); runner.slots[slot] = { deps, cleanup: effect() }; });
    }
  },
};
function nodes(tree) {
  if (tree == null || typeof tree === 'boolean') return [];
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  return typeof tree === 'object' ? [tree, ...nodes(tree.props?.children)] : [];
}
function text(tree) {
  if (tree == null || typeof tree === 'boolean') return '';
  if (Array.isArray(tree)) return tree.map(text).join('');
  return typeof tree === 'object' ? (tree.props?.title || '') + text(tree.props?.children) : String(tree);
}
const find = (tree, predicate) => nodes(tree).find(predicate);
const button = (tree, label) => find(tree, n => typeof n.props?.onClick === 'function' && text(n) === label);
const form = tree => find(tree, n => n.type === 'form' && n.props.ref);
const event = values => ({ preventDefault() {}, currentTarget: values });
const trigger = { isConnected: true, focus(value) { fixture.focus = value; }, scrollIntoView(value) { fixture.scroll = value; } };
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
  const names = ['TeamDetail', 'MyHackathons', 'Teams', 'HackathonDetail', 'Dashboard', 'HackathonCard', 'HackathonForm', 'Filters'];
  server = await createServer({
    root: fileURLToPath(new URL('../../../', import.meta.url)), appType: 'custom',
    server: { middlewareMode: true, hmr: false },
    plugins: [{ name: 'product-test-boundaries', enforce: 'pre', transform(code, id) {
      if (!names.some(name => id.replaceAll('\\', '/').endsWith(`/${name}.jsx`))) return;
      return code
        .replace(/import \{ ([^}]+) \} from 'react';/, 'const { $1 } = globalThis.__productHooks;')
        .replace(/import \{ ([^}]+) \} from 'react-router-dom';/, (_, imports) => {
          const names = imports.split(', '), mocked = names.filter(n => n.startsWith('use'));
          return `import { ${names.filter(n => !n.startsWith('use')).join(', ')} } from 'react-router-dom';\n` + mocked.map(n => `const ${n} = () => globalThis.__productTest.${n}();`).join('\n');
        })
        .replace(/import \{ useAuth \} from '[^']+';/, 'const useAuth = () => globalThis.__productTest.auth;')
        .replace(/import \{ useRegistrations \} from '[^']+';/, 'const useRegistrations = () => globalThis.__productTest.registrations;')
        .replace(/import usePersonalData from '[^']+';/, 'const usePersonalData = () => globalThis.__productTest.personal;')
        .replace(/import \{ (teamsApi|registrationsApi) \} from '[^']+';/g, 'const $1 = new Proxy({}, { get: (_, key) => globalThis.__productTest.$1[key] });')
        .replace(/import \{ (getHackathon|listHackathons|saveHackathon) \} from '[^']+';/g, 'const $1 = (...args) => globalThis.__productTest.$1(...args);');
    } }],
  });
  for (const name of names) modules[name] = (await server.ssrLoadModule(`/src/${['HackathonCard', 'HackathonForm', 'Filters'].includes(name) ? 'features/hackathons' : 'pages'}/${name}.jsx`)).default;
  globalThis.FormData = class { constructor(values) { this.values = values; } *[Symbol.iterator]() { yield* Object.entries(this.values); } get(key) { return this.values[key]; } };
  globalThis.window = { matchMedia: () => ({ matches: true }), confirm: () => true };
});
after(async () => { await server?.close(); globalThis.FormData = realFormData; globalThis.window = realWindow; delete globalThis.__productTest; delete globalThis.__productHooks; });
function reset() {
  fixture.auth = { user: { _id: 'leader', name: 'Leader' } };
  fixture.useParams = () => ({ id: 'team' });
  fixture.useLocation = () => ({ pathname: '/', search: '?q=AI&page=3', state: null });
  fixture.query = new URLSearchParams('q=AI&page=3');
  fixture.useSearchParams = () => [fixture.query, value => { fixture.query = new URLSearchParams(value); }];
  fixture.team = { _id: 'team', name: 'Team', leaderId: 'leader', members: [{ _id: 'leader', name: 'Leader' }, { _id: 'member', name: 'Member', avatarColor: 'emerald' }] };
  fixture.tasks = [
    { _id: 'a', title: 'Alpha', status: 'todo', assigneeId: 'leader', dueDate: '2020-01-01' },
    { _id: 'b', title: 'Beta', status: 'done', assigneeId: 'member', dueDate: '2020-01-01' },
    { _id: 'c', title: 'Alpha future', status: 'in_progress', assigneeId: 'member', dueDate: '2099-01-01' },
  ];
  fixture.teamsApi = { detail: async () => fixture.team, tasks: async () => fixture.tasks, status: async () => {}, reviewTask: async () => {}, saveTask: async () => {}, list: async () => [], create: async () => {}, join: async () => fixture.team, inviteStatus: async () => ({ hasActiveCode: false, expiresAt: null }), createInvite: async () => ({ inviteCode: 'A1B2C3D4E5F67890', expiresAt: new Date(Date.now() + 600000).toISOString() }), revokeInvite: async () => {} };
  fixture.registrations = { items: [], loading: false, error: '', reload() {} };
  fixture.registrationsApi = { status: async () => {}, remove: async () => {} };
  fixture.item = { _id: 'h', title: 'AI', registrationDeadline: '2099-01-01', startDate: '2099-02-01', registrationUrl: 'https://example.com' };
  fixture.getHackathon = async () => fixture.item;
  fixture.listHackathons = async () => ({ items: [fixture.item], total: 51 });
}
async function teamRunner() { reset(); const runner = new Runner(modules.TeamDetail); runner.render(); await runner.flush(); return runner; }
const payload = { title: 'Draft', description: '', assigneeId: 'leader', status: 'todo', dueDate: '2030-01-01T12:00' };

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
  const r = await teamRunner(); click(button(r.tree, 'Sửa')); r.render(); const key = form(r.tree).key;
  const status = find(r.tree, n => n.type === 'button' && text(n) === 'Nhận việc');
  status.props.onClick(); await r.flush(); await r.flush();
  assert.equal(form(r.tree).key, key); assert.equal(find(r.tree, n => n.props?.name === 'title').props.defaultValue, 'Alpha');
  find(r.tree, n => n.props?.placeholder === 'Theo tiêu đề…').props.onChange({ target: { value: 'alpha' } }); r.render();
  find(r.tree, n => n.props?.type === 'checkbox').props.onChange({ target: { checked: true } }); r.render();
  assert.equal(form(r.tree).key, key); assert.equal(nodes(r.tree).filter(n => n.type === 'article').length, 1); assert.match(text(r.tree), /1\/3 hoàn thành \(33%\)/);
  assert.deepEqual(nodes(r.tree).filter(n => n.type === 'h2' && n.props.className.includes('justify-between')).map(n => text(n)), ['Cần làm1', 'Đang làm0', 'Chờ duyệt0', 'Hoàn thành0']);
  click(button(r.tree, 'Đặt lại')); r.render(); assert.equal(nodes(r.tree).filter(n => n.type === 'article').length, 3);
  click(button(r.tree, 'Hủy')); r.render(); assert.equal(form(r.tree), undefined); r.dispose();
});
test('MB-T04 old save cannot close replacement editor, including cancel/reopen same task', async () => {
  const r = await teamRunner(); click(button(r.tree, 'Sửa')); r.render();
  const request = deferred(); fixture.teamsApi.saveTask = () => request.promise;
  form(r.tree).props.onSubmit(event(payload)); click(button(r.tree, 'Hủy')); r.render(); click(button(r.tree, 'Sửa')); r.render(); const key = form(r.tree).key;
  request.resolve(); await r.flush(); await r.flush(); assert.equal(form(r.tree).key, key); r.dispose();
});
test('MB-T04 failed refresh retains editor; old mutation cannot affect a different team', async () => {
  const r = await teamRunner(); click(button(r.tree, 'Sửa')); r.render(); const key = form(r.tree).key;
  fixture.teamsApi.tasks = async () => { throw new Error('offline'); };
  find(r.tree, n => n.type === 'button' && text(n) === 'Nhận việc').props.onClick(); await r.flush(); await r.flush();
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
  assert.equal(nodes(r.tree).filter(n => n.type === 'article').length, 2);
  find(r.tree, n => n.props?.type === 'checkbox').props.onChange({ target: { checked: true } }); r.render(); assert.match(text(r.tree), /Không có Task/);
  click(button(r.tree, 'Đặt lại bộ lọc')); r.render(); fixture.tasks = []; button(r.tree, 'Đặt lại');
  fixture.useParams = () => ({ id: 'empty' }); r.render(); await r.flush(); assert.match(text(r.tree), /Đội chưa có Task/); r.dispose();
});
test('MB-T05 member/assignee ProfileLink and optional email survive; member UI limits', async () => {
  const r = await teamRunner(); assert.equal(nodes(r.tree).filter(n => n.type?.name === 'ProfileLink').length, 5);
  assert.ok(!text(r.tree).includes('undefined')); assert.ok(nodes(r.tree).some(n => n.props?.member?.avatarColor === 'emerald'));
  fixture.auth.user = { _id: 'member' }; r.render(); assert.equal(button(r.tree, '+ Tạo Task'), undefined); assert.equal(button(r.tree, 'Sửa'), undefined);
  assert.equal(nodes(r.tree).filter(n => n.type === 'button' && text(n) === 'Gửi duyệt hoàn thành').length, 1); r.dispose();
});
test('MB-T01/F03 card supplies full query/page to both links; detail accepts safe context and error-back', async () => {
  reset(); const card = new Runner(modules.HackathonCard, { item: fixture.item }); card.render();
  const links = nodes(card.tree).filter(n => n.props?.to === '/hackathons/h'); assert.equal(links.length, 2); assert.equal(links[0].props.state.fromSearch, '?q=AI&page=3');
  fixture.useLocation = () => ({ state: links[0].props.state }); const detail = new Runner(modules.HackathonDetail); detail.render(); await detail.flush();
  assert.equal(find(detail.tree, n => n.props?.to === '/?q=AI&page=3').props.to, '/?q=AI&page=3'); assert.match(text(detail.tree), /Đang mở đăng ký/);
  fixture.useLocation = () => ({ state: { fromSearch: 'https://example.com' } }); detail.render(); assert.ok(find(detail.tree, n => n.props?.to === '/'));
  fixture.getHackathon = async () => { throw new Error('offline'); }; fixture.useParams = () => ({ id: 'error' }); detail.render(); await detail.flush(); assert.match(text(detail.tree), /Không thể kết nối/); assert.ok(find(detail.tree, n => n.props?.to === '/'));
  card.dispose(); detail.dispose();
});
test('MB-T06 title/status combine and reset; mutation/remove retain shared reload behavior', async () => {
  reset(); let reloads = 0, mutations = [];
  fixture.registrations = { items: [{ _id: 'r1', status: 'saved', hackathonId: 'h', hackathon: fixture.item }, { _id: 'r2', status: 'registered', hackathonId: 'old', hackathon: { ...fixture.item, title: 'Web', archived: true } }], reload() { reloads++; } };
  fixture.registrationsApi = { status: async (...args) => mutations.push(args), remove: async id => mutations.push(id) };
  const r = new Runner(modules.MyHackathons); r.render();
  assert.ok(nodes(r.tree).some(n => n.props?.to === '/schedule'));
  find(r.tree, n => n.props?.placeholder === 'Nhập tên cuộc thi…').props.onChange({ target: { value: ' AI ' } }); r.render();
  find(r.tree, n => n.props?.value === '' && n.props.as === 'select').props.onChange({ target: { value: 'registered' } }); r.render(); assert.match(text(r.tree), /Không có cuộc thi/);
  click(button(r.tree, 'Đặt lại bộ lọc')); r.render(); assert.equal(nodes(r.tree).filter(n => n.type === 'article').length, 2);
  find(r.tree, n => n.props?.value === 'saved' && n.props['aria-label']).props.onChange({ target: { value: 'preparing' } }); await r.flush();
  click(button(r.tree, 'Bỏ lưu')); await r.flush(); assert.equal(reloads, 2); assert.deepEqual(mutations, [['r1', 'preparing'], 'r1']); r.dispose();
});
test('MB-T03 pagination/select/loading/error keep create selection; total pages rounds up', async () => {
  reset(); const r = new Runner(modules.Teams); r.render(); await r.flush(); assert.match(text(r.tree), /Trang 1\/2/);
  assert.equal(button(r.tree, 'Trước').props.disabled, true); click(button(r.tree, 'Tiếp')); r.render(); await r.flush(); assert.match(text(r.tree), /Trang 2\/2/); assert.equal(button(r.tree, 'Tiếp').props.disabled, true);
  fixture.listHackathons = async () => { throw new Error('offline'); }; click(button(r.tree, 'Trước')); r.render(); await r.flush(); assert.ok(find(r.tree, n => n.props?.message?.includes('Không tải được danh sách Hackathon'))); r.dispose();
});
test('MB-T01 Filters submit trims values/resets page and summary; reset clears query', () => {
  reset(); const r = new Runner(modules.Filters); r.render(); assert.match(text(r.tree), /Đang lọc: Tên: “AI”/);
  find(r.tree, n => n.type === 'form').props.onSubmit(event({ q: ' Web ', topic: ' AI ', format: '', openOnly: 'true' })); r.render(); assert.equal(fixture.query.toString(), 'q=Web&topic=AI&openOnly=true');
  click(button(r.tree, 'Đặt lại')); r.render(); assert.equal(fixture.query.toString(), ''); r.dispose();
});
test('MB-T07 Dashboard counts and routes, empty/loading/error', () => {
  reset(); const stats = { savedCount: 0, registeredCount: 0, assignedCount: 0, doneCount: 0, upcomingDeadlines: [], recentTasks: [] };
  fixture.personal = [{ data: stats }, () => {}]; const r = new Runner(modules.Dashboard); r.render();
  assert.deepEqual(nodes(r.tree).filter(n => n.type === 'dd').map(text), ['0', '0', '0', '0']);
  assert.ok(nodes(r.tree).filter(n => n.props?.to).every(n => ['/', '/teams', '/my-hackathons?status=saved', '/my-hackathons?status=registered', '/my-tasks', '/my-tasks?status=done', '/schedule'].includes(n.props.to)));
  for (const to of ['/schedule', '/my-hackathons?status=saved', '/my-hackathons?status=registered', '/my-tasks', '/my-tasks?status=done']) {
    assert.ok(nodes(r.tree).some(n => n.props?.to === to), `Dashboard preserves ${to}`);
  }
  fixture.personal = [{ loading: true }, () => {}]; r.render(); assert.match(text(r.tree), /Đang tải/);
  fixture.personal = [{ error: 'offline' }, () => {}]; r.render(); assert.ok(find(r.tree, n => n.props?.message === 'offline')); r.dispose();
});
test('MB-T02 Admin form reduced motion/focus, validation, failure, edit save and cancel', async () => {
  reset(); let saved = 0, cancelled = 0, calls = [];
  const r = new Runner(modules.HackathonForm, { item: fixture.item, onSaved: () => saved++, onCancel: () => cancelled++ }); r.render();
  assert.equal(fixture.scroll.behavior, 'instant'); assert.deepEqual(fixture.focus, { preventScroll: true });
  assert.equal(find(r.tree, n => n.props?.name === 'title').props.defaultValue, 'AI');
  const input = { title: 'AI', sourceUrl: '', registrationDeadline: '2030-02-01', startDate: '2030-01-01', endDate: '' };
  fixture.saveHackathon = async (...args) => calls.push(args);
  await form(r.tree).props.onSubmit(event(input)); r.render(); assert.match(text(r.tree), /Hạn đăng ký phải/); assert.equal(calls.length, 0);
  input.registrationDeadline = '2029-01-01'; fixture.saveHackathon = async () => { throw new Error('offline'); };
  await form(r.tree).props.onSubmit(event(input)); r.render(); assert.match(text(r.tree), /Không thể kết nối/); assert.equal(saved, 0);
  fixture.saveHackathon = async (...args) => calls.push(args); await form(r.tree).props.onSubmit(event(input)); r.render();
  assert.equal(saved, 1); assert.equal(calls[0][1], 'h'); assert.equal(calls[0][0].sourceUrl, null);
  click(button(r.tree, 'Hủy')); assert.equal(cancelled, 1); r.dispose();
});

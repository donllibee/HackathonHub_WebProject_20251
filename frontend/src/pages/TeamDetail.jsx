import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { teamsApi } from '../api/teams.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ProfileLink from '../components/ProfileLink.jsx';
import Loading from '../components/Loading.jsx';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import EmptyState from '../components/EmptyState.jsx';

const statuses = { todo: 'Cần làm', in_progress: 'Đang làm', done: 'Hoàn thành' };
const statusMeta = {
  todo: {
    dot: 'bg-slate-400',
    active: 'border-slate-400 bg-slate-200/80 text-slate-900 font-semibold shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900',
    checked: 'peer-checked:border-slate-400 peer-checked:bg-slate-200/80 peer-checked:text-slate-900 peer-checked:font-semibold',
  },
  in_progress: {
    dot: 'bg-indigo-500',
    active: 'border-indigo-300 bg-indigo-100 text-indigo-800 font-semibold shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-700',
    checked: 'peer-checked:border-indigo-300 peer-checked:bg-indigo-100 peer-checked:text-indigo-800 peer-checked:font-semibold',
  },
  done: {
    dot: 'bg-emerald-500',
    active: 'border-emerald-300 bg-emerald-100 text-emerald-800 font-semibold shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/70 hover:text-emerald-700',
    checked: 'peer-checked:border-emerald-300 peer-checked:bg-emerald-100 peer-checked:text-emerald-800 peer-checked:font-semibold',
  },
};
const navButtonClass = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-medium text-indigo-700 motion-safe:transition-colors hover:border-indigo-300 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';
const navButtonActiveClass = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-100 px-3.5 py-2 text-sm font-semibold text-indigo-800 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

export default function TeamDetail({ board = false }) {
  const { id } = useParams(), { user } = useAuth();
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const [editor, setEditor] = useState(null);
  const [taskQuery, setTaskQuery] = useState(''), [assigneeFilter, setAssigneeFilter] = useState(''), [overdueOnly, setOverdueOnly] = useState(false);
  const editorRef = useRef(null), editorSequence = useRef(0), pending = useRef(null);
  const taskFormRef = useRef(null), taskTitleRef = useRef(null), createButtonRef = useRef(null), editorTrigger = useRef(null);
  const routeRef = useRef({ id });
  if (routeRef.current.id !== id) routeRef.current = { id };
  const editing = editor?.task;
  useEffect(() => {
    setData(null); setEditor(null); editorRef.current = null;
    pending.current = null; setBusy(false);
    setTaskQuery(''); setAssigneeFilter(''); setOverdueOnly(false);
  }, [id]);
  useEffect(() => {
    const controller = new AbortController(); setError('');
    Promise.all([teamsApi.detail(id, controller.signal), teamsApi.tasks(id, controller.signal)]).then(([team, tasks]) => { if (!controller.signal.aborted) setData({ team, tasks }); }).catch(e => { if (!controller.signal.aborted) setError(e.response?.data?.message || 'Không tải được đội.'); });
    return () => controller.abort();
  }, [id, revision]);
  useEffect(() => {
    if (!editor) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    taskFormRef.current?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
    taskTitleRef.current?.focus({ preventScroll: true });
  }, [editor]);
  function openEditor(task, trigger) {
    const next = { key: ++editorSequence.current, task };
    editorTrigger.current = trigger; editorRef.current = next; setEditor(next);
  }
  function closeEditor(key) {
    if (editorRef.current?.key !== key) return;
    editorRef.current = null; setEditor(null);
    const trigger = editorTrigger.current;
    (trigger?.isConnected ? trigger : createButtonRef.current)?.focus();
  }
  async function act(action, onDone) {
    if (pending.current) return;
    const request = routeRef.current; pending.current = request;
    setBusy(true); setError('');
    try {
      await action();
      if (routeRef.current !== request) return;
      onDone?.(); setRevision(v => v + 1);
    }
    catch (e) { if (routeRef.current === request) setError(e.response?.data?.message || 'Không kết nối được máy chủ.'); }
    finally { if (pending.current === request) { pending.current = null; setBusy(false); } }
  }
  const leader = data?.team.leaderId === user?._id;
  const totalTasks = data?.tasks.length || 0;
  const doneTasks = data?.tasks.filter(task => task.status === 'done').length || 0;
  const progress = totalTasks ? Math.round(doneTasks / totalTasks * 100) : 0;
  const now = new Date();
  const normalizedQuery = taskQuery.trim().toLowerCase();
  const hasFilter = Boolean(normalizedQuery || assigneeFilter || overdueOnly);
  const filteredTasks = (data?.tasks || []).filter(task =>
    (!normalizedQuery || (task.title || '').toLowerCase().includes(normalizedQuery)) &&
    (!assigneeFilter || task.assigneeId === assigneeFilter) &&
    (!overdueOnly || (task.status !== 'done' && new Date(task.dueDate) < now)));
  function resetFilters() { setTaskQuery(''); setAssigneeFilter(''); setOverdueOnly(false); }
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link className={navButtonClass} to="/teams">← Đội thi</Link>
      {data && <nav aria-label="Chuyển góc nhìn đội thi" className="flex flex-wrap items-center gap-2">
        <Link className={!board ? navButtonActiveClass : navButtonClass} aria-current={!board ? 'page' : undefined} to={`/teams/${id}`}>Chi tiết đội</Link>
        <Link className={board ? navButtonActiveClass : navButtonClass} aria-current={board ? 'page' : undefined} to={`/teams/${id}/board`}>Bảng công việc</Link>
      </nav>}
    </div>
    {error && <ErrorMessage message={error} onRetry={() => setRevision(v => v + 1)} />}
    {!data ? !error && <Loading /> : <>
      <div>
        <h1 className="break-words text-2xl font-bold sm:text-3xl">{data.team.name}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {data.team.hackathon?.title}
          {data.team.hackathon?.archived && <span className="ml-2 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Đã lưu trữ</span>}
        </p>
      </div>
      {!board && <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">Thành viên</h2>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {data.team.members.map(member => <div key={member._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
            <span className="min-w-0 break-all text-sm">
              <ProfileLink member={member} />
              {member.email && <span className="text-slate-600"> · {member.email}</span>}
              {member._id === data.team.leaderId && <span className="ml-1.5 inline-flex rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-800">(Trưởng nhóm)</span>}
            </span>
            {leader && member._id !== data.team.leaderId && <button type="button" className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50" disabled={busy} onClick={() => { if (window.confirm(`Xóa ${member.name}${member.email ? ` (${member.email})` : ""} khỏi đội? Các Task đang giao cho họ cần được giao lại trước.`)) act(() => teamsApi.remove(id, member._id)); }}>Xóa thành viên</button>}
          </div>)}
        </div>
        {leader && <form onSubmit={e => { e.preventDefault(); const email = new FormData(e.currentTarget).get('email'); act(() => teamsApi.add(id, email)); }} className="grid min-w-0 grid-cols-1 gap-3 pt-2 sm:grid-cols-[minmax(0,1fr)_auto]"><label className="min-w-0 text-sm font-medium text-slate-700">Email tài khoản có sẵn <input className="mt-1.5 w-full min-w-0 rounded-lg border border-slate-300 p-2.5 font-normal" name="email" type="email" required maxLength={254} placeholder="member@example.com" /></label><button className="self-end rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:border-indigo-300 hover:bg-indigo-100 disabled:opacity-50" disabled={busy}>Thêm thành viên</button></form>}
      </section>}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold">Tiến độ: {doneTasks}/{totalTasks} hoàn thành ({progress}%)</span>
          {leader && <Button ref={createButtonRef} onClick={event => openEditor(null, event.currentTarget)}>+ Tạo Task</Button>}
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true"><div className="h-full bg-indigo-700 motion-safe:transition-all" style={{ width: `${progress}%` }} /></div>
      </div>
      {leader && editor && <form ref={taskFormRef} key={editor.key} className="grid min-w-0 scroll-mt-4 gap-3 rounded-xl border border-indigo-200 bg-white p-5 shadow-sm" onSubmit={e => {
        e.preventDefault(); if (pending.current) return;
        const input = Object.fromEntries(new FormData(e.currentTarget)); input.dueDate = new Date(input.dueDate).toISOString();
        const key = editor.key;
        act(() => teamsApi.saveTask(id, editing?._id, input), () => closeEditor(key));
      }}><h2 className="text-lg font-bold">{editing ? 'Sửa Task' : 'Tạo Task'}</h2>
        <label className="min-w-0 text-sm font-medium text-slate-700">Tiêu đề <Input ref={taskTitleRef} name="title" required maxLength={200} defaultValue={editing?.title || ''} /></label>
        <label className="min-w-0 text-sm font-medium text-slate-700">Mô tả <textarea className="mt-1 w-full min-w-0 rounded-lg border border-slate-300 p-3 font-normal" name="description" maxLength={10000} rows={3} defaultValue={editing?.description || ''} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0 text-sm font-medium text-slate-700">Người được giao <select className="mt-1 w-full max-w-full min-w-0 truncate rounded-lg border border-slate-300 p-2.5 font-normal" name="assigneeId" required defaultValue={editing?.assigneeId || data.team.leaderId}>{data.team.members.map(m => <option key={m._id} value={m._id}>{m.name}{m.email ? ` (${m.email})` : ""}</option>)}</select></label>
          <label className="min-w-0 text-sm font-medium text-slate-700">Hạn hoàn thành <input className="mt-1 w-full min-w-0 rounded-lg border border-slate-300 p-2.5 font-normal" name="dueDate" type="datetime-local" required defaultValue={editing ? new Date(new Date(editing.dueDate).getTime() - new Date(editing.dueDate).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''} /></label>
        </div>
        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-sm font-medium text-slate-700">Trạng thái</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(statuses).map(([key, label]) => (
              <label key={key} className="cursor-pointer">
                <input type="radio" name="status" value={key} defaultChecked={(editing?.status || 'todo') === key} className="peer sr-only" />
                <span className={`inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 motion-safe:transition-colors hover:bg-slate-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-600 ${statusMeta[key].checked}`}>
                  <span className={`h-2 w-2 rounded-full ${statusMeta[key].dot}`} aria-hidden="true" />
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-3 pt-1"><Button type="submit" busy={busy}>Lưu Task</Button><Button variant="secondary" onClick={() => closeEditor(editor.key)}>Hủy</Button></div>
      </form>}
      {totalTasks > 0 && <div className="grid min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
        <label className="min-w-0 text-sm">Tìm Task<Input value={taskQuery} onChange={e => setTaskQuery(e.target.value)} placeholder="Theo tiêu đề…" /></label>
        <label className="min-w-0 text-sm">Người được giao<Input as="select" value={assigneeFilter} onChange={e => setAssigneeFilter(e.target.value)}><option value="">Tất cả thành viên</option>{data.team.members.some(member => member._id === user?._id) && <option value={user._id}>Việc của tôi ({user.name})</option>}{data.team.members.filter(member => member._id !== user?._id).map(member => <option key={member._id} value={member._id}>{member.name}</option>)}</Input></label>
        <label className="flex items-center gap-2 self-end py-3 text-sm"><input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)} />Chỉ hiện quá hạn</label>
        <div className="flex items-end">{hasFilter && <Button variant="secondary" onClick={resetFilters}>Đặt lại</Button>}</div>
      </div>}
      {!totalTasks ? <EmptyState title="Đội chưa có Task." hint={leader ? 'Bấm “+ Tạo Task” để giao việc đầu tiên.' : 'Trưởng nhóm chưa tạo công việc nào.'} /> : !filteredTasks.length ? <div><EmptyState title="Không có Task nào khớp bộ lọc." /><Button variant="text" onClick={resetFilters}>Đặt lại bộ lọc</Button></div> : <>
      <p className="text-sm text-slate-600">Số lượng mỗi cột theo bộ lọc · Tiến độ tính trên toàn bộ Task.</p>
      <div className="grid gap-4 md:grid-cols-3">{Object.entries(statuses).map(([status, label]) => <section className="min-w-0 space-y-3 rounded-xl bg-slate-100/90 p-3.5" key={status}><h2 className="flex items-center justify-between gap-2 text-sm font-bold text-slate-800"><span className="inline-flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${statusMeta[status].dot}`} aria-hidden="true" />{label}</span><span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 shadow-sm">{filteredTasks.filter(task => task.status === status).length}</span></h2>{filteredTasks.filter(t => t.status === status).map(task => <article key={task._id} className="space-y-3 break-words rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="font-bold text-slate-900">{task.title}</h3>{task.description && <p className="whitespace-pre-wrap text-sm text-slate-600">{task.description}</p>}<div className="space-y-1 text-sm"><p><ProfileLink member={data.team.members.find(m => m._id === task.assigneeId)} /></p><div className="flex flex-wrap items-center gap-2 text-xs text-slate-500"><span>{new Date(task.dueDate).toLocaleString('vi-VN')}</span>{task.status !== 'done' && new Date(task.dueDate) < now && <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700 ring-1 ring-red-200">Quá hạn</span>}</div></div>
        {(leader || task.assigneeId === user?._id) && <div role="group" aria-label={`Trạng thái ${task.title}`} className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5">
          {Object.entries(statuses).map(([key, text]) => {
            const active = task.status === key;
            return <button
              key={key}
              type="button"
              disabled={busy}
              aria-pressed={active}
              onClick={() => { if (!active) act(() => teamsApi.status(id, task._id, key)); }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs motion-safe:transition-colors disabled:opacity-50 ${active ? statusMeta[key].active : statusMeta[key].idle}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${statusMeta[key].dot}`} aria-hidden="true" />
              {text}
            </button>;
          })}
        </div>}
        {leader && <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-2"><Button variant="text" onClick={event => openEditor(task, event.currentTarget)}>Sửa</Button><Button variant="text" className="text-red-700 hover:text-red-800" disabled={busy} onClick={() => { if (window.confirm(`Xóa Task “${task.title}”? Thao tác không thể hoàn tác.`)) act(() => teamsApi.deleteTask(id, task._id)); }}>Xóa Task</Button></div>}
      </article>)}</section>)}</div></>}
    </>}
  </section>;
}

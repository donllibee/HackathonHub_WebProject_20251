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
    (!normalizedQuery || task.title.toLowerCase().includes(normalizedQuery)) &&
    (!assigneeFilter || task.assigneeId === assigneeFilter) &&
    (!overdueOnly || (task.status !== 'done' && new Date(task.dueDate) < now)));
  function resetFilters() { setTaskQuery(''); setAssigneeFilter(''); setOverdueOnly(false); }
  return <section className="space-y-5"><Link className="underline" to="/teams">← Đội thi</Link>
    {error && <ErrorMessage message={error} onRetry={() => setRevision(v => v + 1)} />}
    {!data ? !error && <Loading /> : <>
      <h1 className="break-words text-2xl font-bold">{data.team.name}</h1><p>{data.team.hackathon?.title} {data.team.hackathon?.archived && '(Đã lưu trữ)'}</p>
      <Link className="underline" to={board ? `/teams/${id}` : `/teams/${id}/board`}>{board ? 'Chi tiết đội' : 'Bảng công việc'}</Link>
      {!board && <section className="space-y-3"><h2 className="font-bold">Thành viên</h2>{data.team.members.map(member => <div key={member._id} className="flex flex-wrap gap-3"><span className="min-w-0 break-all"><ProfileLink member={member} />{member.email && <> · {member.email}</>} {member._id === data.team.leaderId && '(Trưởng nhóm)'}</span>{leader && member._id !== data.team.leaderId && <button disabled={busy} onClick={() => { if (window.confirm(`Xóa ${member.name}${member.email ? ` (${member.email})` : ""} khỏi đội? Các Task đang giao cho họ cần được giao lại trước.`)) act(() => teamsApi.remove(id, member._id)); }}>Xóa thành viên</button>}</div>)}
      {leader && <form onSubmit={e => { e.preventDefault(); const email = new FormData(e.currentTarget).get('email'); act(() => teamsApi.add(id, email)); }} className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"><label className="min-w-0">Email tài khoản có sẵn <input className="mt-2 w-full min-w-0 rounded border border-slate-400 p-3" name="email" type="email" required maxLength={254} /></label><button className="self-end rounded-lg border border-slate-400 px-4 py-3 text-sm font-semibold disabled:opacity-50" disabled={busy}>Thêm thành viên</button></form>}</section>}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold">Tiến độ: {doneTasks}/{totalTasks} hoàn thành ({progress}%)</span>
          {leader && <Button ref={createButtonRef} onClick={event => openEditor(null, event.currentTarget)}>+ Tạo Task</Button>}
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true"><div className="h-full bg-indigo-700 motion-safe:transition-all" style={{ width: `${progress}%` }} /></div>
      </div>
      {leader && editor && <form ref={taskFormRef} key={editor.key} className="grid min-w-0 scroll-mt-4 gap-3 rounded-xl border border-indigo-200 bg-white p-4" onSubmit={e => {
        e.preventDefault(); if (pending.current) return;
        const input = Object.fromEntries(new FormData(e.currentTarget)); input.dueDate = new Date(input.dueDate).toISOString();
        const key = editor.key;
        act(() => teamsApi.saveTask(id, editing?._id, input), () => closeEditor(key));
      }}><h2 className="font-bold">{editing ? 'Sửa Task' : 'Tạo Task'}</h2>
        <label className="min-w-0">Tiêu đề <Input ref={taskTitleRef} name="title" required maxLength={200} defaultValue={editing?.title || ''} /></label>
        <label className="min-w-0">Mô tả <textarea className="mt-1 w-full min-w-0 rounded border border-slate-400 p-3" name="description" maxLength={10000} defaultValue={editing?.description || ''} /></label>
        <label className="min-w-0">Người được giao <select className="mt-1 w-full max-w-full min-w-0 truncate rounded border border-slate-400 p-3" name="assigneeId" required defaultValue={editing?.assigneeId || data.team.leaderId}>{data.team.members.map(m => <option key={m._id} value={m._id}>{m.name}{m.email ? ` (${m.email})` : ""}</option>)}</select></label>
        <label className="min-w-0">Hạn hoàn thành <input className="mt-1 w-full min-w-0 rounded border border-slate-400 p-3" name="dueDate" type="datetime-local" required defaultValue={editing ? new Date(new Date(editing.dueDate).getTime() - new Date(editing.dueDate).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''} /></label>
        <label className="min-w-0">Trạng thái <select className="mt-1 w-full min-w-0 rounded border border-slate-400 p-3" name="status" defaultValue={editing?.status || 'todo'}>{Object.entries(statuses).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
        <div className="flex flex-wrap gap-3"><Button type="submit" busy={busy}>Lưu Task</Button><Button variant="secondary" onClick={() => closeEditor(editor.key)}>Hủy</Button></div>
      </form>}
      {totalTasks > 0 && <div className="grid min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
        <label className="min-w-0 text-sm">Tìm Task<Input value={taskQuery} onChange={e => setTaskQuery(e.target.value)} placeholder="Theo tiêu đề…" /></label>
        <label className="min-w-0 text-sm">Người được giao<Input as="select" value={assigneeFilter} onChange={e => setAssigneeFilter(e.target.value)}><option value="">Tất cả thành viên</option>{data.team.members.some(member => member._id === user?._id) && <option value={user._id}>Việc của tôi ({user.name})</option>}{data.team.members.filter(member => member._id !== user?._id).map(member => <option key={member._id} value={member._id}>{member.name}</option>)}</Input></label>
        <label className="flex items-center gap-2 self-end py-3 text-sm"><input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)} />Chỉ hiện quá hạn</label>
        <div className="flex items-end">{hasFilter && <Button variant="secondary" onClick={resetFilters}>Đặt lại</Button>}</div>
      </div>}
      {!totalTasks ? <EmptyState title="Đội chưa có Task." hint={leader ? 'Bấm “+ Tạo Task” để giao việc đầu tiên.' : 'Trưởng nhóm chưa tạo công việc nào.'} /> : !filteredTasks.length ? <div><EmptyState title="Không có Task nào khớp bộ lọc." /><Button variant="text" onClick={resetFilters}>Đặt lại bộ lọc</Button></div> : <>
      <p className="text-sm text-slate-600">Số lượng mỗi cột theo bộ lọc · Tiến độ tính trên toàn bộ Task.</p>
      <div className="grid gap-4 md:grid-cols-3">{Object.entries(statuses).map(([status, label]) => <section className="min-w-0 space-y-3 rounded-xl bg-slate-100 p-3" key={status}><h2 className="flex items-center justify-between gap-2 font-bold"><span>{label}</span><span className="rounded-full bg-white px-2.5 py-1 text-xs">{filteredTasks.filter(task => task.status === status).length}</span></h2>{filteredTasks.filter(t => t.status === status).map(task => <article key={task._id} className="space-y-2 break-words rounded-lg border border-slate-200 bg-white p-3"><h3 className="font-bold">{task.title}</h3><p className="whitespace-pre-wrap text-sm">{task.description}</p><p><ProfileLink member={data.team.members.find(m => m._id === task.assigneeId)} /></p><p className="text-sm text-slate-600">{new Date(task.dueDate).toLocaleString('vi-VN')}</p>{task.status !== 'done' && new Date(task.dueDate) < now && <p className="text-red-700">Quá hạn</p>}
        {(leader || task.assigneeId === user?._id) && <label>Đổi trạng thái <select className="border" disabled={busy} value={task.status} onChange={e => act(() => teamsApi.status(id, task._id, e.target.value))}>{Object.entries(statuses).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>}
        {leader && <div className="flex flex-wrap gap-3"><Button variant="text" onClick={event => openEditor(task, event.currentTarget)}>Sửa</Button><Button variant="text" disabled={busy} onClick={() => { if (window.confirm(`Xóa Task “${task.title}”? Thao tác không thể hoàn tác.`)) act(() => teamsApi.deleteTask(id, task._id)); }}>Xóa Task</Button></div>}
      </article>)}</section>)}</div></>}
    </>}
  </section>;
}

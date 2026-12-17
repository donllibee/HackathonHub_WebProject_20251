import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { teamsApi } from '../api/teams.js';
import Button from '../components/Button.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
const statuses = { todo: 'Cần làm', in_progress: 'Đang làm', done: 'Hoàn thành' };
export default function TeamDetail({ board = false }) {
  const { id } = useParams(), { user } = useAuth();
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null), [editorOpen, setEditorOpen] = useState(false);
  const [taskQuery, setTaskQuery] = useState(''), [assigneeFilter, setAssigneeFilter] = useState(''), [overdueOnly, setOverdueOnly] = useState(false);
  const taskFormRef = useRef(null), taskTitleRef = useRef(null);
  useEffect(() => {
    const controller = new AbortController(); setData(null); setError(''); setEditing(null); setEditorOpen(false);
    Promise.all([teamsApi.detail(id, controller.signal), teamsApi.tasks(id, controller.signal)]).then(([team, tasks]) => { if (!controller.signal.aborted) setData({ team, tasks }); }).catch(e => { if (!controller.signal.aborted) setError(e.response?.data?.message || 'Không tải được đội.'); });
    return () => controller.abort();
  }, [id, revision]);
  useEffect(() => {
    if (!editorOpen) return;
    taskFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    taskTitleRef.current?.focus();
  }, [editorOpen, editing]);
  async function act(action, onDone) {
    setBusy(true); setError('');
    try { await action(); if (onDone) onDone(); setRevision(v => v + 1); }
    catch (e) { setError(e.response?.data?.message || 'Không kết nối được máy chủ.'); }
    finally { setBusy(false); }
  }
  const leader = data?.team.leaderId === user?._id;
  const totalTasks = data?.tasks.length || 0;
  const doneTasks = data ? data.tasks.filter(t => t.status === 'done').length : 0;
  const progress = totalTasks ? Math.round(doneTasks / totalTasks * 100) : 0;
  const now = new Date();
  const normalizedQuery = taskQuery.trim().toLowerCase();
  const hasFilter = Boolean(normalizedQuery || assigneeFilter || overdueOnly);
  const filteredTasks = data ? data.tasks.filter(t => {
    if (normalizedQuery && !t.title.toLowerCase().includes(normalizedQuery)) return false;
    if (assigneeFilter && t.assigneeId !== assigneeFilter) return false;
    if (overdueOnly && !(t.status !== 'done' && new Date(t.dueDate) < now)) return false;
    return true;
  }) : [];
  function resetFilters() { setTaskQuery(''); setAssigneeFilter(''); setOverdueOnly(false); }
  return <section className="space-y-5"><Link className="text-indigo-700 underline underline-offset-4" to="/teams">← Đội thi</Link>
    {error && <ErrorMessage message={error} onRetry={() => setRevision(v => v + 1)} />}
    {!data ? !error && <Loading /> : <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="break-words text-2xl font-bold">{data.team.name}</h1>
          <p className="text-slate-600">{data.team.hackathon?.title} {data.team.hackathon?.archived && '(Đã lưu trữ)'}</p>
        </div>
        <Link className="rounded-lg border border-slate-400 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100" to={board ? `/teams/${id}` : `/teams/${id}/board`}>{board ? 'Chi tiết đội' : 'Bảng công việc'}</Link>
      </div>
      {!board && <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"><h2 className="font-bold">Thành viên ({data.team.members.length})</h2>{data.team.members.map(member => <div key={member._id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-2 last:border-b-0 last:pb-0"><span className="min-w-0 break-all">{member.name} · {member.email} {member._id === data.team.leaderId && <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">Trưởng nhóm</span>}</span>{leader && member._id !== data.team.leaderId && <button className="text-sm font-medium text-red-700 underline underline-offset-4 disabled:opacity-50" disabled={busy} onClick={() => { if (window.confirm(`Xóa ${member.name} (${member.email}) khỏi đội? Các Task đang giao cho họ cần được giao lại trước.`)) act(() => teamsApi.remove(id, member._id)); }}>Xóa thành viên</button>}</div>)}
      {leader && <form onSubmit={e => { e.preventDefault(); const email = new FormData(e.currentTarget).get('email'); act(() => teamsApi.add(id, email)); }} className="grid min-w-0 grid-cols-1 gap-3 pt-2 sm:grid-cols-[minmax(0,1fr)_auto]"><label className="min-w-0">Email tài khoản có sẵn <input className="mt-2 w-full min-w-0 rounded border border-slate-400 p-3" name="email" type="email" required maxLength={254} /></label><button className="self-end rounded-lg border border-slate-400 px-4 py-3 text-sm font-semibold disabled:opacity-50" disabled={busy}>Thêm thành viên</button></form>}</section>}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-slate-900">Tiến độ: {doneTasks}/{totalTasks} hoàn thành ({progress}%)</span>
          {leader && !editorOpen && <Button onClick={() => { setEditing(null); setEditorOpen(true); }}>+ Tạo Task</Button>}
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
          <div className="h-full bg-indigo-700 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>
      {leader && editorOpen && <form ref={taskFormRef} key={editing?._id || 'new'} className="grid min-w-0 gap-3 rounded-xl border border-indigo-200 bg-white p-4" onSubmit={e => {
        e.preventDefault(); const input = Object.fromEntries(new FormData(e.currentTarget)); input.dueDate = new Date(input.dueDate).toISOString(); act(() => teamsApi.saveTask(id, editing?._id, input), () => { setEditorOpen(false); setEditing(null); });
      }}><h2 className="font-bold">{editing ? 'Sửa Task' : 'Tạo Task'}</h2>
        <label className="min-w-0">Tiêu đề <input ref={taskTitleRef} className="mt-1 w-full min-w-0 rounded border border-slate-400 p-3" name="title" required maxLength={200} defaultValue={editing?.title || ''} /></label>
        <label className="min-w-0">Mô tả <textarea className="mt-1 w-full min-w-0 rounded border border-slate-400 p-3" name="description" maxLength={10000} defaultValue={editing?.description || ''} /></label>
        <label className="min-w-0">Người được giao <select className="mt-1 w-full max-w-full min-w-0 truncate rounded border border-slate-400 p-3" name="assigneeId" required defaultValue={editing?.assigneeId || data.team.leaderId}>{data.team.members.map(m => <option key={m._id} value={m._id}>{m.name} ({m.email})</option>)}</select></label>
        <label className="min-w-0">Hạn hoàn thành <input className="mt-1 w-full min-w-0 rounded border border-slate-400 p-3" name="dueDate" type="datetime-local" required defaultValue={editing ? new Date(new Date(editing.dueDate).getTime() - new Date(editing.dueDate).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''} /></label>
        <label className="min-w-0">Trạng thái <select className="mt-1 w-full min-w-0 rounded border border-slate-400 p-3" name="status" defaultValue={editing?.status || 'todo'}>{Object.entries(statuses).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
        <div className="flex flex-wrap gap-3"><button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Đang lưu…' : 'Lưu Task'}</button><button type="button" onClick={() => { setEditing(null); setEditorOpen(false); }} className="rounded-lg border border-slate-400 px-4 py-2.5 text-sm font-semibold">Hủy</button></div>
      </form>}
      {totalTasks > 0 && <div className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
        <label className="min-w-0 text-sm">Tìm Task<input value={taskQuery} onChange={e => setTaskQuery(e.target.value)} placeholder="Theo tiêu đề…" className="mt-1 w-full min-w-0 rounded border border-slate-400 p-2" /></label>
        <label className="min-w-0 text-sm">Người được giao<select value={assigneeFilter} onChange={e => setAssigneeFilter(e.target.value)} className="mt-1 w-full max-w-full min-w-0 truncate rounded border border-slate-400 p-2"><option value="">Tất cả thành viên</option>{user?._id && data.team.members.some(m => m._id === user._id) && <option value={user._id}>Việc của tôi ({user.name})</option>}{data.team.members.filter(m => m._id !== user?._id).map(m => <option key={m._id} value={m._id}>{m.name}</option>)}</select></label>
        <label className="flex items-center gap-2 self-end py-2 text-sm"><input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)} />Chỉ hiện quá hạn</label>
        <div className="flex items-end">{hasFilter && <Button variant="secondary" onClick={resetFilters}>Đặt lại</Button>}</div>
      </div>}
      {!totalTasks ? <EmptyState title="Đội chưa có Task." hint={leader ? 'Bấm “+ Tạo Task” để giao việc đầu tiên cho thành viên.' : 'Trưởng nhóm chưa tạo công việc nào.'} /> : !filteredTasks.length ? <div className="rounded-xl border border-slate-200 bg-white p-6 text-center"><p className="font-semibold">Không có Task nào khớp bộ lọc.</p><Button variant="text" className="mt-2" onClick={resetFilters}>Đặt lại bộ lọc</Button></div> : <div className="grid gap-4 md:grid-cols-3">{Object.entries(statuses).map(([status, label]) => {
        const columnTasks = filteredTasks.filter(t => t.status === status);
        return <section className="space-y-3 rounded-xl bg-slate-100 p-3" key={status}><h2 className="flex items-center justify-between font-bold"><span>{label}</span><span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700">{columnTasks.length}</span></h2>{columnTasks.map(task => <article key={task._id} className="space-y-2 break-words rounded-lg border border-slate-200 bg-white p-3"><h3 className="font-bold">{task.title}</h3>{task.description && <p className="whitespace-pre-wrap text-sm text-slate-700">{task.description}</p>}<p className="text-sm text-slate-600">{data.team.members.find(m => m._id === task.assigneeId)?.name}</p><p className="text-sm text-slate-600">{new Date(task.dueDate).toLocaleString('vi-VN')}</p>{task.status !== 'done' && new Date(task.dueDate) < now && <p className="text-xs font-semibold text-red-700">Quá hạn</p>}
        {(leader || task.assigneeId === user?._id) && <label className="block text-sm">Đổi trạng thái <select className="mt-1 w-full rounded border border-slate-400 p-1.5" disabled={busy} value={task.status} onChange={e => act(() => teamsApi.status(id, task._id, e.target.value))}>{Object.entries(statuses).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>}
        {leader && <div className="flex gap-4 pt-1 text-sm"><button className="font-medium text-indigo-700 underline underline-offset-4 disabled:opacity-50" disabled={busy} onClick={() => { setEditing(task); setEditorOpen(true); }}>Sửa</button><button className="font-medium text-red-700 underline underline-offset-4 disabled:opacity-50" disabled={busy} onClick={() => { if (window.confirm(`Xóa Task “${task.title}”? Thao tác không thể hoàn tác.`)) act(() => teamsApi.deleteTask(id, task._id)); }}>Xóa Task</button></div>}
      </article>)}</section>;
      })}</div>}
    </>}
  </section>;
}

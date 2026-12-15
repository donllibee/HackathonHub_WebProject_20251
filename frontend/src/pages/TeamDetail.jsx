import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { teamsApi } from '../api/teams.js';
const statuses = { todo: 'Cần làm', in_progress: 'Đang làm', done: 'Hoàn thành' };
export default function TeamDetail({ board = false }) {
  const { id } = useParams(), { user } = useAuth();
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0), [editing, setEditing] = useState(null);
  useEffect(() => {
    const controller = new AbortController(); setData(null); setError(''); setEditing(null);
    Promise.all([teamsApi.detail(id, controller.signal), teamsApi.tasks(id, controller.signal)]).then(([team, tasks]) => { if (!controller.signal.aborted) setData({ team, tasks }); }).catch(e => { if (!controller.signal.aborted) setError(e.response?.data?.message || 'Không tải được đội.'); });
    return () => controller.abort();
  }, [id, revision]);
  async function act(action) {
    setBusy(true); setError('');
    try { await action(); setRevision(v => v + 1); }
    catch (e) { setError(e.response?.data?.message || 'Không kết nối được máy chủ.'); }
    finally { setBusy(false); }
  }
  const leader = data?.team.leaderId === user?._id;
  return <section className="space-y-5"><Link className="underline" to="/teams">← Đội thi</Link>
    {error && <p role="alert">{error} <button onClick={() => setRevision(v => v + 1)}>Thử lại</button></p>}
    {!data ? !error && <p role="status">Đang tải…</p> : <>
      <h1 className="break-words text-2xl font-bold">{data.team.name}</h1><p>{data.team.hackathon?.title} {data.team.hackathon?.archived && '(Đã lưu trữ)'}</p>
      <Link className="underline" to={board ? `/teams/${id}` : `/teams/${id}/board`}>{board ? 'Chi tiết đội' : 'Bảng công việc'}</Link>
      {!board && <section className="space-y-3"><h2 className="font-bold">Thành viên</h2>{data.team.members.map(member => <div key={member._id} className="flex flex-wrap gap-3"><span>{member.name} · {member.email} {member._id === data.team.leaderId && '(Leader)'}</span>{leader && member._id !== data.team.leaderId && <button disabled={busy} onClick={() => act(() => teamsApi.remove(id, member._id))}>Xóa thành viên</button>}</div>)}
      {leader && <form onSubmit={e => { e.preventDefault(); const email = new FormData(e.currentTarget).get('email'); act(() => teamsApi.add(id, email)); }}><label>Email tài khoản có sẵn <input className="border p-2" name="email" type="email" required maxLength={254} /></label><button className="p-2" disabled={busy}>Thêm thành viên</button></form>}</section>}
      <p>Tiến độ: {data.tasks.length ? Math.round(data.tasks.filter(t => t.status === 'done').length / data.tasks.length * 100) : 0}%</p>
      {leader && <form key={editing?._id || 'new'} className="grid gap-3 rounded bg-white p-4" onSubmit={e => {
        e.preventDefault(); const input = Object.fromEntries(new FormData(e.currentTarget)); input.dueDate = new Date(input.dueDate).toISOString(); act(() => teamsApi.saveTask(id, editing?._id, input));
      }}><h2 className="font-bold">{editing ? 'Sửa Task' : 'Tạo Task'}</h2>
        <label>Tiêu đề <input className="w-full border p-2" name="title" required maxLength={200} defaultValue={editing?.title || ''} /></label>
        <label>Mô tả <textarea className="w-full border p-2" name="description" maxLength={10000} defaultValue={editing?.description || ''} /></label>
        <label>Người được giao <select className="border p-2" name="assigneeId" required defaultValue={editing?.assigneeId || data.team.leaderId}>{data.team.members.map(m => <option key={m._id} value={m._id}>{m.name} ({m.email})</option>)}</select></label>
        <label>Hạn hoàn thành <input className="border p-2" name="dueDate" type="datetime-local" required defaultValue={editing ? new Date(new Date(editing.dueDate).getTime() - new Date(editing.dueDate).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''} /></label>
        <label>Trạng thái <select className="border p-2" name="status" defaultValue={editing?.status || 'todo'}>{Object.entries(statuses).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
        <button disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu Task'}</button>{editing && <button type="button" onClick={() => setEditing(null)}>Hủy sửa</button>}
      </form>}
      {!data.tasks.length && <p>Đội chưa có Task.</p>}
      <div className="grid gap-4 md:grid-cols-3">{Object.entries(statuses).map(([status, label]) => <section className="space-y-3 rounded bg-slate-100 p-3" key={status}><h2 className="font-bold">{label}</h2>{data.tasks.filter(t => t.status === status).map(task => <article key={task._id} className="space-y-2 break-words rounded bg-white p-3"><h3 className="font-bold">{task.title}</h3><p className="whitespace-pre-wrap">{task.description}</p><p>{data.team.members.find(m => m._id === task.assigneeId)?.name}</p><p>{new Date(task.dueDate).toLocaleString('vi-VN')}</p>{task.status !== 'done' && new Date(task.dueDate) < new Date() && <p className="text-red-700">Quá hạn</p>}
        {(leader || task.assigneeId === user?._id) && <label>Đổi trạng thái <select className="border" disabled={busy} value={task.status} onChange={e => act(() => teamsApi.status(id, task._id, e.target.value))}>{Object.entries(statuses).map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>}
        {leader && <div className="flex gap-4"><button disabled={busy} onClick={() => setEditing(task)}>Sửa</button><button disabled={busy} onClick={() => act(() => teamsApi.deleteTask(id, task._id))}>Xóa Task</button></div>}
      </article>)}</section>)}</div>
    </>}
  </section>;
}

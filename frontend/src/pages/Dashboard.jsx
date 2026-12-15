import { Link } from 'react-router-dom';
import { getDashboard } from '../api/registrations.js';
import usePersonalData from '../features/registrations/usePersonalData.js';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
export default function Dashboard() {
  const [state, reload] = usePersonalData(getDashboard);
  if (state.loading) return <Loading>Đang tải tổng quan…</Loading>;
  if (state.error) return <section><ErrorMessage message={state.error} onRetry={reload} /></section>;
  const data = state.data;
  return <section><div className="mb-4 flex flex-wrap items-center gap-4"><h1 className="text-2xl font-bold sm:text-3xl">Tổng quan</h1><button onClick={reload} className="text-sm font-medium text-indigo-700 underline underline-offset-4">Làm mới</button></div>
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[['Cuộc thi đã lưu', data.savedCount], ['Đã đăng ký', data.registeredCount], ['Task được giao', data.assignedCount], ['Task hoàn thành', data.doneCount]].map(([label, count]) => <div className="rounded-xl bg-white p-5" key={label}><dt>{label}</dt><dd className="text-3xl font-bold">{count}</dd></div>)}</dl>
    <h2 className="my-4 text-xl font-bold">Deadline cần chú ý</h2><p className="mb-3">Gồm Task quá hạn chưa hoàn thành; tối đa 5 deadline gần nhất.</p>
    {!data.upcomingDeadlines.length ? <p>Chưa có deadline cần chú ý.</p> : <ul className="space-y-3">{data.upcomingDeadlines.map(item => <li className="rounded bg-white p-4" key={`${item.type}-${item._id}`}><Link className="break-words text-indigo-700 underline" to={item.type === 'task' ? `/teams/${item.teamId}` : `/hackathons/${item._id}`}>{item.type === 'task' ? 'Task' : 'Hackathon'}: {item.title}</Link><p>{new Date(item.dueDate).toLocaleString('vi-VN')} {new Date(item.dueDate) < new Date() && <strong className="text-red-700">Quá hạn</strong>}</p></li>)}</ul>}
    <h2 className="my-4 text-xl font-bold">Task cập nhật gần đây</h2>
    {!data.recentTasks.length ? <p>Chưa có Task được giao.</p> : <ul className="space-y-3">{data.recentTasks.map(item => <li key={item._id} className="rounded bg-white p-4"><Link className="break-words text-indigo-700 underline" to={`/teams/${item.teamId}`}>{item.title} · {item.team.name}</Link><p>{({ todo: 'Cần làm', in_progress: 'Đang làm', done: 'Hoàn thành' })[item.status]} · {new Date(item.updatedAt).toLocaleString('vi-VN')}</p></li>)}</ul>}
  </section>;
}

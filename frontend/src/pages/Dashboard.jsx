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
  const stats = [
    ['Cuộc thi đã lưu', data.savedCount, '/my-hackathons', 'Xem danh sách'],
    ['Đã đăng ký', data.registeredCount, '/my-hackathons', 'Quản lý đã lưu'],
    ['Task được giao', data.assignedCount, '/teams', 'Xem đội thi'],
    ['Task hoàn thành', data.doneCount, '/teams', 'Xem tiến độ'],
  ];
  return <section><div className="mb-4 flex flex-wrap items-center gap-4"><h1 className="text-2xl font-bold sm:text-3xl">Tổng quan</h1><button onClick={reload} className="text-sm font-medium text-indigo-700 underline underline-offset-4">Làm mới</button><Link to="/schedule" className="text-sm font-medium text-indigo-700 underline underline-offset-4">Xem lịch cuộc thi →</Link></div>
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">{stats.map(([label, count, to, cta]) => <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5" key={label}><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-1 text-3xl font-bold">{count}</dd><Link to={to} className="mt-3 text-sm font-medium text-indigo-700 underline underline-offset-4">{cta} →</Link></div>)}</dl>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">Deadline cần chú ý</h2><Link to="/my-hackathons" className="text-sm font-medium text-indigo-700 underline underline-offset-4">Xem cuộc thi đã lưu</Link></div><p className="mb-3 mt-1 text-sm text-slate-600">Gồm Task quá hạn chưa hoàn thành; tối đa 5 deadline gần nhất.</p>
    {!data.upcomingDeadlines.length ? <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Chưa có deadline cần chú ý. <Link to="/" className="font-medium text-indigo-700 underline underline-offset-4">Khám phá Hackathon</Link></p> : <ul className="space-y-3">{data.upcomingDeadlines.map(item => <li className="rounded-xl border border-slate-200 bg-white p-4" key={`${item.type}-${item._id}`}><Link className="break-words font-medium text-indigo-700 underline underline-offset-4" to={item.type === 'task' ? `/teams/${item.teamId}` : `/hackathons/${item._id}`}>{item.type === 'task' ? 'Task' : 'Hackathon'}: {item.title}</Link><p className="mt-1 text-sm text-slate-600">{new Date(item.dueDate).toLocaleString('vi-VN')} {new Date(item.dueDate) < new Date() && <strong className="text-red-700">Quá hạn</strong>}</p></li>)}</ul>}
    <div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">Task cập nhật gần đây</h2><Link to="/teams" className="text-sm font-medium text-indigo-700 underline underline-offset-4">Đi tới Đội thi</Link></div>
    {!data.recentTasks.length ? <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Chưa có Task được giao. <Link to="/teams" className="font-medium text-indigo-700 underline underline-offset-4">Xem đội thi của bạn</Link></p> : <ul className="space-y-3">{data.recentTasks.map(item => <li key={item._id} className="rounded-xl border border-slate-200 bg-white p-4"><Link className="break-words font-medium text-indigo-700 underline underline-offset-4" to={`/teams/${item.teamId}`}>{item.title} · {item.team.name}</Link><p className="mt-1 text-sm text-slate-600">{({ todo: 'Cần làm', in_progress: 'Đang làm', done: 'Hoàn thành' })[item.status]} · {new Date(item.updatedAt).toLocaleString('vi-VN')}</p></li>)}</ul>}
  </section>;
}

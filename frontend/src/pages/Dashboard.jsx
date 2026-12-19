import { Link } from 'react-router-dom';
import { getDashboard } from '../api/registrations.js';
import usePersonalData from '../features/registrations/usePersonalData.js';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Button from '../components/Button.jsx';

const navButtonClass = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 no-underline motion-safe:transition-colors hover:border-indigo-300 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';
const taskStatusMeta = {
  todo: { label: 'Cần làm', dot: 'bg-slate-400', badge: 'bg-slate-100 text-slate-700 ring-slate-200' },
  in_progress: { label: 'Đang làm', dot: 'bg-indigo-500', badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200' },
  done: { label: 'Hoàn thành', dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
};

function StatIcon({ type }) {
  const props = {
    className: 'h-4 w-4',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };
  switch (type) {
    case 'saved':
      return <svg {...props}><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z" /></svg>;
    case 'registered':
      return <svg {...props}><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>;
    case 'assigned':
      return <svg {...props}><rect width="8" height="4" x="8" y="2" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M12 11h4" /><path d="M12 16h4" /><path d="M8 11h.01" /><path d="M8 16h.01" /></svg>;
    case 'done':
      return <svg {...props}><polyline points="9 11 12 14 22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>;
    default:
      return null;
  }
}

export default function Dashboard() {
  const [state, reload] = usePersonalData(getDashboard);
  if (state.loading) return <Loading>Đang tải tổng quan…</Loading>;
  if (state.error) return <section><ErrorMessage message={state.error} onRetry={reload} /></section>;
  const data = state.data;
  const now = new Date();
  const completionPct = data.assignedCount ? Math.round((data.doneCount / data.assignedCount) * 100) : 0;
  const stats = [
    ['Cuộc thi đã lưu', data.savedCount, '/my-hackathons?status=saved', 'Xem đã lưu', 'saved', 'bg-indigo-50 text-indigo-700'],
    ['Đã đăng ký', data.registeredCount, '/my-hackathons?status=registered', 'Quản lý đã đăng ký', 'registered', 'bg-emerald-50 text-emerald-700'],
    ['Task được giao', data.assignedCount, '/my-tasks', 'Xem task được giao', 'assigned', 'bg-slate-100 text-slate-700'],
    ['Task hoàn thành', data.doneCount, '/my-tasks?status=done', 'Xem task hoàn thành', 'done', 'bg-emerald-50 text-emerald-700'],
  ];
  return <section><div className="mb-4 flex flex-wrap items-center gap-4"><h1 className="text-2xl font-bold sm:text-3xl">Tổng quan</h1><button onClick={reload} className="text-sm font-medium text-indigo-700 underline underline-offset-4">Làm mới</button><Link to="/schedule" className="text-sm font-medium text-indigo-700 underline underline-offset-4">Xem lịch cuộc thi →</Link></div>
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">{stats.map(([label, count, to, cta]) => <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5" key={label}><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-1 text-3xl font-bold">{count}</dd><Link to={to} className="mt-3 text-sm font-medium text-indigo-700 underline underline-offset-4">{cta} →</Link></div>)}</dl>
    <div className="mt-6 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">Deadline cần chú ý</h2><Link to="/my-hackathons" className="text-sm font-medium text-indigo-700 underline underline-offset-4">Xem cuộc thi đã lưu</Link></div><p className="mb-3 mt-1 text-sm text-slate-600">Gồm Task quá hạn chưa hoàn thành; tối đa 5 deadline gần nhất.</p>
    {!data.upcomingDeadlines.length ? <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Chưa có deadline cần chú ý. <Link to="/" className="font-medium text-indigo-700 underline underline-offset-4">Khám phá Hackathon</Link></p> : <ul className="space-y-3">{data.upcomingDeadlines.map(item => <li className="rounded-xl border border-slate-200 bg-white p-4" key={`${item.type}-${item._id}`}><Link className="break-words font-medium text-indigo-700 underline underline-offset-4" to={item.type === 'task' ? `/teams/${item.teamId}` : `/hackathons/${item._id}`}>{item.type === 'task' ? 'Task' : 'Hackathon'}: {item.title}</Link><p className="mt-1 text-sm text-slate-600">{new Date(item.dueDate).toLocaleString('vi-VN')} {new Date(item.dueDate) < new Date() && <strong className="text-red-700">Quá hạn</strong>}</p></li>)}</ul>}
    <div className="mt-6 mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-bold">Task cập nhật gần đây</h2><Link to="/teams" className="text-sm font-medium text-indigo-700 underline underline-offset-4">Đi tới Đội thi</Link></div>
    {!data.recentTasks.length ? <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Chưa có Task được giao. <Link to="/teams" className="font-medium text-indigo-700 underline underline-offset-4">Xem đội thi của bạn</Link></p> : <ul className="space-y-3">{data.recentTasks.map(item => <li key={item._id} className="rounded-xl border border-slate-200 bg-white p-4"><Link className="break-words font-medium text-indigo-700 underline underline-offset-4" to={`/teams/${item.teamId}`}>{item.title} · {item.team.name}</Link><p className="mt-1 text-sm text-slate-600">{({ todo: 'Cần làm', in_progress: 'Đang làm', done: 'Hoàn thành' })[item.status]} · {new Date(item.updatedAt).toLocaleString('vi-VN')}</p></li>)}</ul>}
  return <section className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Tổng quan</h1>
        <p className="mt-1 text-sm text-slate-600">Theo dõi nhanh cuộc thi đã lưu, tiến độ Task và các hạn chót sắp tới.</p>
      </div>
      <Button variant="ghost" onClick={reload} className="border border-slate-200 bg-white hover:bg-slate-50">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /></svg>
        Làm mới
      </Button>
    </div>

    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map(([label, count, to, cta, icon, iconClass]) => (
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm motion-safe:transition-shadow hover:shadow-md" key={label}>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-sm font-medium text-slate-600">{label}</dt>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconClass}`}>
              <StatIcon type={icon} />
            </span>
          </div>
          <dd className="mt-2 text-3xl font-bold tabular-nums text-slate-900">{count}</dd>
          <div className="mt-auto pt-4">
            <Link to={to} className={`${navButtonClass} w-full`}>{cta} →</Link>
          </div>
        </div>
      ))}
    </dl>

    {data.assignedCount > 0 && (
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-slate-800">Tiến độ Task được giao</span>
          <span className="tabular-nums text-slate-600">{data.doneCount}/{data.assignedCount} hoàn thành ({completionPct}%)</span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
          <div className="h-full bg-indigo-700 motion-safe:transition-all" style={{ width: `${completionPct}%` }} />
        </div>
      </div>
    )}

    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Deadline cần chú ý</h2>
            <p className="text-xs text-slate-500">Gồm Task quá hạn chưa hoàn thành; tối đa 5 deadline gần nhất.</p>
          </div>
          <Link to="/my-hackathons?status=saved" className={navButtonClass}>Xem đã lưu</Link>
        </div>
        {!data.upcomingDeadlines.length ? (
          <div className="flex flex-col items-start gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-600">Chưa có deadline cần chú ý.</p>
            <Link to="/" className={navButtonClass}>Khám phá Hackathon →</Link>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {data.upcomingDeadlines.map(item => {
              const overdue = new Date(item.dueDate) < now;
              return (
                <li
                  className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm motion-safe:transition-shadow hover:shadow-md ${overdue ? 'border-l-4 border-l-red-500' : 'border-l-4 border-l-indigo-400'}`}
                  key={`${item.type}-${item._id}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <Link
                      className="min-w-0 break-words font-semibold text-slate-900 no-underline hover:text-indigo-700"
                      to={item.type === 'task' ? `/teams/${item.teamId}` : `/hackathons/${item._id}`}
                    >
                      {item.title}
                    </Link>
                    <span className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${item.type === 'task' ? 'bg-indigo-50 text-indigo-700 ring-indigo-200' : 'bg-slate-100 text-slate-700 ring-slate-200'}`}>
                      {item.type === 'task' ? 'Task' : 'Hackathon'}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span>{new Date(item.dueDate).toLocaleString('vi-VN')}</span>
                    {overdue && <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700 ring-1 ring-red-200">Quá hạn</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Task cập nhật gần đây</h2>
            <p className="text-xs text-slate-500">Các công việc được giao cho bạn có thay đổi mới nhất.</p>
          </div>
          <Link to="/my-tasks" className={navButtonClass}>Xem tất cả Task</Link>
        </div>
        {!data.recentTasks.length ? (
          <div className="flex flex-col items-start gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-600">Chưa có Task được giao.</p>
            <Link to="/teams" className={navButtonClass}>Xem đội thi của bạn →</Link>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {data.recentTasks.map(item => {
              const meta = taskStatusMeta[item.status] || taskStatusMeta.todo;
              return (
                <li key={item._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm motion-safe:transition-shadow hover:shadow-md">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <Link
                      className="min-w-0 break-words font-semibold text-slate-900 no-underline hover:text-indigo-700"
                      to={`/teams/${item.teamId}`}
                    >
                      {item.title}
                    </Link>
                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${meta.badge}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                      {meta.label}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                    <span className="font-medium text-slate-700">{item.team.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(item.updatedAt).toLocaleString('vi-VN')}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  </section>;
}

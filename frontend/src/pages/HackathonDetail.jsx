import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getHackathon } from '../api/hackathons.js';
import { myTasksReturn } from '../features/tasks/myTasksNavigation.js';
import SaveButton from '../features/registrations/SaveButton.jsx';
import { buttonClassName } from '../components/Button.jsx';
export default function HackathonDetail() {
  const { id } = useParams();
  const location = useLocation();
  const [state, setState] = useState({ loading: true });
  const [revision, setRevision] = useState(0);
  const fromSearch = location.state?.fromSearch;
  const tasksReturn = myTasksReturn(location.state?.fromMyTasks);
  const backTo = tasksReturn || (typeof fromSearch === 'string' && fromSearch.startsWith('?') ? `/${fromSearch}` : '/');
  useEffect(() => {
    const controller = new AbortController(); setState({ loading: true });
    getHackathon(id, controller.signal).then(item => { if (!controller.signal.aborted) setState({ item }); }).catch(error => {
      if (!controller.signal.aborted) setState({ error: error.response?.data?.message || 'Không thể kết nối máy chủ.' });
    });
    return () => controller.abort();
  }, [id, revision]);
  if (state.loading) return <p role="status">Đang tải chi tiết…</p>;
  if (state.error) return <section><p role="alert">{state.error}</p><button className="my-4 underline" onClick={() => setRevision(value => value + 1)}>Thử lại</button><p><Link to={backTo}>{tasksReturn ? "Về Công việc" : "Về danh sách"}</Link></p></section>;
  const item = state.item;
  const isOpen = new Date(item.registrationDeadline) >= new Date();
  return <article className="rounded-2xl border border-slate-200 bg-white p-6">
    <Link to={backTo} className="text-indigo-700 underline underline-offset-4">{tasksReturn ? "← Công việc" : "← Danh sách Hackathon"}</Link>
    <div className="my-4 flex items-start justify-between gap-3">
      <h1 className="min-w-0 flex-1 break-words text-2xl font-bold sm:text-3xl">{item.title}</h1>
      <span className={`mt-1 shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${isOpen ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>
        {isOpen ? 'Đang mở đăng ký' : 'Đã hết hạn đăng ký'}
      </span>
    </div>
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <SaveButton key={item._id} hackathonId={item._id} />
      <a href={item.registrationUrl} target="_blank" rel="noopener noreferrer" className={buttonClassName()}>Trang đăng ký chính thức</a>
      {item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-400 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100">Nguồn thông tin</a>}
    </div>
    <dl className="grid gap-3 break-words rounded-xl bg-slate-50 p-4 sm:grid-cols-2">{[['Ban tổ chức', item.organizer], ['Chủ đề', item.topic], ['Hình thức', item.format], ['Địa điểm', item.location], ['Hạn đăng ký', new Date(item.registrationDeadline).toLocaleString('vi-VN')], ['Bắt đầu', new Date(item.startDate).toLocaleString('vi-VN')], ...(item.endDate ? [['Kết thúc', new Date(item.endDate).toLocaleString('vi-VN')]] : [])].map(([label, value]) => <div key={label}><dt className="text-sm text-slate-600">{label}</dt><dd className="font-medium text-slate-900">{value}</dd></div>)}</dl>
    <p className="mt-6 whitespace-pre-wrap break-words leading-relaxed text-slate-800">{item.description}</p>
  </article>;
}

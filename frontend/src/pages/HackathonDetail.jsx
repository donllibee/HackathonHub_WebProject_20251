import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getHackathon } from '../api/hackathons.js';
import SaveButton from '../features/registrations/SaveButton.jsx';
export default function HackathonDetail() {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setState({ loading: true });
    getHackathon(id, controller.signal).then(item => { if (!controller.signal.aborted) setState({ item }); }).catch(error => {
      if (!controller.signal.aborted) setState({ error: error.response?.data?.message || 'Không thể kết nối máy chủ.' });
    });
    return () => controller.abort();
  }, [id, revision]);
  if (state.loading) return <p role="status">Đang tải chi tiết…</p>;
  if (state.error) return <section><p role="alert">{state.error}</p><button className="my-4 underline" onClick={() => setRevision(value => value + 1)}>Thử lại</button><p><Link to="/">Về danh sách</Link></p></section>;
  const item = state.item;
  return <article className="rounded-2xl bg-white p-6">
    <Link to="/" className="text-indigo-700 underline">← Danh sách Hackathon</Link>
    <h1 className="my-4 break-words text-3xl font-bold">{item.title}</h1>
    <SaveButton key={item._id} hackathonId={item._id} />
    <dl className="grid gap-3 break-words sm:grid-cols-2">{[['Ban tổ chức', item.organizer], ['Chủ đề', item.topic], ['Hình thức', item.format], ['Địa điểm', item.location], ['Hạn đăng ký', new Date(item.registrationDeadline).toLocaleString('vi-VN')], ['Bắt đầu', new Date(item.startDate).toLocaleString('vi-VN')], ...(item.endDate ? [['Kết thúc', new Date(item.endDate).toLocaleString('vi-VN')]] : [])].map(([label, value]) => <div key={label}><dt className="text-sm text-slate-500">{label}</dt><dd>{value}</dd></div>)}</dl>
    <p className="mt-6 whitespace-pre-wrap break-words">{item.description}</p>
    <div className="mt-6 flex flex-wrap gap-4"><a href={item.registrationUrl} target="_blank" rel="noopener noreferrer" className="rounded bg-indigo-700 px-4 py-2 text-white">Trang đăng ký chính thức</a>{item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="p-2 underline">Nguồn thông tin</a>}</div>
  </article>;
}

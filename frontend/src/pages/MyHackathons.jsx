import { useState } from 'react';
import { Link } from 'react-router-dom';
import { registrationsApi } from '../api/registrations.js';
import usePersonalData from '../features/registrations/usePersonalData.js';
const statuses = { saved: 'Đã lưu', preparing: 'Đang chuẩn bị', registered: 'Đã đăng ký' };
export default function MyHackathons() {
  const [state, reload] = usePersonalData(registrationsApi.list);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function mutate(action) {
    setBusy(true); setError('');
    try { await action(); reload(); } catch (error) { setError(error.response?.data?.message || 'Không thể cập nhật. Hãy thử lại.'); }
    finally { setBusy(false); }
  }
  return <section><h1 className="mb-4 text-3xl font-bold">Cuộc thi đã lưu</h1><p className="mb-4">Trạng thái do bạn tự cập nhật. Hãy đăng ký tại trang chính thức của ban tổ chức.</p>
    {error && <p role="alert">{error}</p>}
    {state.loading ? <p role="status">Đang tải…</p> : state.error ? <div><p role="alert">{state.error}</p><button onClick={reload} className="underline">Thử lại</button></div> : !state.data.length ? <p>Chưa lưu cuộc thi nào. <Link to="/" className="underline">Khám phá Hackathon</Link></p> : <div className="grid gap-4 md:grid-cols-2">{state.data.map(item => <article className="rounded-xl border bg-white p-5" key={item._id}>
      <h2 className="break-words text-xl font-bold">{item.hackathon?.title || 'Cuộc thi không còn khả dụng'}</h2>
      {item.hackathon && <><p>{item.hackathon.archived ? 'Đã lưu trữ' : <Link to={`/hackathons/${item.hackathonId}`} className="underline">Xem chi tiết</Link>}</p><p>Hạn đăng ký: {new Date(item.hackathon.registrationDeadline).toLocaleString('vi-VN')}</p><a className="text-indigo-700 underline" href={item.hackathon.registrationUrl} target="_blank" rel="noopener noreferrer">Trang đăng ký chính thức</a></>}
      <div className="mt-4 flex flex-wrap gap-4"><label>Trạng thái <select className="rounded border p-2" aria-label={`Trạng thái ${item.hackathon?.title || 'cuộc thi'}`} value={item.status} disabled={busy} onChange={e => mutate(() => registrationsApi.status(item._id, e.target.value))}>{Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><button className="text-red-700 underline" disabled={busy} onClick={() => mutate(() => registrationsApi.remove(item._id))}>Bỏ lưu</button></div>
    </article>)}</div>}
  </section>;
}

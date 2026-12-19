import Input from '../components/Input.jsx';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { registrationsApi } from '../api/registrations.js';
import { useRegistrations } from '../features/registrations/RegistrationsContext.jsx';
import Button from '../components/Button.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
const statuses = { saved: 'Đã lưu', preparing: 'Đang chuẩn bị', registered: 'Đã đăng ký' };
export default function MyHackathons() {
  const { items, loading, error: loadError, reload } = useRegistrations();
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
  const [search, setSearch] = useState(''), [statusFilter, setStatusFilter] = useState('');
  async function mutate(action, done) {
    setBusy(true); setError(''); setSuccess('');
    try { await action(); reload(); setSuccess(done); }
    catch (err) { setError(err.response?.data?.message || 'Không thể cập nhật. Hãy thử lại.'); }
    finally { setBusy(false); }
  }
  const normalized = search.trim().toLowerCase();
  const hasFilter = Boolean(normalized || statusFilter);
  const filteredItems = items.filter(item => {
    const title = (item.hackathon?.title || '').toLowerCase();
    if (normalized && !title.includes(normalized)) return false;
    if (statusFilter && item.status !== statusFilter) return false;
    return true;
  });
  function resetFilters() { setSearch(''); setStatusFilter(''); }
  return <section><div className="mb-4 flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-bold sm:text-3xl">Cuộc thi đã lưu</h1><p className="mt-1 text-slate-600">Trạng thái do bạn tự cập nhật. Hãy đăng ký tại trang chính thức của ban tổ chức.</p></div><Link to="/schedule" className="inline-flex min-h-11 items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 no-underline hover:bg-indigo-100">Xem lịch cuộc thi →</Link></div>
    {success && <p role="status" className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}
    {error && <div className="mb-4"><ErrorMessage message={error} /></div>}
    {items.length > 0 && <div className="mb-5 grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)_auto]">
      <label className="min-w-0 text-sm">Tìm theo tên cuộc thi<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nhập tên cuộc thi…" className="mt-1 w-full min-w-0 rounded border border-slate-400 p-2" /></label>
      <label className="min-w-0 text-sm">Lọc trạng thái<Input as="select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="mt-1 w-full min-w-0 rounded border border-slate-400 p-2"><option value="">Tất cả ({items.length})</option>{Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Input></label>
      <div className="flex items-end">{hasFilter && <Button variant="secondary" onClick={resetFilters}>Đặt lại</Button>}</div>
    </div>}
    {loadError && !items.length ? <ErrorMessage message={loadError} onRetry={reload} /> : (!items.length && loading) ? <Loading /> : !items.length ? <EmptyState title="Chưa lưu cuộc thi nào." hint="Lưu cuộc thi từ danh sách để theo dõi hạn đăng ký tại đây." to="/" cta="Khám phá Hackathon" /> : !filteredItems.length ? <div className="rounded-xl border border-slate-200 bg-white p-6 text-center"><p className="font-semibold">Không có cuộc thi đã lưu nào khớp bộ lọc.</p><Button variant="text" className="mt-2" onClick={resetFilters}>Đặt lại bộ lọc</Button></div> : <div className="grid gap-4 md:grid-cols-2">{filteredItems.map(item => <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-5" key={item._id}>
      <h2 className="break-words text-xl font-bold">{item.hackathon?.title || 'Cuộc thi không còn khả dụng'}</h2>
      {item.hackathon && <><p>{item.hackathon.archived ? 'Đã lưu trữ' : <Link to={`/hackathons/${item.hackathonId}`} className="underline underline-offset-4">Xem chi tiết</Link>}</p><p>Hạn đăng ký: {new Date(item.hackathon.registrationDeadline).toLocaleString('vi-VN')}</p><a className="break-all text-indigo-700 underline underline-offset-4" href={item.hackathon.registrationUrl} target="_blank" rel="noopener noreferrer">Trang đăng ký chính thức</a></>}
      <div className="mt-4 flex flex-wrap items-center gap-4"><label>Trạng thái <Input as="select" className="mt-1 w-full max-w-full min-w-0 rounded border border-slate-400 p-2" aria-label={`Trạng thái ${item.hackathon?.title || 'cuộc thi'}`} value={item.status} disabled={busy} onChange={e => mutate(() => registrationsApi.status(item._id, e.target.value), 'Đã cập nhật trạng thái.')}>{Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Input></label><Button variant="text" className="text-sm font-medium text-red-700 underline underline-offset-4" disabled={busy} onClick={() => { if (window.confirm(`Bỏ lưu “${item.hackathon?.title || 'cuộc thi này'}”? Bạn có thể lưu lại từ trang danh sách.`)) mutate(() => registrationsApi.remove(item._id), 'Đã bỏ lưu cuộc thi.'); }}>Bỏ lưu</Button></div>
    </article>)}</div>}
  </section>;
}

import Input from '../components/Input.jsx';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { registrationsApi } from '../api/registrations.js';
import { useRegistrations } from '../features/registrations/RegistrationsContext.jsx';
import Button from '../components/Button.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';

const statuses = { saved: 'Đã lưu', preparing: 'Đang chuẩn bị', registered: 'Đã đăng ký' };
const validStatus = value => (value && Object.hasOwn(statuses, value) ? value : '');
const viewMeta = {
  '': {
    title: 'Cuộc thi của tôi',
    subtitle: 'Trạng thái do bạn tự cập nhật. Hãy đăng ký tại trang chính thức của ban tổ chức.',
    emptyTitle: 'Chưa lưu cuộc thi nào.',
    emptyHint: 'Lưu cuộc thi từ danh sách để theo dõi hạn đăng ký tại đây.',
  },
  saved: {
    title: 'Cuộc thi đã lưu',
    subtitle: 'Các cuộc thi bạn đã lưu để theo dõi và chuẩn bị đăng ký.',
    emptyTitle: 'Chưa có cuộc thi ở trạng thái Đã lưu.',
    emptyHint: 'Lưu cuộc thi từ danh sách hoặc chuyển trạng thái để theo dõi tại đây.',
  },
  preparing: {
    title: 'Cuộc thi đang chuẩn bị',
    subtitle: 'Các cuộc thi bạn đang chuẩn bị hồ sơ hoặc lập đội tham gia.',
    emptyTitle: 'Chưa có cuộc thi ở trạng thái Đang chuẩn bị.',
    emptyHint: 'Cập nhật trạng thái cuộc thi đã lưu sang “Đang chuẩn bị” khi bắt đầu.',
  },
  registered: {
    title: 'Cuộc thi đã đăng ký',
    subtitle: 'Các cuộc thi bạn đã tự đánh dấu hoàn tất đăng ký tại trang chính thức.',
    emptyTitle: 'Chưa có cuộc thi đã đăng ký.',
    emptyHint: 'Sau khi đăng ký ở trang ban tổ chức, đổi trạng thái sang “Đã đăng ký”.',
  },
};
const statusMeta = {
  saved: {
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    activePill: 'border-slate-400 bg-slate-200/80 text-slate-900 font-semibold shadow-sm',
  },
  preparing: {
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    activePill: 'border-indigo-300 bg-indigo-100 text-indigo-800 font-semibold shadow-sm',
  },
  registered: {
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    activePill: 'border-emerald-300 bg-emerald-100 text-emerald-800 font-semibold shadow-sm',
  },
};
const navButtonClass = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-medium text-indigo-700 no-underline motion-safe:transition-colors hover:border-indigo-300 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

export default function MyHackathons() {
  const { items, loading, error: loadError, reload } = useRegistrations();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = validStatus(searchParams.get('status'));
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
  const [search, setSearch] = useState(''), [statusFilter, setStatusFilter] = useState(urlStatus);

  useEffect(() => {
    setStatusFilter(urlStatus);
  }, [urlStatus]);

  function changeStatusFilter(next) {
    const value = validStatus(next);
    setStatusFilter(value);
    const params = new URLSearchParams(searchParams);
    if (value) params.set('status', value);
    else params.delete('status');
    setSearchParams(params, { replace: true });
  }

  async function mutate(action, done) {
    setBusy(true); setError(''); setSuccess('');
    try { await action(); reload(); setSuccess(done); }
    catch (err) { setError(err.response?.data?.message || 'Không thể cập nhật. Hãy thử lại.'); }
    finally { setBusy(false); }
  }
  const now = new Date();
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
  function resetFilters() {
    setSearch('');
    changeStatusFilter('');
  }
  const currentView = viewMeta[statusFilter] || viewMeta[''];

  return <section className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{currentView.title}</h1>
        <p className="mt-1 text-sm text-slate-600">{currentView.subtitle}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/dashboard" className={navButtonClass}>← Tổng quan</Link>
        <Link to="/" className={navButtonClass}>Khám phá Hackathon →</Link>
      </div>
    </div>
    {success && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">{success}</p>}
    {error && <ErrorMessage message={error} />}
    {items.length > 0 && <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc nhanh theo trạng thái">
        <button
          type="button"
          onClick={() => changeStatusFilter('')}
          aria-pressed={statusFilter === ''}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs motion-safe:transition-colors ${statusFilter === '' ? 'border-indigo-300 bg-indigo-100 font-semibold text-indigo-800 shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-700'}`}
        >
          Tất cả <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[11px]">{items.length}</span>
        </button>
        {Object.entries(statuses).map(([value, label]) => {
          const count = items.filter(item => item.status === value).length;
          const active = statusFilter === value;
          return <button
            key={value}
            type="button"
            onClick={() => changeStatusFilter(active ? '' : value)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs motion-safe:transition-colors ${active ? statusMeta[value].activePill : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta[value].dot}`} aria-hidden="true" />
            {label} <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[11px]">{count}</span>
          </button>;
        })}
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)_auto]">
        <label className="min-w-0 text-sm font-medium text-slate-700">Tìm theo tên cuộc thi<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Nhập tên cuộc thi…" className="mt-1.5 w-full min-w-0 rounded-lg border border-slate-300 p-2.5 font-normal" /></label>
        <label className="min-w-0 text-sm font-medium text-slate-700">Lọc trạng thái<Input as="select" value={statusFilter} onChange={e => changeStatusFilter(e.target.value)} className="mt-1.5 w-full min-w-0 rounded-lg border border-slate-300 p-2.5 font-normal"><option value="">Tất cả ({items.length})</option>{Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Input></label>
        <div className="flex items-end">{hasFilter && <Button variant="secondary" onClick={resetFilters}>Đặt lại</Button>}</div>
      </div>
    </>}
    {loadError && !items.length ? <ErrorMessage message={loadError} onRetry={reload} /> : (!items.length && loading) ? <Loading /> : !items.length ? <EmptyState title={currentView.emptyTitle} hint={currentView.emptyHint} to="/" cta="Khám phá Hackathon" /> : !filteredItems.length ? <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm"><p className="font-semibold">Không có cuộc thi đã lưu nào khớp bộ lọc.</p><Button variant="text" className="mt-2" onClick={resetFilters}>Đặt lại bộ lọc</Button></div> : <div className="grid gap-4 md:grid-cols-2">{filteredItems.map(item => {
      const meta = statusMeta[item.status] || statusMeta.saved;
      const isPast = item.hackathon?.registrationDeadline && new Date(item.hackathon.registrationDeadline) < now;
      return <article className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm motion-safe:transition-shadow hover:shadow-md" key={item._id}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="min-w-0 break-words text-lg font-bold text-slate-900">{item.hackathon?.title || 'Cuộc thi không còn khả dụng'}</h2>
            <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${meta.badge}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
              {statuses[item.status] || item.status}
            </span>
          </div>
          {item.hackathon && <div className="space-y-2 text-sm text-slate-600">
            <p className="flex flex-wrap items-center gap-2">
              <span>Hạn đăng ký: <span className="font-medium text-slate-800">{new Date(item.hackathon.registrationDeadline).toLocaleString('vi-VN')}</span></span>
              {isPast && <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">Quá hạn</span>}
              {item.hackathon.archived && <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Đã lưu trữ</span>}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {!item.hackathon.archived && <Link to={`/hackathons/${item.hackathonId}`} className={navButtonClass}>Xem chi tiết</Link>}
              <a className={navButtonClass} href={item.hackathon.registrationUrl} target="_blank" rel="noopener noreferrer">Trang đăng ký chính thức ↗</a>
            </div>
          </div>}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-3">
          <label className="min-w-[180px] flex-1 text-xs font-medium text-slate-600">Trạng thái
            <Input as="select" className="mt-1 w-full max-w-full min-w-0 rounded-lg border border-slate-300 p-2 text-sm font-normal text-slate-900" aria-label={`Trạng thái ${item.hackathon?.title || 'cuộc thi'}`} value={item.status} disabled={busy} onChange={e => mutate(() => registrationsApi.status(item._id, e.target.value), 'Đã cập nhật trạng thái.')}>{Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Input>
          </label>
          <Button variant="text" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100" disabled={busy} onClick={() => { if (window.confirm(`Bỏ lưu “${item.hackathon?.title || 'cuộc thi này'}”? Bạn có thể lưu lại từ trang danh sách.`)) mutate(() => registrationsApi.remove(item._id), 'Đã bỏ lưu cuộc thi.'); }}>Bỏ lưu</Button>
        </div>
      </article>;
    })}</div>}
  </section>;
}

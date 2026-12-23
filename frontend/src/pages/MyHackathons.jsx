import Badge from '../components/Badge.jsx';
import PageHeader from '../components/PageHeader.jsx';
import '../features/registrations/savedHackathons.css';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useRegistrations } from '../features/registrations/RegistrationsContext.jsx';
import { registrationStatuses as statuses } from '../features/registrations/registrationStatus.js';
import { deadlineOf, isRegistrationOverdue, selectRegistrations } from '../features/registrations/savedHackathons.js';
import Input from '../components/Input.jsx';
import Button, { buttonClassName } from '../components/Button.jsx';
import { ManagementIcon, ManagementPagination } from '../components/AdminManagementUI.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';

const PAGE_SIZE = 12;
const badge = { saved: 'bg-[#F1F5F9] text-[#475569]', registered: 'bg-[#D1FAE5] text-[#047857]' };
// The app uses inline SVG icons; reuse its shared search/calendar/reset icons.
function SavedIcon({ name }) {
  const paths = {
    bookmark: 'M6 3h12v18l-6-4-6 4V3Z',
    check: 'm5 12 4 4L19 6',
    warning: 'm12 3 10 18H2L12 3Zm0 6v5m0 3h.01',
    external: 'M14 3h7v7m0-7L10 14M10 3H3v18h18v-7',
    close: 'm6 6 12 12M6 18 18 6',
  };
  return <svg aria-hidden="true" className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}
function formatDeadline(time) {
  const date = new Date(time);
  const pad = value => String(value).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
export default function MyHackathons() {
  const { items, loaded, loading, error: loadError, reload, updateStatus, remove, owner } = useRegistrations();
  const [params, setParams] = useSearchParams();
  const status = Object.hasOwn(statuses, params.get('status')) ? params.get('status') : '';
  const [search, setSearch] = useState(''), [deadline, setDeadline] = useState('all'), [sort, setSort] = useState('nearest');
  const [pagination, setPagination] = useState({ key: '', page: 1 });
  const [feedback, setFeedback] = useState({}), [busy, setBusy] = useState(false);
  const pending = useRef(false), activeOwner = useRef(owner); activeOwner.current = owner;
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { setFeedback({}); setSearch(''); setDeadline('all'); setSort('nearest'); }, [owner]);
  useEffect(() => {
    if (!feedback.success) return;
    const timer = setTimeout(() => setFeedback({}), 3500);
    return () => clearTimeout(timer);
  }, [feedback]);
  async function mutate(action, message) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setFeedback({});
    const startedOwner = owner;
    try {
      const accepted = await action();
      if (accepted && mounted.current && activeOwner.current === startedOwner) setFeedback({ success: message });
    } catch (error) {
      if (mounted.current && activeOwner.current === startedOwner) setFeedback({ error: error.response?.data?.message || 'Không thể cập nhật. Hãy thử lại.' });
    } finally { pending.current = false; if (mounted.current) setBusy(false); }
  }
  function reset() { setSearch(''); setDeadline('all'); setSort('nearest'); setPagination({ key: '', page: 1 }); }
  const now = Date.now();
  const counts = { saved: items.filter(item => item.status === 'saved').length, registered: items.filter(item => item.status === 'registered').length };
  const total = counts.saved + counts.registered;
  const overdue = items.filter(item => isRegistrationOverdue(item, now)).length;
  const filtered = selectRegistrations(items, { search, status, deadline, sort }, now);
  const reliable = loaded && !loadError;
  // Local search/deadline/sort are not URL-backed; keep their page state together.
  // Derive the valid page before slicing so a smaller result set never flashes empty.
  const filterKey = JSON.stringify([owner, status, search, deadline, sort]);
  const requestedPage = pagination.key === filterKey ? pagination.page : 1;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = reliable ? Math.min(requestedPage, totalPages) : requestedPage;
  const offset = (page - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(offset, offset + PAGE_SIZE);
  useEffect(() => {
    if (pagination.key !== filterKey || pagination.page !== page) setPagination({ key: filterKey, page });
  }, [filterKey, page, pagination.key, pagination.page]);

  return <section className="saved-hackathons space-y-6">
    <PageHeader title="Hackathon đã lưu" description="Quản lý và theo dõi các Hackathon bạn quan tâm." />
    {(feedback.success || feedback.error) && <div className={`sh-feedback ${feedback.error ? 'sh-feedback-error' : ''}`}>
      <p role={feedback.error ? 'alert' : 'status'}>{feedback.success || feedback.error}</p>
      <button type="button" className="sh-icon-button" aria-label="Đóng thông báo" onClick={() => setFeedback({})}><SavedIcon name="close" /></button>
    </div>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[
      ['Tổng số', total, 'indigo', 'calendar'], ['Đã lưu', counts.saved, 'slate', 'bookmark'],
      ['Đã đăng ký', counts.registered, 'emerald', 'check'], ['Quá hạn', overdue, 'red', 'warning'],
    ].map(([label, count, color, icon]) => <div key={label} className="sh-metric">
      <span className={`sh-metric-icon sh-tone-${color}`}>{icon === 'calendar' ? <ManagementIcon name="calendar" /> : <SavedIcon name={icon} />}</span>
      <div className="min-w-0"><p className="text-sm text-slate-500">{label}</p><p className="mt-1 text-3xl font-semibold tabular-nums">{reliable ? count : '—'}</p></div>
    </div>)}</div>
    <div className="sh-segments" role="group" aria-label="Trạng thái Hackathon">{[['', 'Tất cả'], ...Object.entries(statuses)].map(([value, label]) => <button
      key={value} type="button" aria-pressed={status === value}
      onClick={() => { const next = new URLSearchParams(params); if (value) next.set('status', value); else next.delete('status'); setParams(next, { replace: true }); }}
    >{label}<span>{reliable ? value ? counts[value] : total : '—'}</span></button>)}</div>
    <div className="sh-toolbar">
      <label className="sh-search"><span className="sr-only">Tên Hackathon</span><ManagementIcon name="search" /><Input density="compact" value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm kiếm Hackathon..." /></label>
      <label><span className="sr-only">Lọc hạn đăng ký</span><Input density="compact" as="select" value={deadline} onChange={event => setDeadline(event.target.value)}><option value="all">Tất cả hạn đăng ký</option><option value="open">Còn hạn</option><option value="overdue">Quá hạn</option></Input></label>
      <label><span className="sr-only">Sắp xếp</span><Input density="compact" as="select" value={sort} onChange={event => setSort(event.target.value)}><option value="nearest">Hạn đăng ký gần nhất</option><option value="farthest">Hạn đăng ký xa nhất</option><option value="newest">Mới lưu nhất</option></Input></label>
      <Button variant="text" className="sh-reset" onClick={reset}><ManagementIcon name="reset" />Đặt lại</Button>
    </div>
    {loading && <div role="status"><Loading />{loaded && <p className="text-sm text-slate-500">Đang làm mới danh sách…</p>}</div>}
    {loadError ? <ErrorMessage message={loadError} onRetry={reload} /> : loaded && <>
      <p role="status" className="text-sm text-slate-500">Hiển thị {filtered.length ? offset + 1 : 0}–{Math.min(offset + PAGE_SIZE, filtered.length)} trên {filtered.length} Hackathon</p>
      {!items.length ? <EmptyState artwork title="Bạn chưa lưu Hackathon nào." to="/" cta="Khám phá Hackathon" /> : !filtered.length ? <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center"><p>Không tìm thấy Hackathon phù hợp.</p><Button variant="text" onClick={reset}>Đặt lại bộ lọc</Button></div> : <div className="sh-grid">{pageItems.map(item => {
        const hackathon = item.hackathon;
        const time = deadlineOf(item);
        const isOverdue = isRegistrationOverdue(item, now);
        const remaining = time === null ? null : Math.max(0, Math.ceil((time - now) / 60000));
        const deadlineTone = item.status === 'registered' ? 'registered' : isOverdue ? 'overdue' : 'saved';
        return <article key={item._id} className="sh-card">
          <div className="sh-card-header">
            <span className="sh-event-icon"><ManagementIcon name="calendar" /></span>
            <div className="sh-badges"><Badge className={`${badge[item.status] || badge.saved} ring-inset ring-black/5`}>{statuses[item.status]}</Badge>{isOverdue && <Badge className="bg-red-100 text-red-700 ring-red-200">Quá hạn</Badge>}{hackathon?.archived && <Badge className="bg-slate-100 text-slate-600 ring-slate-200">Đã lưu trữ</Badge>}</div>
            <button type="button" className="sh-icon-button sh-bookmark" title="Bỏ lưu" aria-label={`Bỏ lưu ${hackathon?.title || 'Hackathon này'}`} disabled={busy} onClick={() => { if (window.confirm(`Bỏ lưu “${hackathon?.title || 'Hackathon này'}”?`)) mutate(() => remove(item._id), 'Đã bỏ lưu Hackathon.'); }}><SavedIcon name="bookmark" /></button>
          </div>
          <div>
            <h2 className="sh-card-title">{hackathon?.title || 'Hackathon không còn khả dụng'}</h2>
            {(hackathon?.topic || hackathon?.format) && <p className="mt-2 text-sm text-slate-500">{[hackathon.topic, hackathon.format].filter(Boolean).join(' · ')}</p>}
          </div>
          <div className={`sh-deadline sh-deadline-${deadlineTone}`}>
            <ManagementIcon name="calendar" />
            <div className="min-w-0"><p className="text-xs font-medium">Hạn đăng ký</p><p className="mt-1 text-sm font-semibold">{time === null ? 'Chưa có thông tin' : <time dateTime={new Date(time).toISOString()}>{formatDeadline(time)}</time>}</p>
              {isOverdue ? <p className="mt-1 text-xs">Đã quá hạn đăng ký</p> : time !== null && time >= now && <p className="mt-1 text-xs">Còn {remaining >= 1440 ? `${Math.floor(remaining / 1440)} ngày ${Math.floor(remaining % 1440 / 60)} giờ` : remaining >= 60 ? `${Math.floor(remaining / 60)} giờ ${remaining % 60} phút` : `${remaining} phút`}</p>}
            </div>
          </div>
          <div className="sh-card-footer">
            <div className="sh-card-actions">
              {hackathon && !hackathon.archived && <Link className={buttonClassName('secondary', 'compact')} to={`/hackathons/${item.hackathonId}`}>Xem chi tiết</Link>}
              <Button variant={item.status === 'registered' ? 'secondary' : 'primary'} density="compact" disabled={busy} onClick={() => mutate(() => updateStatus(item._id, item.status === 'registered' ? 'saved' : 'registered'), 'Đã cập nhật trạng thái.')}>
                {item.status === 'registered' ? 'Chuyển về Đã lưu' : 'Đánh dấu đã đăng ký'}
              </Button>
            </div>
            {hackathon?.registrationUrl && <a className="sh-external" href={hackathon.registrationUrl} target="_blank" rel="noopener noreferrer">Trang đăng ký chính thức<SavedIcon name="external" /></a>}
          </div>
        </article>;
      })}</div>}
      {filtered.length > 0 && <ManagementPagination page={page} totalPages={totalPages} onPrevious={() => setPagination({ key: filterKey, page: Math.max(1, page - 1) })} onNext={() => setPagination({ key: filterKey, page: Math.min(page + 1, totalPages) })} loading={loading} label="Phân trang Hackathon đã lưu" />}
    </>}
  </section>;
}

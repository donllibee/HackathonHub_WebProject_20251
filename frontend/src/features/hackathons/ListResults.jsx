import { ManagementPagination } from '../../components/AdminManagementUI.jsx';
import Loading from '../../components/Loading.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { useSearchParams } from 'react-router-dom';
import OfflineCacheNotice from './OfflineCacheNotice.jsx';
export default function ListResults({ state, children, retry, admin = false }) {
  const [query, setQuery] = useSearchParams();
  if (admin) {
    if (state.loading) return <Loading>Đang tải Hackathon…</Loading>;
    if (state.error) return <ErrorMessage message={state.error} onRetry={retry} />;
    const { total, page, limit, items } = state.data;
    const pages = Math.max(1, Math.ceil(total / limit));
    const change = next => { const params = new URLSearchParams(query); params.set('page', next); setQuery(params); };
    return <div className="space-y-5"><p role="status" className="text-sm text-slate-600">{total.toLocaleString('vi-VN')} cuộc thi</p>{items.length ? children : <EmptyState title="Không có cuộc thi phù hợp" hint="Thử thay đổi hoặc đặt lại bộ lọc." />}{total > 0 && <ManagementPagination page={page} totalPages={pages} onPrevious={() => change(page > pages ? 1 : page - 1)} onNext={() => change(page + 1)} label="Phân trang Hackathon quản trị" />}</div>;
  }
  if (state.loading) return <div role="status" aria-label="Đang tải Hackathon"><p className="mb-4 text-sm text-slate-600">Đang tải Hackathon…</p><div aria-hidden="true" className="discovery-grid">{[1, 2, 3].map(key => <div key={key} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 motion-safe:animate-pulse"><div className="h-4 w-1/2 rounded bg-slate-100" /><div className="h-6 w-4/5 rounded bg-slate-200" /><div className="h-16 rounded bg-slate-100" /><div className="h-10 rounded bg-slate-100" /></div>)}</div></div>;
  if (state.error) return <ErrorMessage message={state.error} onRetry={retry} />;
  const { total, page, limit } = state.data;
  const pages = Math.max(1, Math.ceil(total / limit));
  function change(next) { const params = new URLSearchParams(query); params.set('page', next); setQuery(params); }
  return <>
    {state.fromCache && <OfflineCacheNotice savedAt={state.cachedAt} onRetry={retry} />}
    <p role="status" className="my-4 text-sm font-medium text-slate-600">{total.toLocaleString('vi-VN')} cuộc thi{total > 0 && ` · Trang ${page} / ${pages}`}</p>
    {state.data.items.length ? children : <div className="space-y-3"><EmptyState artwork title="Không có cuộc thi phù hợp." hint="Thử tìm tên ngắn hơn hoặc bỏ bớt bộ lọc." /><button type="button" className="min-h-11 text-sm font-semibold text-indigo-700 underline underline-offset-4" onClick={() => setQuery({})}>Xóa bộ lọc và xem tất cả</button></div>}
    {total > 0 && <ManagementPagination page={page} totalPages={pages} onPrevious={() => change(page > pages ? 1 : page - 1)} onNext={() => change(page + 1)} label="Phân trang khám phá Hackathon" />}

  </>;
}

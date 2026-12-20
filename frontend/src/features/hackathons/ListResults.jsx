import { ManagementPagination } from '../../components/AdminManagementUI.jsx';
import Loading from '../../components/Loading.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import { useSearchParams } from 'react-router-dom';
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
  if (state.loading) return <Loading>Đang tải Hackathon…</Loading>;
  if (state.error) return <div role="alert" className="my-4 rounded border border-red-200 p-4"><p>{state.error}</p><button onClick={retry} className="mt-3 underline">Thử lại</button></div>;
  const { total, page, limit } = state.data;
  const pages = Math.max(1, Math.ceil(total / limit));
  function change(next) { const params = new URLSearchParams(query); params.set('page', next); setQuery(params); }
  return <>
    <p role="status" className="my-4">{total} cuộc thi</p>
    {state.data.items.length ? children : <EmptyState artwork title="Không có cuộc thi phù hợp." hint="Hãy thay đổi bộ lọc." />}
    {total > 0 && <ManagementPagination page={page} totalPages={pages} onPrevious={() => change(page > pages ? 1 : page - 1)} onNext={() => change(page + 1)} label="Phân trang khám phá Hackathon" />}

  </>;
}

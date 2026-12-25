import Button from './Button.jsx';

export function ManagementIcon({ name }) {
  const paths = {
    plus: 'M12 5v14M5 12h14',
    search: 'M21 21l-4.5-4.5M18 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0',
    reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
    calendar: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2',
    edit: 'M12 20H4V12M14 4l6 6M8 16l3-1L21 5l-4-4L7 11l-1 5h2',
    archive: 'M3 3h18v5H3zM5 8v13h14V8M10 12h4',
    restore: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
    security: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10ZM9 12l2 2 4-4',
    logout: 'M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4M16 17l5-5-5-5M21 12H9',
    check: 'm5 12 4 4L19 6',
    arrowLeft: 'm12 5-7 7 7 7M5 12h14',
    arrowRight: 'm12 5 7 7-7 7M19 12H5',
    key: 'M15 14a6 6 0 1 0-5-5L2 17v5h5v-3h3v-3l5-2ZM16 7h.01',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  };
  return <svg aria-hidden="true" className="hh-icon-action shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

// Presentation only: callers own totals, page correction and data fetching.
export function ManagementPagination({ page, totalPages, onPrevious, onNext, loading = false, disabled = false, label = 'Phân trang' }) {
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(totalPages) || totalPages < 1) return null;
  return <nav aria-label={label} aria-busy={loading} className="flex w-full min-w-0 flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-5">
    <p className="text-sm text-slate-500">Trang <span className="font-medium text-slate-800">{page}</span> / {totalPages}</p>
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" className="min-h-11 bg-white" disabled={disabled || loading || page <= 1} onClick={onPrevious}>Trang trước</Button>
      <Button variant="secondary" className="min-h-11 bg-white" disabled={disabled || loading || page >= totalPages} onClick={onNext}>Trang sau</Button>
    </div>
  </nav>;
}

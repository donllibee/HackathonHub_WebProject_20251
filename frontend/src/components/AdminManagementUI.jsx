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
  };
  return <svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export function ManagementPagination({ page, limit, total, onChange, label }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-5">
    <p className="text-sm text-slate-500">Trang <span className="font-medium text-slate-800">{page}</span> / {pages}</p>
    <div className="flex flex-wrap gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>Trang trước</Button><Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>Trang sau</Button>{page > pages && <Button variant="text" onClick={() => onChange(1)}>Về trang đầu</Button>}</div>
  </nav>;
}

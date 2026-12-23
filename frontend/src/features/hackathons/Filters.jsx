import { ManagementIcon } from '../../components/AdminManagementUI.jsx';
import Button from '../../components/Button.jsx';
import Input from '../../components/Input.jsx';
import { useSearchParams } from 'react-router-dom';
export default function Filters({ admin = false }) {
  const [query, setQuery] = useSearchParams();
  function submit(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) if (String(value).trim()) params.set(key, String(value).trim());
    if (admin && query.has('archived')) params.set('archived', query.get('archived'));
    setQuery(params);
  }
  const active = [['Tên', query.get('q')], ['Chủ đề', query.get('topic')], ['Hình thức', query.get('format')], ['Trạng thái', query.get('openOnly') === 'true' ? 'Còn hạn đăng ký' : '']].filter(([, v]) => v);
  return <div className={admin ? "my-6 space-y-2" : "discovery-filters my-6 space-y-2"}>
    <form key={query.toString()} onSubmit={submit} className={admin ? "grid min-w-0 grid-cols-1 items-end gap-4 rounded-xl border border-slate-200 bg-white p-4 text-sm font-medium shadow-sm sm:grid-cols-2 xl:grid-cols-5" : "grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto_auto]"}>
      <label className="min-w-0"><span className={admin ? undefined : 'sr-only'}>Tên cuộc thi</span><span className="relative block"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><ManagementIcon name="search" /></span><Input density="compact" name="q" placeholder="Tìm tên Hackathon…" maxLength={200} defaultValue={query.get('q') || ''} className="mt-1 pl-9" /></span></label>
      <label className="min-w-0">Chủ đề<Input density="compact" name="topic" maxLength={100} placeholder="vd: AI, Web, FinTech" defaultValue={query.get('topic') || ''} className="mt-1" /></label>
      <label>Hình thức<Input density="compact" as="select" name="format" defaultValue={query.get('format') || ''} className="mt-1"><option value="">Tất cả</option><option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option></Input></label>
      <label className="flex items-center gap-2 self-end min-h-11"><input name="openOnly" value="true" type="checkbox" defaultChecked={query.get('openOnly') === 'true'} />Còn hạn đăng ký</label>
      <div className={admin ? "flex flex-wrap items-center gap-2 self-end sm:col-span-2 xl:col-span-1" : "flex flex-wrap items-center gap-3 self-end"}><Button density="compact" type="submit">Tìm kiếm</Button><Button density="compact" variant={admin ? 'secondary' : 'text'} onClick={() => setQuery(admin && query.has('archived') ? { archived: query.get('archived') } : {})}>{admin && <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 11a9 9 0 1 1 2 7M3 4v7h7" /></svg>}Đặt lại</Button></div>
    </form>
    {active.length > 0 && <p className="min-w-0 break-words text-sm text-slate-600">Đang lọc: {active.map(([k, v]) => `${k}: “${v}”`).join(' · ')}</p>}
  </div>;
}

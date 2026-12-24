import { SearchInput, ResetButton } from '../../components/FilterControls.jsx';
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
  return <div className="my-6 space-y-2">
    <form key={query.toString()} onSubmit={submit} className="hh-filter-toolbar sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
      <label>Tên cuộc thi<SearchInput name="q" placeholder="Tìm tên Hackathon…" maxLength={200} defaultValue={query.get('q') || ''} /></label>
      <label>Chủ đề<Input name="topic" maxLength={100} placeholder="vd: AI, Web, FinTech" defaultValue={query.get('topic') || ''} /></label>
      <label>Hình thức<Input as="select" name="format" defaultValue={query.get('format') || ''}><option value="">Tất cả</option><option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option></Input></label>
      <label className="flex min-h-11 items-center gap-2"><input name="openOnly" value="true" type="checkbox" defaultChecked={query.get('openOnly') === 'true'} />Còn hạn đăng ký</label>
      <div className="flex flex-wrap items-center gap-3"><Button density="compact" type="submit">Tìm kiếm</Button><ResetButton onClick={() => setQuery(admin && query.has('archived') ? { archived: query.get('archived') } : {})}>Đặt lại</ResetButton></div>
    </form>
    {active.length > 0 && <p className="min-w-0 break-words text-sm text-slate-600">Đang lọc: {active.map(([k, v]) => `${k}: “${v}”`).join(' · ')}</p>}
  </div>;
}

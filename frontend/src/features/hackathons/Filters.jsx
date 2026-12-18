import Button from '../../components/Button.jsx';
import Input from '../../components/Input.jsx';
import { useSearchParams } from 'react-router-dom';
export default function Filters() {
  const [query, setQuery] = useSearchParams();
  function submit(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) if (String(value).trim()) params.set(key, String(value).trim());
    setQuery(params);
  }
  const active = [['Tên', query.get('q')], ['Chủ đề', query.get('topic')], ['Hình thức', query.get('format')], ['Trạng thái', query.get('openOnly') === 'true' ? 'Còn hạn đăng ký' : '']].filter(([, v]) => v);
  return <div className="my-6 space-y-2">
    <form key={query.toString()} onSubmit={submit} className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
      <label className="min-w-0">Tên cuộc thi<Input name="q" maxLength={200} defaultValue={query.get('q') || ''} className="mt-1 w-full min-w-0 rounded border border-slate-400 p-2" /></label>
      <label className="min-w-0">Chủ đề<Input name="topic" maxLength={100} placeholder="vd: AI, Web, FinTech" defaultValue={query.get('topic') || ''} className="mt-1 w-full min-w-0 rounded border border-slate-400 p-2" /><span className="mt-1 block text-xs text-slate-500">Khớp chính xác theo tên chủ đề.</span></label>
      <label>Hình thức<Input as="select" name="format" defaultValue={query.get('format') || ''} className="mt-1 w-full rounded border border-slate-400 p-2"><option value="">Tất cả</option><option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option></Input></label>
      <label className="flex items-center gap-2 self-center"><input name="openOnly" value="true" type="checkbox" defaultChecked={query.get('openOnly') === 'true'} />Còn hạn đăng ký</label>
      <div className="flex items-center gap-3 self-center"><Button type="submit" className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-800">Tìm kiếm</Button><Button variant="text" onClick={() => setQuery({})} className="text-sm font-medium text-indigo-700 underline underline-offset-4">Đặt lại</Button></div>
    </form>
    {active.length > 0 && <p className="min-w-0 break-words text-sm text-slate-600">Đang lọc: {active.map(([k, v]) => `${k}: “${v}”`).join(' · ')}</p>}
  </div>;
}

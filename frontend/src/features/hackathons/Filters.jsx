import { useSearchParams } from 'react-router-dom';
export default function Filters() {
  const [query, setQuery] = useSearchParams();
  function submit(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) if (String(value).trim()) params.set(key, String(value).trim());
    setQuery(params);
  }
  return <form key={query.toString()} onSubmit={submit} className="my-6 grid min-w-0 grid-cols-1 gap-3 rounded-xl bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
    <label className="min-w-0">Tên cuộc thi<input name="q" maxLength={200} defaultValue={query.get('q') || ''} className="mt-1 w-full min-w-0 rounded border p-2" /></label>
    <label className="min-w-0">Chủ đề<input name="topic" maxLength={100} defaultValue={query.get('topic') || ''} className="mt-1 w-full min-w-0 rounded border p-2" /></label>
    <label>Hình thức<select name="format" defaultValue={query.get('format') || ''} className="mt-1 w-full rounded border p-2"><option value="">Tất cả</option><option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option></select></label>
    <label className="flex items-center gap-2"><input name="openOnly" value="true" type="checkbox" defaultChecked={query.get('openOnly') === 'true'} />Còn hạn đăng ký</label>
    <div className="flex items-center gap-3"><button className="rounded bg-indigo-700 px-4 py-2 text-white">Tìm kiếm</button><button type="button" onClick={() => setQuery({})} className="underline">Đặt lại</button></div>
  </form>;
}

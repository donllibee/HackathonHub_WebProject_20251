import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { archiveHackathon } from '../api/hackathons.js';
import Filters from '../features/hackathons/Filters.jsx';
import HackathonForm from '../features/hackathons/HackathonForm.jsx';
import ListResults from '../features/hackathons/ListResults.jsx';
import useHackathons from '../features/hackathons/useHackathons.js';
export default function AdminHackathons() {
  const [query] = useSearchParams(); const [revision, setRevision] = useState(0);
  const state = useHackathons(query, true, revision);
  const [editor, setEditor] = useState(null); const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
  async function archive(item) {
    if (!window.confirm(`Lưu trữ “${item.title}”? Cuộc thi sẽ ẩn khỏi danh sách công khai.`)) return;
    setBusy(true); setMessage('');
    try { await archiveHackathon(item._id); setMessage('Đã lưu trữ Hackathon.'); setRevision(value => value + 1); }
    catch (e) { setMessage(e.response?.data?.message || 'Không thể kết nối máy chủ.'); }
    finally { setBusy(false); }
  }
  return <section><h1 className="text-3xl font-bold">Quản lý Hackathon</h1>
    <button disabled={!!editor || busy} onClick={() => { setEditor({}); setMessage(''); }} className="mt-4 rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-50">Thêm cuộc thi</button>
    {editor && <HackathonForm key={editor._id || 'new'} item={editor._id ? editor : null} onCancel={() => setEditor(null)} onSaved={() => { setEditor(null); setMessage('Đã lưu Hackathon.'); setRevision(value => value + 1); }} />}
    <p role="status" className="mt-4">{message}</p><Filters />
    <ListResults state={state} retry={() => setRevision(value => value + 1)}><div className="space-y-3">{state.data?.items.map(item => <article key={item._id} className="flex flex-wrap items-center gap-4 rounded-xl border bg-white p-4">
      <div className="min-w-0 flex-1"><h2 className="break-words text-lg font-bold">{item.title}</h2><p>{item.topic} · {item.format} · {item.archived ? 'Đã lưu trữ' : 'Đang hiển thị'}</p></div>
      {!item.archived && <div className="flex gap-4"><button disabled={busy || !!editor} onClick={() => { setEditor(item); setMessage(''); }} className="text-indigo-700 underline disabled:opacity-50">Sửa</button><button disabled={busy || !!editor} onClick={() => archive(item)} className="text-red-700 underline disabled:opacity-50">Lưu trữ</button></div>}
    </article>)}</div></ListResults>
  </section>;
}

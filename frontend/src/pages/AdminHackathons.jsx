import { ManagementIcon } from '../components/AdminManagementUI.jsx';
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { archiveHackathon, restoreHackathon } from '../api/hackathons.js';
import Button from '../components/Button.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Filters from '../features/hackathons/Filters.jsx';
import HackathonEditor from '../features/hackathons/HackathonEditor.jsx';
import ListResults from '../features/hackathons/ListResults.jsx';
import useHackathons from '../features/hackathons/useHackathons.js';
export default function AdminHackathons() {
  const [query, setQuery] = useSearchParams(); const [revision, setRevision] = useState(0);
  const state = useHackathons(query, true, revision);
  const pending = useRef(false);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState(null); const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
  async function archive(item) {
    if (pending.current) return;
    if (!window.confirm(item.archived ? `Khôi phục “${item.title}”? Cuộc thi sẽ hiển thị trở lại theo chính sách công khai.` : `Lưu trữ “${item.title}”? Cuộc thi sẽ ẩn khỏi danh sách công khai.`)) return;
    pending.current = true; setBusy(true); setMessage(''); setError('');
    try { await (item.archived ? restoreHackathon(item._id) : archiveHackathon(item._id)); setMessage(item.archived ? 'Đã khôi phục Hackathon.' : 'Đã lưu trữ Hackathon.'); setRevision(value => value + 1); }
    catch (e) { setError(e.response?.data?.message || 'Không thể kết nối máy chủ.'); }
    finally { pending.current = false; setBusy(false); }
  }
  return <section className="min-w-0 space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4"><div className="space-y-2"><p className="text-sm font-semibold text-indigo-700">Quản trị cuộc thi</p><h1 className="text-2xl font-bold tracking-tight sm:text-3xl text-slate-900">Quản lý Hackathon</h1><p className="text-slate-600">Tạo, chỉnh sửa và lưu trữ các cuộc thi trên hệ thống.</p></div>
      <Button disabled={!!editor || busy} onClick={() => { setEditor({}); setMessage(''); setError(''); }}><ManagementIcon name="plus" />Thêm cuộc thi</Button>
    </header>
    {editor && <HackathonEditor key={editor._id || 'new'} item={editor} onCancel={() => setEditor(null)} onSaved={() => { setEditor(null); setMessage('Đã lưu Hackathon.'); setRevision(value => value + 1); }} />}
    {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">{message}</p>}
    <ErrorMessage message={error} />
    {busy && <p role="status" className="text-sm text-slate-600">Đang cập nhật trạng thái Hackathon…</p>}
    <nav aria-label="Trạng thái lưu trữ Hackathon" className="flex flex-wrap gap-5 border-b border-slate-200">{[['', 'Tất cả'], ['false', 'Đang hiển thị'], ['true', 'Đang lưu trữ']].map(([value, label]) => <Button key={value} variant="text" className={`rounded-none border-b-2 px-1 py-3 text-sm font-medium ${(query.get('archived') || '') === value ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'}`} aria-current={(query.get('archived') || '') === value ? 'page' : undefined} onClick={() => { const params = new URLSearchParams(query); params.delete('page'); if (value) params.set('archived', value); else params.delete('archived'); setQuery(params); }}>{label}</Button>)}</nav>
    <Filters admin />
    <ListResults admin state={state} retry={() => setRevision(value => value + 1)}>
      <div role="region" aria-label="Danh sách Hackathon, có thể cuộn ngang" tabIndex={0} className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"><table className="w-full text-left text-sm"><caption className="sr-only">Danh sách Hackathon</caption><thead className="border-b border-slate-200 bg-slate-50 text-slate-600"><tr>{['Cuộc thi', 'Deadline', 'Trạng thái', 'Thao tác'].map(label => <th scope="col" key={label} className="px-4 py-3 font-semibold">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">
        {state.data?.items.map(item => <tr key={item._id} className="hover:bg-slate-50/80">
          <td className="px-4 py-4"><h2 className="min-w-40 max-w-sm break-words font-semibold text-slate-900">{item.title}</h2><p className="mt-1 max-w-sm break-words text-xs text-slate-500">{item.organizer} · {item.topic} · {item.format}</p></td>
          <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600"><p className="flex items-center gap-2 font-medium text-slate-700"><ManagementIcon name="calendar" />Hạn đăng ký: {new Date(item.registrationDeadline).toLocaleString('vi-VN')}</p><p className="mt-1">Bắt đầu: {new Date(item.startDate).toLocaleString('vi-VN')}</p></td>
          <td className="whitespace-nowrap px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.archived ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-700'}`}>{item.archived ? 'Đã lưu trữ' : 'Đang hiển thị'}</span></td>
          <td className="px-4 py-4"><div className="flex gap-2"><Button variant="ghost" className="text-indigo-700 hover:bg-indigo-50" disabled={busy || !!editor} aria-label={`Sửa ${item.title}`} onClick={() => { setEditor(item); setMessage(''); setError(''); }}><ManagementIcon name="edit" />Sửa</Button><Button variant="ghost" className={item.archived ? 'text-emerald-700 hover:bg-emerald-50' : 'text-amber-700 hover:bg-amber-50'} disabled={busy || !!editor} aria-label={`${item.archived ? 'Khôi phục' : 'Lưu trữ'} ${item.title}`}  onClick={() => archive(item)}><ManagementIcon name={item.archived ? 'restore' : 'archive'} />{item.archived ? 'Khôi phục' : 'Lưu trữ'}</Button></div></td>
        </tr>)}
      </tbody></table></div>
    </ListResults>
  </section>;
}

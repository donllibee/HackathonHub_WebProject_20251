import Button from '../../components/Button.jsx';
import Input from '../../components/Input.jsx';
import { useEffect, useRef, useState } from 'react';
import { saveHackathon } from '../../api/hackathons.js';
const fields = [['title', 'Tên cuộc thi', 200], ['organizer', 'Ban tổ chức', 200], ['topic', 'Chủ đề', 100], ['location', 'Địa điểm', 200], ['registrationUrl', 'URL đăng ký', 2048], ['sourceUrl', 'URL nguồn (tùy chọn)', 2048]];
function localDate(value) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}
export default function HackathonForm({ item, onSaved, onCancel, modal = false, onBusyChange }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const formRef = useRef(null);
  const pending = useRef(false);
  const firstInputRef = useRef(null);
  useEffect(() => {
    if (modal) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    formRef.current?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
    firstInputRef.current?.focus({ preventScroll: true });
  }, [modal]);
  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    setError('');
    const input = Object.fromEntries(new FormData(event.currentTarget));
    for (const field of ['registrationDeadline', 'startDate', 'endDate']) input[field] = input[field] ? new Date(input[field]).toISOString() : null;
    if (!input.sourceUrl.trim()) input.sourceUrl = null;
    if (input.registrationDeadline > input.startDate || (input.endDate && input.endDate < input.startDate)) { setError('Hạn đăng ký phải trước hoặc bằng ngày bắt đầu; ngày kết thúc phải sau hoặc bằng ngày bắt đầu.'); return; }
    pending.current = true; setBusy(true); onBusyChange?.(true);
    try { await saveHackathon(input, item?._id); onSaved(); }
    catch (e) { setError(e.response?.data?.message || 'Không thể kết nối máy chủ.'); }
    finally { pending.current = false; setBusy(false); onBusyChange?.(false); }
  }
  return <form ref={formRef} onSubmit={submit} className={modal ? "space-y-5 p-5 sm:p-6" : "my-6 space-y-4 rounded-xl border border-indigo-200 bg-white p-5"}>
    {!modal && <h2 className="text-xl font-bold">{item ? 'Sửa Hackathon' : 'Thêm Hackathon'}</h2>}
    <p className="text-sm text-slate-600">Các trường không ghi “tùy chọn” là bắt buộc. Thời gian được nhập theo giờ địa phương.</p>
    <fieldset disabled={busy} className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map(([name, label, maxLength], idx) => <label key={name}>{label}<Input ref={idx === 0 ? firstInputRef : undefined} name={name} required={name !== 'sourceUrl'} type={name.endsWith('Url') ? 'url' : 'text'} maxLength={maxLength} defaultValue={item?.[name] || ''} className="mt-1 w-full rounded border p-2" /></label>)}
      <label>Hình thức<Input as="select" name="format" defaultValue={item?.format || 'online'} className="mt-1 w-full rounded border p-2"><option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option></Input></label>
      {[['registrationDeadline', 'Hạn đăng ký'], ['startDate', 'Ngày bắt đầu'], ['endDate', 'Ngày kết thúc (tùy chọn)']].map(([name, label]) => <label key={name}>{label}<Input name={name} type="datetime-local" step="1" required={name !== 'endDate'} defaultValue={localDate(item?.[name])} className="mt-1 w-full min-w-0 rounded border p-2" /></label>)}
      <label className="sm:col-span-2">Mô tả<Input as="textarea" name="description" required maxLength={10000} rows={5} defaultValue={item?.description || ''} className="mt-1 w-full rounded border p-2" /></label>
    </fieldset>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className={modal ? "sticky -bottom-5 z-10 -mx-5 flex flex-wrap justify-end gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:-bottom-6 sm:-mx-6 sm:px-6" : "flex gap-4"}><Button type="submit" disabled={busy} className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-50">{busy ? 'Đang lưu…' : 'Lưu Hackathon'}</Button><Button variant="secondary" disabled={busy} onClick={onCancel}>Hủy</Button></div>
  </form>;
}

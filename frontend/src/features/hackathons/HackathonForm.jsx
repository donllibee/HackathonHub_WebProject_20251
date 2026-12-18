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
export default function HackathonForm({ item, onSaved, onCancel }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const formRef = useRef(null);
  const firstInputRef = useRef(null);
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    formRef.current?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
    firstInputRef.current?.focus({ preventScroll: true });
  }, []);
  async function submit(event) {
    event.preventDefault(); setError('');
    const input = Object.fromEntries(new FormData(event.currentTarget));
    for (const field of ['registrationDeadline', 'startDate', 'endDate']) input[field] = input[field] ? new Date(input[field]).toISOString() : null;
    if (!input.sourceUrl.trim()) input.sourceUrl = null;
    if (input.registrationDeadline > input.startDate || (input.endDate && input.endDate < input.startDate)) { setError('Hạn đăng ký phải trước hoặc bằng ngày bắt đầu; ngày kết thúc phải sau hoặc bằng ngày bắt đầu.'); return; }
    setBusy(true);
    try { await saveHackathon(input, item?._id); onSaved(); }
    catch (e) { setError(e.response?.data?.message || 'Không thể kết nối máy chủ.'); }
    finally { setBusy(false); }
  }
  return <form ref={formRef} onSubmit={submit} className="my-6 space-y-4 rounded-xl border border-indigo-200 bg-white p-5">
    <h2 className="text-xl font-bold">{item ? 'Sửa Hackathon' : 'Thêm Hackathon'}</h2>
    <fieldset disabled={busy} className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map(([name, label, maxLength], idx) => <label key={name}>{label}<Input ref={idx === 0 ? firstInputRef : undefined} name={name} required={name !== 'sourceUrl'} type={name.endsWith('Url') ? 'url' : 'text'} maxLength={maxLength} defaultValue={item?.[name] || ''} className="mt-1 w-full rounded border p-2" /></label>)}
      <label>Hình thức<Input as="select" name="format" defaultValue={item?.format || 'online'} className="mt-1 w-full rounded border p-2"><option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option></Input></label>
      {[['registrationDeadline', 'Hạn đăng ký'], ['startDate', 'Ngày bắt đầu'], ['endDate', 'Ngày kết thúc (tùy chọn)']].map(([name, label]) => <label key={name}>{label}<Input name={name} type="datetime-local" step="1" required={name !== 'endDate'} defaultValue={localDate(item?.[name])} className="mt-1 w-full min-w-0 rounded border p-2" /></label>)}
      <label className="sm:col-span-2">Mô tả<Input as="textarea" name="description" required maxLength={10000} rows={5} defaultValue={item?.description || ''} className="mt-1 w-full rounded border p-2" /></label>
    </fieldset>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className="flex gap-4"><Button type="submit" disabled={busy} className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-50">{busy ? 'Đang lưu…' : 'Lưu Hackathon'}</Button><Button variant="secondary" disabled={busy} onClick={onCancel} className="underline">Hủy</Button></div>
  </form>;
}

import { useState } from 'react';
import client from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const roleLabels = { admin: 'Quản trị', user: 'Thành viên' };

export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name); const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState('');
  const [success, setSuccess] = useState(''); const [error, setError] = useState('');
  async function save(e) {
    e.preventDefault(); setFieldError(''); setSuccess(''); setError('');
    const trimmed = name.trim();
    if (!trimmed) { setFieldError('Vui lòng nhập họ tên.'); return; }
    if (trimmed.length > 100) { setFieldError('Họ tên tối đa 100 ký tự.'); return; }
    setBusy(true);
    try { setUser((await client.patch('/auth/me', { name: trimmed })).data.data); setName(trimmed); setSuccess('Đã cập nhật hồ sơ.'); }
    catch (err) { setError(err.response?.data?.message || 'Không thể kết nối máy chủ.'); }
    finally { setBusy(false); }
  }
  return <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6">
    <h1 className="text-2xl font-bold sm:text-3xl">Hồ sơ</h1>
    <dl className="mt-4 space-y-1 text-slate-700"><div><dt className="inline font-medium">Email: </dt><dd className="inline break-all">{user.email}</dd></div><div><dt className="inline font-medium">Vai trò: </dt><dd className="inline">{roleLabels[user.role] || user.role}</dd></div></dl>
    <form noValidate onSubmit={save} className="mt-6 space-y-4">
      <label className="block">Họ tên<input required maxLength={100} value={name} onChange={e => { setName(e.target.value); setFieldError(''); setSuccess(''); }} aria-invalid={Boolean(fieldError)} aria-describedby={fieldError ? 'profile-name-err' : undefined} className="mt-2 w-full min-w-0 rounded-lg border border-slate-400 p-3" />{fieldError && <span id="profile-name-err" className="mt-1 block text-sm text-red-700">{fieldError}</span>}</label>
      <button disabled={busy} className="rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60">{busy ? 'Đang lưu…' : 'Lưu hồ sơ'}</button>
    </form>
    {success && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}
    {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
  </section>;
}

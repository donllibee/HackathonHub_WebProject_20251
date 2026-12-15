import { useState } from 'react';
import client from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
export default function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name); const [busy, setBusy] = useState(false); const [message, setMessage] = useState('');
  async function save(e) {
    e.preventDefault(); setBusy(true); setMessage('');
    try { setUser((await client.patch('/auth/me', { name })).data.data); setMessage('Đã cập nhật hồ sơ.'); }
    catch (error) { setMessage(error.response?.data?.message || 'Không thể kết nối máy chủ.'); }
    finally { setBusy(false); }
  }
  return <section className="mx-auto max-w-lg rounded-2xl bg-white p-6 shadow-sm">
    <h1 className="text-3xl font-bold">Hồ sơ</h1>
    <p className="mt-4 break-all">Email: {user.email}</p><p>Vai trò: {user.role}</p>
    <form onSubmit={save} className="mt-6 space-y-4"><label className="block">Họ tên<input required maxLength={100} value={name} onChange={e => setName(e.target.value)} className="mt-2 w-full rounded-lg border p-3" /></label>
      <button disabled={busy} className="rounded-lg bg-indigo-600 p-3 text-white disabled:opacity-60">{busy ? 'Đang lưu…' : 'Lưu hồ sơ'}</button></form>
    <p role="status" className="mt-4">{message}</p>
  </section>;
}

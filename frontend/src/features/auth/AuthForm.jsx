import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
export default function AuthForm({ register = false }) {
  const { authenticate, error: sessionError } = useAuth();
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const navigate = useNavigate(); const location = useLocation();
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    const form = new FormData(event.currentTarget);
    const input = { email: form.get('email'), password: form.get('password') };
    if (register) input.name = form.get('name');
    try {
      await authenticate(register ? 'register' : 'login', input);
      const target = location.state?.from;
      navigate(typeof target === 'string' && target.startsWith('/') && !target.startsWith('//') ? target : '/profile', { replace: true });
    } catch (e) { setError(e.response?.data?.message || 'Không thể kết nối máy chủ.'); }
    finally { setBusy(false); }
  }
  const style = 'mt-2 w-full rounded-lg border border-slate-300 p-3';
  return <section className="mx-auto max-w-md rounded-2xl bg-white p-6 shadow-sm">
    <h1 className="text-3xl font-bold">{register ? 'Đăng ký' : 'Đăng nhập'}</h1>
    {(error || sessionError) && <p role="alert" className="mt-4 text-red-700">{error || sessionError}</p>}
    <form onSubmit={submit} className="mt-6 space-y-4">
      {register && <label className="block">Họ tên<input name="name" required maxLength={100} autoComplete="name" className={style} /></label>}
      <label className="block">Email<input name="email" type="email" required maxLength={254} autoComplete="email" className={style} /></label>
      <label className="block">Mật khẩu<input name="password" type="password" required minLength={8} autoComplete={register ? 'new-password' : 'current-password'} className={style} /></label>
      {register && <p className="text-sm text-slate-600">Ít nhất 8 ký tự, tối đa 72 byte UTF-8.</p>}
      <button disabled={busy} className="w-full rounded-lg bg-indigo-600 p-3 font-semibold text-white disabled:opacity-60">{busy ? 'Đang xử lý…' : register ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
    </form>
    <Link className="mt-5 block text-indigo-700 underline underline-offset-4" to={register ? '/login' : '/register'} state={location.state}>{register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}</Link>
  </section>;
}

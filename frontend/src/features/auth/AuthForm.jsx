import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthForm({ register = false }) {
  const { authenticate, error: sessionError } = useAuth();
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate(); const location = useLocation();

  function clearFieldError(field) {
    setFieldErrors(prev => (prev[field] ? { ...prev, [field]: '' } : prev));
  }

  function validate(input) {
    const next = {};
    if (register) {
      const trimmedName = String(input.name || '').trim();
      if (!trimmedName) next.name = 'Vui lòng nhập họ tên.';
      else if (trimmedName.length > 100) next.name = 'Họ tên tối đa 100 ký tự.';
    }
    const trimmedEmail = String(input.email || '').trim();
    if (!trimmedEmail) next.email = 'Vui lòng nhập email.';
    else if (trimmedEmail.length > 254 || !emailPattern.test(trimmedEmail)) next.email = 'Email không đúng định dạng.';

    const password = String(input.password || '');
    if (!password) next.password = 'Vui lòng nhập mật khẩu.';
    else if (password.length < 8) next.password = 'Mật khẩu phải có ít nhất 8 ký tự.';
    else if (new TextEncoder().encode(password).length > 72) next.password = 'Mật khẩu vượt quá giới hạn 72 byte UTF-8.';
    return next;
  }

  async function submit(event) {
    event.preventDefault(); setError('');
    const form = new FormData(event.currentTarget);
    const input = { email: form.get('email'), password: form.get('password') };
    if (register) input.name = form.get('name');
    const nextErrors = validate(input);
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setBusy(true);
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
    {(error || sessionError) && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error || sessionError}</p>}
    <form noValidate onSubmit={submit} className="mt-6 space-y-4">
      {register && <label className="block">Họ tên<input name="name" required maxLength={100} autoComplete="name" onChange={() => clearFieldError('name')} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? 'auth-name-err' : undefined} className={style} />{fieldErrors.name && <span id="auth-name-err" className="mt-1 block text-sm text-red-700">{fieldErrors.name}</span>}</label>}
      <label className="block">Email<input name="email" type="email" required maxLength={254} autoComplete="email" onChange={() => clearFieldError('email')} aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? 'auth-email-err' : undefined} className={style} />{fieldErrors.email && <span id="auth-email-err" className="mt-1 block text-sm text-red-700">{fieldErrors.email}</span>}</label>
      <label className="block">Mật khẩu
        <div className="relative mt-2">
          <input name="password" type={showPassword ? 'text' : 'password'} required minLength={8} autoComplete={register ? 'new-password' : 'current-password'} onChange={() => clearFieldError('password')} aria-invalid={Boolean(fieldErrors.password)} aria-describedby={fieldErrors.password ? 'auth-password-err' : undefined} className="w-full rounded-lg border border-slate-300 p-3 pr-16" />
          <button type="button" onClick={() => setShowPassword(v => !v)} aria-pressed={showPassword} aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-sm font-medium text-indigo-700 hover:bg-slate-100">{showPassword ? 'Ẩn' : 'Hiện'}</button>
        </div>
        {fieldErrors.password && <span id="auth-password-err" className="mt-1 block text-sm text-red-700">{fieldErrors.password}</span>}
      </label>
      {register && <p className="text-sm text-slate-600">Ít nhất 8 ký tự, tối đa 72 byte UTF-8.</p>}
      <button disabled={busy} className="w-full rounded-lg bg-indigo-600 p-3 font-semibold text-white disabled:opacity-60">{busy ? 'Đang xử lý…' : register ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
    </form>
    <Link className="mt-5 block text-indigo-700 underline underline-offset-4" to={register ? '/login' : '/register'} state={location.state}>{register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}</Link>
  </section>;
}

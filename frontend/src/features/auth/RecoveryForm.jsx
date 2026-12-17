import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import client from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Input from '../../components/Input.jsx';
import Button from '../../components/Button.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import PasswordField from './PasswordField.jsx';
import PasswordStrength from './PasswordStrength.jsx';
import PasswordRequirements from './PasswordRequirements.jsx';
import { validateAuth } from './authValidation.js';
export default function RecoveryForm({ reset = false }) {
  const { logout } = useAuth(); const navigate = useNavigate();
  const [token, setToken] = useState(() => reset ? new URLSearchParams(window.location.hash.slice(1)).get('token') || '' : '');
  const [values, setValues] = useState({ email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({}); const [error, setError] = useState('');
  const [success, setSuccess] = useState(''); const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState(0); const [invalidLink, setInvalidLink] = useState(false);
  const pending = useRef(false);
  const validToken = /^[a-f0-9]{64}$/.test(token);
  useEffect(() => {
    if (reset && window.location.hash) navigate('/reset-password', { replace: true });
  }, [reset, navigate]);
  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining(value => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);
  function validate(next) {
    const all = validateAuth({ ...next, name: 'Recovery' }, true);
    return Object.fromEntries(Object.entries(all).filter(([field]) => reset ? ['password', 'confirmPassword'].includes(field) : field === 'email'));
  }
  function change(event) {
    const next = { ...values, [event.target.name]: event.target.value }; setValues(next);
    const nextErrors = validate(next);
    setErrors(previous => Object.fromEntries(Object.keys(previous).map(key => [key, nextErrors[key]]).filter(([, value]) => value)));
  }
  function blur(event) { setErrors(previous => ({ ...previous, [event.target.name]: validate(values)[event.target.name] })); }
  async function submit(event) {
    event.preventDefault();
    if (pending.current || remaining || (reset && (!validToken || invalidLink || success))) return;
    const nextErrors = validate(values); setErrors(nextErrors); setError('');
    if (Object.keys(nextErrors).length) { event.currentTarget.elements.namedItem(Object.keys(nextErrors)[0])?.focus(); return; }
    pending.current = true; setBusy(true); setSuccess('');
    try {
      const { data } = await client.post(`/auth/${reset ? 'reset-password' : 'forgot-password'}`, reset ? { token, password: values.password } : { email: values.email.trim().toLowerCase() });
      if (reset) {
        logout(); setToken(''); setValues({ email: '', password: '', confirmPassword: '' });
        setSuccess('Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.');
      } else {
        setSuccess(data.data.message); setRemaining(60);
      }
    } catch (e) {
      setError(e.response?.data?.message || 'Không thể kết nối máy chủ. Hãy thử gửi lại.');
      if (reset && e.response?.status === 400) setInvalidLink(true);
      if (e.response?.status === 429) setRemaining(Math.min(3600, Math.max(1, Number(e.response.headers?.['retry-after']) || 60)));
    } finally { pending.current = false; setBusy(false); }
  }
  const blocked = reset && (!validToken || invalidLink);
  return <section className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-indigo-100/40 lg:grid-cols-2" aria-labelledby="recovery-title">
    <aside className="bg-gradient-to-br from-indigo-950 to-indigo-700 p-6 text-white sm:p-10"><p className="text-sm font-bold tracking-widest text-indigo-200">HACKATHONHUB</p><h2 className="mt-5 text-3xl font-bold">Trở lại hành trình.<br />Tiếp tục kiến tạo.</h2><p className="mt-4 text-indigo-100">Kết nối lại với những ý tưởng và đội thi của bạn.</p></aside>
    <div className="min-w-0 space-y-5 p-6 sm:p-10"><h1 id="recovery-title" className="text-3xl font-bold">{reset ? 'Đặt lại mật khẩu' : 'Quên mật khẩu'}</h1>
      {!reset && <p className="text-sm text-slate-600">Nhập email để nhận hướng dẫn đặt lại mật khẩu.</p>}
      <ErrorMessage message={error || (blocked && !success ? 'Liên kết không hợp lệ, đã hết hạn hoặc đã được sử dụng. Vui lòng quay lại Đăng nhập và chọn Quên mật khẩu.' : '')} />
      {success && <p role="status" className="rounded-lg bg-emerald-50 p-4 text-emerald-800">{success}</p>}
      {(!reset || (!blocked && !success)) && <form noValidate onSubmit={submit} aria-busy={busy} className="space-y-4">
        {reset ? <><PasswordField id="reset-password" name="password" label="Mật khẩu mới" value={values.password} onChange={change} onBlur={blur} error={errors.password} descriptionId="reset-requirements" required autoComplete="new-password" /><PasswordRequirements id="reset-requirements" password={values.password} /><PasswordStrength password={values.password} /><PasswordField id="reset-confirm" name="confirmPassword" label="Xác nhận mật khẩu mới" value={values.confirmPassword} onChange={change} onBlur={blur} error={errors.confirmPassword} required autoComplete="new-password" /></> : <div><label htmlFor="recovery-email" className="text-sm font-semibold">Email</label><Input id="recovery-email" name="email" type="email" required autoComplete="email" maxLength={254} value={values.email} onChange={change} onBlur={blur} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'recovery-email-error' : undefined} />{errors.email && <p id="recovery-email-error" className="mt-1 text-sm text-red-700">{errors.email}</p>}</div>}
        <Button type="submit" busy={busy} disabled={busy || remaining > 0} className="min-h-12 w-full">{remaining ? `Thử lại sau ${remaining} giây` : reset ? 'Lưu mật khẩu mới' : success ? 'Gửi lại hướng dẫn' : 'Gửi hướng dẫn khôi phục'}</Button>
        {busy && <p role="status" className="text-sm text-slate-600">Đang xử lý yêu cầu…</p>}
      </form>}
      <Link to="/login" className="inline-block py-2 font-semibold text-indigo-700 underline underline-offset-4">Quay lại Đăng nhập</Link>
    </div>
  </section>;
}

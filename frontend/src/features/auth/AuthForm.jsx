import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Button from '../../components/Button.jsx';
import Input from '../../components/Input.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import Loading from '../../components/Loading.jsx';
import PasswordField from './PasswordField.jsx';
import PasswordStrength from './PasswordStrength.jsx';
import PasswordRequirements from './PasswordRequirements.jsx';
import { validateAuth, safeAuthTarget } from './authValidation.js';
import BrandLogo from '../../components/BrandLogo.jsx';
import AuthBrandPanel from './AuthBrandPanel.jsx';
export default function AuthForm({ register = false }) {
  const { authenticate, error: sessionError } = useAuth();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);
  const pending = useRef(false);
  const navigate = useNavigate(); const location = useLocation();
  function change(event) {
    const { name, value } = event.target;
    const next = { ...values, [name]: value };
    setValues(next);
    setErrors(previous => {
      const validation = validateAuth(next, register);
      return Object.fromEntries(Object.keys(previous).map(key => [key, validation[key]]).filter(([, message]) => message));
    });
  }
  function blur(event) {
    const field = event.target.name;
    setErrors(previous => ({ ...previous, [field]: validateAuth(values, register)[field] }));
  }
  async function submit(event) {
    event.preventDefault();
    if (pending.current || accountCreated) return;
    const invalid = validateAuth(values, register);
    setErrors(invalid); setError('');
    if (Object.keys(invalid).length) { event.currentTarget.elements.namedItem(Object.keys(invalid)[0])?.focus(); return; }
    pending.current = true; setBusy(true);
    const input = { email: values.email.trim().toLowerCase(), password: values.password };
    if (register) input.name = values.name.trim();
    try {
      const identity = await authenticate(register ? 'register' : 'login', input);
      if (!identity) return;
      setSuccess(true);
      navigate(identity.onboardingCompleted === false ? '/onboarding' : safeAuthTarget(location.state?.from, identity.role === 'admin' ? '/admin/dashboard' : '/'), { replace: true, state: identity.onboardingCompleted === false ? { from: safeAuthTarget(location.state?.from, identity.role === 'admin' ? '/admin/dashboard' : '/') } : undefined });
    } catch (e) {
      if (e.accountCreated) setAccountCreated(true);
      const message = e.accountCreated ? 'Tài khoản đã được tạo. Vui lòng đăng nhập để tiếp tục hoàn thiện hồ sơ.' : e.response?.data?.message || 'Không thể kết nối máy chủ. Dữ liệu đã được giữ lại, hãy thử gửi lại.';
      const seconds = Math.min(3600, Math.max(1, Number(e.response?.headers?.['retry-after']) || 60));
      setError(e.response?.status === 429 ? message + ' Bạn có thể thử lại sau ' + seconds + ' giây.' : message);
    }
    finally { pending.current = false; setBusy(false); }
  }
  function field(name, label, props) {
    return <div><label htmlFor={`auth-${name}`} className="text-sm font-semibold text-slate-800">{label}</label><Input {...props} id={`auth-${name}`} name={name} value={values[name]} onChange={change} onBlur={blur} required aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `auth-${name}-error` : undefined} className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700" />{errors[name] && <p id={`auth-${name}-error`} className="mt-1 text-sm text-red-700">{errors[name]}</p>}</div>;
  }
  return <section className="grid overflow-hidden hh-auth-shell border border-hh-border bg-hh-panel lg:grid-cols-2" aria-labelledby="auth-title">
    <AuthBrandPanel />
    <div className="min-w-0 p-6 sm:p-10"><div className="mx-auto max-w-md"><BrandLogo className="mb-6 w-48 lg:hidden" /><p className="text-sm font-semibold text-indigo-700">BẮT ĐẦU HÀNH TRÌNH CỦA BẠN</p><h1 id="auth-title" className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{register ? 'Tạo tài khoản' : 'Chào mừng trở lại'}</h1><p className="mt-3 text-sm text-slate-600">{register ? 'Một tài khoản. Thêm nhiều cơ hội cùng đội thi.' : 'Đăng nhập để tiếp tục hành trình Hackathon.'}</p>
      <div className="mt-5"><ErrorMessage message={error || sessionError} /></div>
      <form noValidate onSubmit={submit} aria-busy={busy} className="mt-6 space-y-4">
        {register && field('name', 'Họ tên', { autoComplete: 'name', maxLength: 100 })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email', maxLength: 254 })}
        <PasswordField id="auth-password" name="password" label="Mật khẩu" value={values.password} onChange={change} onBlur={blur} error={errors.password} descriptionId={register ? 'auth-requirements' : undefined} required autoComplete={register ? 'new-password' : 'current-password'} />
        {register && <><PasswordRequirements id="auth-requirements" password={values.password} /><PasswordStrength password={values.password} name={values.name} email={values.email} /><PasswordField id="auth-confirm" name="confirmPassword" label="Xác nhận mật khẩu" value={values.confirmPassword} onChange={change} onBlur={blur} error={errors.confirmPassword} required autoComplete="new-password" /></>}
        {!register && <Link to="/forgot-password" className="inline-block py-2 text-sm font-semibold text-indigo-700 underline underline-offset-4">Quên mật khẩu?</Link>}
        <Button type="submit" busy={busy} disabled={busy || accountCreated} className="min-h-12 w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700">{register ? 'Tạo tài khoản HackathonHub' : 'Đăng nhập'}</Button>
        {busy && <Loading>Đang xác thực, vui lòng chờ…</Loading>}
        {accountCreated && <p><Link className="text-indigo-700 underline" to="/login">Đăng nhập để tiếp tục</Link></p>}
        {success && <p role="status">Xác thực thành công. Đang chuyển trang…</p>}
      </form>
      {!register && ['Đổi mật khẩu thành công. Vui lòng đăng nhập lại.', 'Đã đăng xuất tất cả phiên. Vui lòng đăng nhập lại.', 'Thay đổi email thành công. Vui lòng đăng nhập lại bằng địa chỉ email mới.'].includes(location.state?.securityMessage) && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-4 text-emerald-800">{location.state.securityMessage}</p>}
      <p className="mt-6 border-t border-slate-100 pt-5 text-sm text-slate-600">{register ? 'Đã có tài khoản? ' : 'Bạn mới đến HackathonHub? '}<Link className="inline-block rounded py-2 font-semibold text-indigo-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-indigo-700" to={register ? '/login' : '/register'} state={location.state}>{register ? 'Đăng nhập' : 'Tạo tài khoản'}</Link></p>
    </div></div>
  </section>;
}

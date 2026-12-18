import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { changePassword, requestEmailChange, logoutAll } from '../../api/accountSecurity.js';
import Button from '../../components/Button.jsx';
import Input from '../../components/Input.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import PasswordField from '../auth/PasswordField.jsx';
import PasswordRequirements from '../auth/PasswordRequirements.jsx';
import PasswordStrength from '../auth/PasswordStrength.jsx';
import { validatePasswordChange, validateEmailChange } from './securityValidation.js';

function useSecurityAction() {
  const { sessionId } = useAuth(); const request = useRef(null); const pending = useRef(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => () => request.current?.abort(), []);
  async function run(action, onSuccess) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError('');
    const token = sessionStorage.getItem('authToken'); const generation = sessionId.current;
    const controller = new AbortController(); request.current = controller;
    const current = () => !controller.signal.aborted && sessionId.current === generation && sessionStorage.getItem('authToken') === token;
    try { await action(controller.signal); if (current()) onSuccess(); }
    catch (e) { if (current()) setError(e.response?.data?.message || 'Không thể hoàn tất thao tác. Vui lòng thử lại.'); }
    finally { pending.current = false; if (!controller.signal.aborted) setBusy(false); }
  }
  return { busy, error, run };
}
export function ChangePasswordForm() {
  const { user, logout } = useAuth(); const navigate = useNavigate(); const action = useSecurityAction();
  const [values, setValues] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' }); const [errors, setErrors] = useState({});
  function change(event) { setValues(old => ({ ...old, [event.target.name]: event.target.value })); setErrors(old => ({ ...old, [event.target.name]: '' })); }
  function submit(event) {
    event.preventDefault(); const next = validatePasswordChange(values); setErrors(next); if (Object.keys(next).length) return;
    action.run(signal => changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword }, signal), () => {
      setValues({ currentPassword: '', newPassword: '', confirmPassword: '' }); logout(); navigate('/login', { replace: true, state: { securityMessage: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.' } });
    });
  }
  return <form noValidate onSubmit={submit} aria-busy={action.busy} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Đổi mật khẩu</h2><ErrorMessage message={action.error} /><fieldset disabled={action.busy} className="space-y-4">
    <PasswordField id="security-current" name="currentPassword" label="Mật khẩu hiện tại" value={values.currentPassword} onChange={change} onBlur={() => setErrors(validatePasswordChange(values))} error={errors.currentPassword} autoComplete="current-password" required />
    <PasswordField id="security-new" name="newPassword" label="Mật khẩu mới" value={values.newPassword} onChange={change} onBlur={() => setErrors(validatePasswordChange(values))} error={errors.newPassword} descriptionId="security-password-rules" autoComplete="new-password" required />
    <PasswordRequirements id="security-password-rules" password={values.newPassword} /><PasswordStrength password={values.newPassword} name={user.name} email={user.email} />
    <PasswordField id="security-confirm" name="confirmPassword" label="Xác nhận mật khẩu mới" value={values.confirmPassword} onChange={change} error={errors.confirmPassword} autoComplete="new-password" required />
    <p className="text-sm text-slate-600">Thay đổi mật khẩu sẽ vô hiệu hóa các phiên đăng nhập và yêu cầu đổi email đang chờ.</p><Button type="submit" busy={action.busy} disabled={action.busy}>Lưu mật khẩu mới</Button></fieldset></form>;
}
export function ChangeEmailForm() {
  const { user } = useAuth(); const action = useSecurityAction();
  const [values, setValues] = useState({ newEmail: '', currentPassword: '' }); const [errors, setErrors] = useState({}); const [success, setSuccess] = useState('');
  function change(event) { setSuccess(''); setValues(old => ({ ...old, [event.target.name]: event.target.value })); setErrors(old => ({ ...old, [event.target.name]: '' })); }
  function submit(event) {
    event.preventDefault(); const next = validateEmailChange(values, user.email); setErrors(next); setSuccess(''); if (Object.keys(next).length) return;
    action.run(signal => requestEmailChange({ newEmail: values.newEmail.trim().toLowerCase(), currentPassword: values.currentPassword }, signal), () => {
      setValues(old => ({ ...old, currentPassword: '' })); setSuccess('Vui lòng kiểm tra hộp thư của địa chỉ email mới để xác nhận thay đổi.');
    });
  }
  return <form noValidate onSubmit={submit} aria-busy={action.busy} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Thay đổi email</h2><ErrorMessage message={action.error} />{success && <p role="status" className="text-emerald-800">{success}</p>}<fieldset disabled={action.busy} className="space-y-4">
    <label className="block text-sm font-semibold">Email hiện tại<Input value={user.email} readOnly /></label><div><label htmlFor="security-email" className="text-sm font-semibold">Email mới</label><Input id="security-email" type="email" name="newEmail" value={values.newEmail} maxLength={254} onChange={change} onBlur={() => setErrors(validateEmailChange(values, user.email))} autoComplete="email" required aria-invalid={Boolean(errors.newEmail)} aria-describedby={errors.newEmail ? 'security-email-error' : undefined} />{errors.newEmail && <p id="security-email-error" className="text-sm text-red-700">{errors.newEmail}</p>}</div>
    <PasswordField id="security-email-password" name="currentPassword" label="Mật khẩu hiện tại" value={values.currentPassword} onChange={change} error={errors.currentPassword} autoComplete="current-password" required /><p className="text-sm text-slate-600">Email hiện tại chỉ thay đổi sau khi bạn xác nhận liên kết tại địa chỉ email mới.</p><Button type="submit" busy={action.busy} disabled={action.busy}>Gửi email xác minh</Button></fieldset></form>;
}
export function LogoutAllSection() {
  const { logout } = useAuth(); const navigate = useNavigate(); const action = useSecurityAction();
  return <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Phiên đăng nhập</h2><p>Đăng xuất tất cả phiên đăng nhập của tài khoản, bao gồm thiết bị hiện tại.</p><p className="text-sm text-slate-600">Các thiết bị khác sẽ được yêu cầu đăng nhập lại ở request được bảo vệ tiếp theo. Liên kết đặt lại mật khẩu vẫn được giữ.</p><ErrorMessage message={action.error} /><Button variant="danger" busy={action.busy} disabled={action.busy} onClick={() => { if (window.confirm('Đăng xuất tất cả thiết bị, bao gồm thiết bị hiện tại?')) action.run(logoutAll, () => { logout(); navigate('/login', { replace: true, state: { securityMessage: 'Đã đăng xuất tất cả phiên. Vui lòng đăng nhập lại.' } }); }); }}>Đăng xuất tất cả thiết bị</Button></section>;
}
export default function AccountSecurity() {
  return <div className="space-y-5"><ChangePasswordForm /><ChangeEmailForm /><LogoutAllSection /></div>;
}

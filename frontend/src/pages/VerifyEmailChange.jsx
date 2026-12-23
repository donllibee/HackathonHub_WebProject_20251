import PageHeader from '../components/PageHeader.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { verifyEmailChange } from '../api/accountSecurity.js';
import { verificationToken, shouldClearVerifiedSession } from '../features/profile/emailVerification.js';
import Button from '../components/Button.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
export default function VerifyEmailChange() {
  const { user, loading, logout, sessionId } = useAuth(); const navigate = useNavigate();
  const [token, setToken] = useState(() => verificationToken(window.location.hash));
  const [error, setError] = useState(''); const [success, setSuccess] = useState(false); const [busy, setBusy] = useState(false);
  const pending = useRef(false); const request = useRef(null);
  useEffect(() => {
    if (window.location.hash || window.location.search) navigate('/verify-email-change', { replace: true });
    const meta = document.createElement('meta'); meta.name = 'referrer'; meta.content = 'no-referrer'; document.head.appendChild(meta);
    return () => { request.current?.abort(); meta.remove(); };
  }, [navigate]);
  async function confirm() {
    if (pending.current || !token || success || loading) return;
    pending.current = true; setBusy(true); setError('');
    const controller = new AbortController(); request.current = controller;
    const authToken = sessionStorage.getItem('authToken'); const generation = sessionId.current; const ownerId = user?._id;
    try {
      const response = await verifyEmailChange(token, controller.signal);
      if (controller.signal.aborted) return;
      setToken(''); setSuccess(true);
      const verifiedId = response.headers['x-email-change-user-id'];
      if (shouldClearVerifiedSession(verifiedId, ownerId, generation, sessionId.current, authToken, sessionStorage.getItem('authToken'))) {
        logout(); navigate('/login', { replace: true, state: { securityMessage: 'Thay đổi email thành công. Vui lòng đăng nhập lại bằng địa chỉ email mới.' } });
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        setError(e.response?.data?.message || 'Không thể xác minh email. Vui lòng thử lại.');
        if (e.response?.status === 400) setToken('');
      }
    } finally { pending.current = false; if (!controller.signal.aborted) setBusy(false); }
  }
  return <section className="mx-auto max-w-xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"><BrandLogo className="w-48" /><PageHeader title="Xác nhận thay đổi email" />
    <p>Chỉ xác nhận nếu bạn đã yêu cầu thay đổi địa chỉ email đăng nhập HackathonHub. Việc xác nhận sẽ vô hiệu hóa các phiên đăng nhập cũ.</p>
    <ErrorMessage message={error || (!token && !success ? 'Liên kết không hợp lệ, đã hết hạn hoặc đã được sử dụng.' : '')} />
    {success ? <p role="status" className="text-emerald-800">Thay đổi email thành công. Vui lòng đăng nhập lại bằng địa chỉ email mới.</p> : <Button busy={busy} disabled={busy || !token || loading} onClick={confirm}>Xác nhận thay đổi email</Button>}
    <Link className="block text-indigo-700 underline" to={user ? '/profile' : '/login'}>{user ? 'Trở về hồ sơ' : 'Đăng nhập'}</Link>
  </section>;
}

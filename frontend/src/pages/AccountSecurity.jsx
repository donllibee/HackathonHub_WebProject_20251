import PageHeader from '../components/PageHeader.jsx';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AccountSecuritySections from '../features/profile/AccountSecurity.jsx';
export default function AccountSecurity() {
  const { user, sessionId } = useAuth();
  return <section className="space-y-5">{user.onboardingCompleted === false && <Link className="text-indigo-700 underline" to="/onboarding">← Tiếp tục hoàn thiện hồ sơ</Link>}<PageHeader title="Bảo mật tài khoản" description="Quản lý mật khẩu, địa chỉ email đăng nhập và các phiên của bạn." /><AccountSecuritySections key={`${user._id}:${sessionId.current}`} /></section>;
}

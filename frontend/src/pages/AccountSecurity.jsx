import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AccountSecuritySections from '../features/profile/AccountSecurity.jsx';
export default function AccountSecurity() {
  const { user, sessionId } = useAuth();
  return <section className="space-y-5"><Link className="text-indigo-700 underline" to={user.onboardingCompleted === false ? '/onboarding' : '/profile'}>← {user.onboardingCompleted === false ? 'Tiếp tục hoàn thiện hồ sơ' : 'Hồ sơ của tôi'}</Link><h1 className="text-3xl font-bold">Bảo mật tài khoản</h1><p className="text-slate-600">Quản lý mật khẩu, địa chỉ email đăng nhập và các phiên của bạn.</p><AccountSecuritySections key={`${user._id}:${sessionId.current}`} /></section>;
}

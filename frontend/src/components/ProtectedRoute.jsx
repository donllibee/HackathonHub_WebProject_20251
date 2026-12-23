import PageHeader from './PageHeader.jsx';
import ErrorMessage from './ErrorMessage.jsx';
import { buttonClassName } from './Button.jsx';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Loading from './Loading.jsx';
export default function ProtectedRoute({ role }) {
  const { user, loading, error, refresh } = useAuth();
  const location = useLocation();
  if (loading) return <Loading fullPage>Đang tải phiên đăng nhập…</Loading>;
  if (error && sessionStorage.getItem('authToken')) return <section className="mx-auto w-full max-w-xl space-y-4 px-5 py-8"><PageHeader title="Không tải được phiên đăng nhập" /><ErrorMessage message={error} onRetry={refresh} /></section>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (role && user.role !== role) return <section className="mx-auto w-full max-w-xl space-y-4 px-5 py-8"><PageHeader title="Không có quyền truy cập" /><ErrorMessage message="403 · Bạn không có quyền truy cập trang này." /><Link to="/" className={buttonClassName('secondary')}>Về danh sách Hackathon</Link></section>;
  return <Outlet />;
}

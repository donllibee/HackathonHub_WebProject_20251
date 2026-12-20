import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Loading from './Loading.jsx';
export default function ProtectedRoute({ role }) {
  const { user, loading, error, refresh } = useAuth();
  const location = useLocation();
  if (loading) return <Loading fullPage>Đang tải phiên đăng nhập…</Loading>;
  if (error && sessionStorage.getItem('authToken')) return <div role="alert">{error} <button onClick={refresh}>Thử lại</button></div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (role && user.role !== role) return <p role="alert">403 · Bạn không có quyền truy cập trang này.</p>;
  return <Outlet />;
}

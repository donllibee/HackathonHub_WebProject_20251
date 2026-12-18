import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
export default function OnboardingGuard() {
  const { user, loading } = useAuth(); const location = useLocation();
  if (loading) return <p role="status">Đang tải phiên đăng nhập…</p>;
  if (user?.onboardingCompleted === false) return <Navigate to="/onboarding" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

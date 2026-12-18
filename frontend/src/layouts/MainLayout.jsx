import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';

export default function MainLayout() {
  const location = useLocation();
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-10 sm:py-16"><>{location.state?.onboardingWelcome === true && <p role="status" className="mb-5 rounded-xl bg-emerald-50 p-4 text-emerald-800">Chào mừng bạn đến HackathonHub! Hồ sơ đã sẵn sàng để bắt đầu khám phá.</p>}<Outlet /></></main>
      <footer className="mx-auto max-w-5xl px-5 pb-8 text-sm text-slate-500">
        HackathonHub · Bài tập lớn Công nghệ Web và dịch vụ trực tuyến
      </footer>
    </div>
  );
}

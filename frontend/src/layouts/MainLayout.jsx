import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';

export default function MainLayout() {
  const location = useLocation();
  return (
    <div className="flex min-h-screen flex-col md:pl-16">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:py-12"><>{location.state?.onboardingWelcome === true && <p role="status" className="mb-5 rounded-xl bg-emerald-50 p-4 text-emerald-800">Chào mừng bạn đến HackathonHub! Hồ sơ đã sẵn sàng để bắt đầu khám phá.</p>}<Outlet /></></main>
      <footer className="mx-auto w-full max-w-6xl px-5 pb-8 text-sm text-slate-500">
        HackathonHub · Bài tập lớn Công nghệ Web và dịch vụ trực tuyến
      </footer>
    </div>
  );
}

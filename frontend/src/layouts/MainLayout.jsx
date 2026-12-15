import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';

export default function MainLayout() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-5xl px-5 py-10 sm:py-16"><Outlet /></main>
      <footer className="mx-auto max-w-5xl px-5 pb-8 text-sm text-slate-500">
        HackathonHub · Bài tập lớn Công nghệ Web và dịch vụ trực tuyến
      </footer>
    </div>
  );
}

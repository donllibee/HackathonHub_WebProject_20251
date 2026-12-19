import { useAuth } from '../context/AuthContext.jsx';
import AdminProfileOverview from '../features/profile/AdminProfileOverview.jsx';

export default function AdminDashboard() {
  const { user, sessionId } = useAuth();
  return <section className="space-y-8">
    <header className="space-y-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Tổng quan quản trị</h1>
        <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800">Quản trị viên</span>
      </div>
      <p className="break-words text-lg font-medium text-slate-800">Xin chào, {user.name}!</p>
      <p className="text-slate-600">Theo dõi tình hình hoạt động của HackathonHub.</p>
    </header>
    <AdminProfileOverview dashboard key={`${user._id}:${sessionId.current}`} />
  </section>;
}

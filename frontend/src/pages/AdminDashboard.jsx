import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import AdminProfileOverview from '../features/profile/AdminProfileOverview.jsx';

export default function AdminDashboard() {
  const { user, sessionId } = useAuth();
  return <section className="min-w-0 space-y-6">
    <PageHeader eyebrow="Quản trị viên" title="Tổng quan quản trị" description={<>Xin chào, {user.name}! Theo dõi tình hình hoạt động của HackathonHub.</>} />
    <AdminProfileOverview dashboard key={`${user._id}:${sessionId.current}`} />
  </section>;
}

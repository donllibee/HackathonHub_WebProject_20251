import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { getAdminStatistics } from '../../api/admin.js';
import { buttonClassName } from '../../components/Button.jsx';
import Loading from '../../components/Loading.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import EmptyState from '../../components/EmptyState.jsx';

const mainFields = [['userCount', 'Tổng số người dùng'], ['visibleHackathonCount', 'Hackathon đang hiển thị'], ['archivedHackathonCount', 'Hackathon đã lưu trữ'], ['teamCount', 'Tổng số đội nhóm']];
const secondaryFields = [['hackathonCount', 'Tổng số Hackathon'], ['registrationRecordCount', 'Bản ghi theo dõi Hackathon'], ['taskCount', 'Tổng số công việc']];

export function AdminStatistics({ state, onRetry }) {
  return <section className="profile-card space-y-5">
    <h2 className="text-xl font-bold">Tổng quan hệ thống</h2>
    {state.loading ? <Loading>Đang tải thống kê hệ thống…</Loading> : state.error ? <ErrorMessage message={state.error} onRetry={onRetry} /> : <>
      {mainFields.concat(secondaryFields).every(([key]) => state.data[key] === 0) && <EmptyState title="Hệ thống chưa có dữ liệu" hint="Các chỉ số hiện tại đều bằng 0." />}
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{mainFields.map(([key, label]) => <div key={key} className="profile-metric"><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-2 text-3xl font-bold tabular-nums text-indigo-800">{state.data[key].toLocaleString('vi-VN')}</dd></div>)}</dl>
      <h3 className="font-semibold">Thống kê bổ sung</h3><dl className="grid gap-4 sm:grid-cols-3">{secondaryFields.map(([key, label]) => <div key={key}><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-1 text-xl font-bold">{state.data[key].toLocaleString('vi-VN')}</dd></div>)}</dl>
      <p className="text-sm text-slate-600">Số liệu là tổng bản ghi hiện có, gồm cả tài khoản quản trị viên. Hackathon hiển thị/lưu trữ không biểu thị đang diễn ra/đã kết thúc. Bản ghi theo dõi không phải số lượt tham gia thực tế; tổng công việc gồm mọi trạng thái.</p>
      <p className="text-xs text-slate-500">Các chỉ số được truy vấn độc lập tại thời điểm tải, có thể thay đổi khi dữ liệu được cập nhật đồng thời.</p>
    </>}
  </section>;
}

export function AdminQuickActions() {
  return <section className="profile-card space-y-3"><h2 className="text-xl font-bold">Thao tác quản trị</h2><h3 className="font-semibold">Quản lý Hackathon</h3><p className="text-slate-600">Tạo, chỉnh sửa và lưu trữ các Hackathon trên hệ thống.</p><Link to="/admin/hackathons" className={buttonClassName()}>Truy cập quản lý</Link></section>;
}

export default function AdminProfileOverview() {
  const { user, sessionId } = useAuth();
  const [result, setResult] = useState(null); const [attempt, setAttempt] = useState(0);
  const key = `${sessionId.current}:${user._id}:${user.role}:${attempt}`;
  useEffect(() => {
    if (user.role !== 'admin') return;
    const controller = new AbortController(); const token = sessionStorage.getItem('authToken'); const generation = sessionId.current;
    const isCurrent = () => !controller.signal.aborted && sessionId.current === generation && sessionStorage.getItem('authToken') === token;
    getAdminStatistics(controller.signal).then(data => { if (isCurrent()) setResult({ key, data }); }).catch(error => {
      if (isCurrent()) setResult({ key, error: error.response?.data?.message || 'Không thể tải thống kê hệ thống. Vui lòng thử lại.' });
    });
    return () => controller.abort();
  }, [key, user.role, sessionId]);
  if (user.role !== 'admin') return null;
  const state = result?.key === key ? result : { loading: true };
  return <div className="space-y-5"><AdminStatistics state={state} onRetry={() => setAttempt(value => value + 1)} /><AdminQuickActions /></div>;
}

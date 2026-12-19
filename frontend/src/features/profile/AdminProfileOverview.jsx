import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getAdminStatistics } from '../../api/admin.js';
import Loading from '../../components/Loading.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import './profile.css';
import EmptyState from '../../components/EmptyState.jsx';

const mainFields = [['userCount', 'Tổng số người dùng'], ['visibleHackathonCount', 'Hackathon đang hiển thị'], ['archivedHackathonCount', 'Hackathon đã lưu trữ'], ['teamCount', 'Tổng số đội nhóm']];
const secondaryFields = [['hackathonCount', 'Tổng số Hackathon'], ['registrationRecordCount', 'Bản ghi theo dõi Hackathon'], ['taskCount', 'Tổng số công việc']];

const dashboardFields = [['userCount', 'Tổng người dùng'], ['hackathonCount', 'Tổng Hackathon'], ['teamCount', 'Tổng đội thi'], ['registrationRecordCount', 'Lượt ghi nhận đăng ký']];

function MetricIcon({ index }) {
  const paths = ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8', 'M6 3h12v6a6 6 0 0 1-12 0V3ZM12 15v6M8 21h8', 'M3 21v-2a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v2M9 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11'];
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5"><path d={paths[index]} /></svg>;
}

const metricAccents = ['bg-indigo-50 text-indigo-700', 'bg-amber-50 text-amber-700', 'bg-emerald-50 text-emerald-700', 'bg-blue-50 text-blue-700'];
const countLabel = value => value.toLocaleString('vi-VN');

function DashboardStatistics({ state, onRetry }) {
  if (state.loading) return <Loading>Đang tải thống kê hệ thống…</Loading>;
  if (state.error) return <ErrorMessage message={state.error} onRetry={onRetry} />;
  const data = state.data;
  const keys = [...dashboardFields.map(([key]) => key), 'visibleHackathonCount', 'archivedHackathonCount'];
  if (!data || !keys.every(key => Number.isSafeInteger(data[key]) && data[key] >= 0) || !Number.isSafeInteger(data.visibleHackathonCount + data.archivedHackathonCount)) {
    return <ErrorMessage message="Số liệu thống kê chưa khả dụng. Vui lòng thử lại." onRetry={onRetry} />;
  }
  const visible = data.visibleHackathonCount;
  const archived = data.archivedHackathonCount;
  const distributionTotal = visible + archived;
  const visibleShare = distributionTotal ? visible / distributionTotal * 100 : 0;
  const roundedVisible = Math.round(visibleShare * 10) / 10;
  const roundedArchived = distributionTotal ? Math.round((100 - roundedVisible) * 10) / 10 : 0;
  const groups = [
    ['Hackathon đang hiển thị', visible, roundedVisible, 'bg-emerald-600'],
    ['Hackathon đã lưu trữ', archived, roundedArchived, 'bg-slate-300'],
  ];
  return <div className="space-y-6">
    <section aria-label="Thống kê hệ thống">
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{dashboardFields.map(([key, label], index) => <div key={key} className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <dt className="flex flex-1 flex-col items-start gap-4"><span className={`inline-flex rounded-xl p-3 ${metricAccents[index]}`}><MetricIcon index={index} /></span><span className="text-sm font-medium text-slate-600">{label}</span></dt>
        <dd className="mt-3 break-words text-3xl font-bold tracking-tight text-slate-900 tabular-nums">{countLabel(data[key])}</dd>
      </div>)}</dl>
    </section>
    <section aria-labelledby="hackathon-distribution-title" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 id="hackathon-distribution-title" className="text-lg font-bold text-slate-900">Phân bổ Hackathon</h2>
      <div className="mt-6 flex flex-col items-center gap-8 sm:flex-row sm:justify-center sm:gap-12">
        <div aria-hidden="true" className="relative h-48 w-48 shrink-0 rounded-full" style={{ background: distributionTotal ? `conic-gradient(var(--color-emerald-600) 0% ${visibleShare}%, var(--color-slate-300) ${visibleShare}% 100%)` : 'var(--color-slate-100)' }}>
          <div className="absolute inset-5 flex flex-col items-center justify-center rounded-full bg-white px-3 text-center"><span className="max-w-full break-words text-3xl font-bold tabular-nums text-slate-900">{countLabel(distributionTotal)}</span><span className="mt-1 text-xs text-slate-500">Tổng Hackathon</span></div>
        </div>
        <dl className="w-full min-w-0 space-y-5 sm:max-w-sm">{groups.map(([label, count, percentage, color]) => <div key={label}>
          <dt className="flex items-center gap-2 text-sm font-medium text-slate-600"><span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${color}`} />{label}</dt>
          <dd className="mt-1 pl-5 text-lg font-semibold tabular-nums text-slate-900">{countLabel(count)} <span className="text-sm font-normal text-slate-500">({percentage.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%)</span></dd>
        </div>)}</dl>
      </div>
      {distributionTotal === 0 && <p role="status" className="mt-6 text-center text-sm text-slate-500">Chưa có Hackathon hiển thị hoặc lưu trữ để phân bổ.</p>}
    </section>
  </div>;
}

export function AdminStatistics({ state, onRetry, dashboard = false }) {
  if (dashboard) return <DashboardStatistics state={state} onRetry={onRetry} />;
  const primary = dashboard ? dashboardFields : mainFields;
  const secondary = dashboard ? mainFields.slice(1, 3) : secondaryFields;
  return <section className="profile-card space-y-5 shadow-sm">
    <h2 className="text-xl font-bold">Tổng quan hệ thống</h2>
    {state.loading ? <Loading>Đang tải thống kê hệ thống…</Loading> : state.error ? <ErrorMessage message={state.error} onRetry={onRetry} /> : <>
      {mainFields.concat(secondaryFields).every(([key]) => state.data[key] === 0) && <EmptyState title="Hệ thống chưa có dữ liệu" hint="Các chỉ số hiện tại đều bằng 0." />}
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{primary.map(([key, label], index) => <div key={key} className="profile-metric min-w-0"><span className="mb-3 inline-flex rounded-lg bg-indigo-100 p-2 text-indigo-700"><MetricIcon index={index} /></span><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-2 break-words text-3xl font-bold tabular-nums text-indigo-800">{state.data[key].toLocaleString('vi-VN')}</dd></div>)}</dl>
      <h3 className="font-semibold">{dashboard ? 'Hiển thị Hackathon' : 'Thống kê bổ sung'}</h3><dl className={`grid gap-4 ${dashboard ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>{secondary.map(([key, label]) => <div key={key}><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-1 text-xl font-bold">{state.data[key].toLocaleString('vi-VN')}</dd></div>)}</dl>
    </>}
  </section>;
}

export default function AdminProfileOverview({ dashboard = false }) {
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
  return <div className="space-y-5"><AdminStatistics state={state} dashboard={dashboard} onRetry={() => setAttempt(value => value + 1)} /></div>;
}

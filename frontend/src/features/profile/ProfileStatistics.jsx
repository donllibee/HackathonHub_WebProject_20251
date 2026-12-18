import { getDashboard } from '../../api/registrations.js';
import usePersonalData from '../registrations/usePersonalData.js';
import Loading from '../../components/Loading.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Button from '../../components/Button.jsx';
export default function ProfileStatistics() {
  const [state, reload] = usePersonalData(getDashboard);
  return <section className="profile-card space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Thống kê cá nhân</h2><Button variant="ghost" onClick={reload} disabled={state.loading}><span aria-hidden="true">↻</span>Làm mới</Button></div>
    {state.loading ? <Loading>Đang tải thống kê…</Loading> : state.error ? <ErrorMessage message={state.error} onRetry={reload} /> : <>
      {!state.data.savedCount && !state.data.teamCount && !state.data.assignedCount && <EmptyState title="Chưa có hoạt động được ghi nhận" hint="Các số liệu sẽ thay đổi khi bạn lưu cuộc thi, tham gia đội hoặc được giao công việc." />}
      <div className="profile-metrics">{[
        ['Hackathon', [['Đã lưu', state.data.savedCount], ['Đã đăng ký', state.data.registeredCount]]],
        ['Đội nhóm', [['Đang tham gia', state.data.teamCount], ['Đang quản lý', state.data.ledTeamCount]]],
        ['Công việc', [['Được giao', state.data.assignedCount], ['Hoàn thành', state.data.doneCount]]],
      ].map(([title, values]) => <div key={title} className="profile-metric"><h3 className="font-semibold">{title}</h3><dl className="mt-3 space-y-2">{values.map(([label, count]) => <div key={label} className="flex justify-between gap-3"><dt className="text-sm text-slate-600">{label}</dt><dd className="text-2xl font-bold tabular-nums text-indigo-800">{count}</dd></div>)}</dl></div>)}</div>
      {state.data.assignedCount > 0 ? <div className="space-y-2"><p className="text-sm font-medium">Tỷ lệ Task hoàn thành: {state.data.completionRate}% ({state.data.doneCount}/{state.data.assignedCount})</p><div role="progressbar" aria-label="Tỷ lệ công việc hoàn thành" aria-valuemin={0} aria-valuemax={100} aria-valuenow={state.data.completionRate} className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-indigo-700" style={{ width: `${state.data.completionRate}%` }} /></div></div> : <p className="text-sm text-slate-600">Chưa có công việc được giao để tính tỷ lệ hoàn thành.</p>}
      <p className="text-xs text-slate-500">Đăng ký do bạn tự ghi nhận; số đội và công việc phản ánh dữ liệu hiện tại, không phải thành tích tham gia Hackathon.</p>
    </>}
  </section>;
}

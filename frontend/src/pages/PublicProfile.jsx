import { taskStatuses, taskStatusMeta } from '../features/tasks/taskStatus.js';
import Badge from '../components/Badge.jsx';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getPublicProfile, getProfilePreview } from '../api/profile.js';
import { ProfileHeader, ProfilePortfolio, ProfileSection } from '../features/profile/ProfileUI.jsx';
import { buttonClassName } from '../components/Button.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';
export default function PublicProfile({ preview = false }) {
  const { userId } = useParams(); const { user, sessionId } = useAuth();
  const [result, setResult] = useState(null); const [attempt, setAttempt] = useState(0);
  const key = `${sessionId.current}:${user._id}:${userId}:${preview}:${attempt}`;
  useEffect(() => {
    const controller = new AbortController(); const generation = sessionId.current; const token = sessionStorage.getItem('authToken');
    setResult(null);
    (preview ? getProfilePreview(controller.signal) : getPublicProfile(userId, controller.signal)).then(data => {
      if (!controller.signal.aborted && sessionId.current === generation && sessionStorage.getItem('authToken') === token) setResult({ key, data });
    }).catch(e => {
      if (!controller.signal.aborted && sessionId.current === generation && sessionStorage.getItem('authToken') === token) setResult({ key, unavailable: e.response?.status === 404, error: e.response?.data?.message || 'Không thể tải hồ sơ. Vui lòng thử lại.' });
    });
    return () => controller.abort();
  }, [key, userId, preview, sessionId]);
  const current = result?.key === key ? result : null; const data = current?.data; const p = data?.profile;
  return <section className="profile-page space-y-5"><Link to={preview ? '/profile' : '/teams'} className={buttonClassName('secondary')}>← {preview ? 'Hồ sơ của tôi' : 'Đội thi'}</Link>
    {!current ? <Loading>Đang tải hồ sơ…</Loading> : current.unavailable ? <EmptyState title="Hồ sơ này không khả dụng hoặc bạn không có quyền xem." /> : current.error ? <ErrorMessage message={current.error} onRetry={() => setAttempt(value => value + 1)} /> : <>
      <ProfileHeader name={data.name} profile={p} />
      <ProfilePortfolio profile={p} email={data.email} />
      <ProfileSection title="Đội nhóm chung">
        {data.mutualTeams.length ? <ul className="grid gap-3 sm:grid-cols-2">{data.mutualTeams.map(team => <li key={team._id}><Link className="profile-entity" to={`/teams/${team._id}`}><span>{team.name}</span><span aria-hidden="true">↗</span></Link></li>)}</ul> : <EmptyState title="Không có đội chung trong ngữ cảnh này" />}
        {data.hasMoreMutualTeams && <p className="mt-3 text-sm text-slate-600">Đang hiển thị tối đa 10 đội chung.</p>}
      </ProfileSection>
      {data.sharedStatistics && <ProfileSection title="Cộng tác trong đội chung">
        <dl className="profile-metrics">{[['Đội chung', data.sharedStatistics.teamCount], ['Công việc được giao', data.sharedStatistics.assignedCount], ['Công việc hoàn thành', data.sharedStatistics.doneCount]].map(([label, count]) => <div className="profile-metric" key={label}><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-2 text-3xl font-bold text-indigo-800">{count}</dd></div>)}</dl>
        <h3 className="mb-3 mt-6 font-semibold">Công việc hiện tại</h3>
        {data.sharedActivity.length ? <ul className="space-y-3">{data.sharedActivity.map(task => <li key={task._id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><Link to={`/teams/${task.team._id}/board`} className="font-semibold text-indigo-700 underline decoration-indigo-200 underline-offset-4 hover:decoration-indigo-700">{task.title}</Link><Badge className={taskStatusMeta[task.status]?.badge || 'bg-slate-100 text-slate-700 ring-slate-200'}>{taskStatuses[task.status] || 'Chưa xác định'}</Badge></div><p className="mt-2 text-sm text-slate-600">Cập nhật: {new Date(task.updatedAt).toLocaleString('vi-VN')}</p></li>)}</ul> : <EmptyState title="Chưa có công việc được giao trong đội chung" />}
      </ProfileSection>}
    </>}
  </section>;
}

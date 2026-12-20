import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProfileActivity } from '../../api/profile.js';
import Loading from '../../components/Loading.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Button from '../../components/Button.jsx';
import { taskStatuses, taskStatusMeta } from '../tasks/taskStatus.js';
import { registrationStatuses } from '../registrations/registrationStatus.js';
const statuses = { ...registrationStatuses, ...taskStatuses };
const dateLabel = value => value ? new Date(value).toLocaleString('vi-VN') : 'Chưa có dữ liệu';
export function mergeActivity(previous, incoming) {
  return [...new Map([...previous, ...incoming].map(item => [item._id, item])).values()];
}
function ActivityList({ kind }) {
  const [state, setState] = useState({ items: [], nextCursor: null, loading: true, error: '', loaded: false });
  const pending = useRef(false); const request = useRef(null);
  async function load(cursor = null) {
    if (pending.current) return;
    pending.current = true;
    const controller = new AbortController(); request.current = controller;
    const token = sessionStorage.getItem('authToken');
    setState(old => ({ ...old, loading: true, error: '' }));
    try {
      const page = await getProfileActivity({ kind, limit: 10, ...(cursor ? { cursor } : {}) }, controller.signal);
      if (!controller.signal.aborted && sessionStorage.getItem('authToken') === token) setState(old => ({ items: cursor ? mergeActivity(old.items, page.items) : page.items, nextCursor: page.nextCursor, loading: false, error: '', loaded: true }));
    } catch (error) {
      if (!controller.signal.aborted && sessionStorage.getItem('authToken') === token) setState(old => ({ ...old, loading: false, error: error.response?.data?.message || 'Không tải được hoạt động. Hãy thử lại.' }));
    } finally { if (!controller.signal.aborted) pending.current = false; }
  }
  useEffect(() => {
    pending.current = false; load();
    return () => { request.current?.abort(); pending.current = false; };
  }, []);
  return <div className="space-y-4" aria-busy={state.loading}>
    {state.error && <ErrorMessage message={state.error} onRetry={() => load(state.nextCursor)} />}
    {state.loaded && !state.items.length && <EmptyState title="Chưa có dữ liệu trong mục này" hint="Danh sách chỉ phản ánh những bản ghi còn tồn tại và bạn đang có quyền truy cập." />}
    <ul className="space-y-3">{state.items.map(item => <li key={item._id} className="space-y-2 rounded-xl border border-slate-200 bg-white p-5">
      {kind === 'registrations' ? <>
        <h3 className="break-words font-semibold">{item.hackathon && !item.hackathon.archived ? <Link className="text-indigo-700 underline decoration-indigo-200 underline-offset-4 hover:decoration-indigo-700" to={`/hackathons/${item.hackathon._id}`}>{item.hackathon.title}</Link> : item.hackathon?.title || 'Không còn dữ liệu cuộc thi'}</h3>
        {item.hackathon?.archived && <span className="inline-block rounded-full bg-amber-50 px-3 py-1 text-xs text-amber-800">Đã lưu trữ</span>}
        <p className="text-sm text-slate-600">Tạo bản ghi: {dateLabel(item.createdAt)}</p>
      </> : kind === 'teams' ? <>
        <h3 className="break-words font-semibold"><Link className="text-indigo-700 underline decoration-indigo-200 underline-offset-4 hover:decoration-indigo-700" to={`/teams/${item._id}`}>{item.name}</Link></h3>
        <p className="break-words text-sm text-slate-600">{item.hackathon?.title || 'Không còn dữ liệu cuộc thi'}{item.hackathon?.archived ? ' · Đã lưu trữ' : ''}</p>
        <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs text-indigo-800">{item.relationship === 'leader' ? 'Trưởng nhóm' : 'Thành viên'}</span>
      </> : <>
        <h3 className="break-words font-semibold">{item.title}</h3>
        {item.team ? <Link className="break-words text-sm text-indigo-700 underline decoration-indigo-200 underline-offset-4 hover:decoration-indigo-700" to={`/teams/${item.team._id}`}>{item.team.name}</Link> : <p className="text-sm text-slate-600">Không còn dữ liệu đội nhóm</p>}
      </>}
      {item.status && <span className={`inline-block rounded-full px-3 py-1 text-xs ${taskStatusMeta[item.status]?.badge || (item.status === 'registered' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700')}`}>{statuses[item.status] || 'Chưa xác định'}</span>}
      <p className="text-xs text-slate-500">Cập nhật bản ghi: {dateLabel(item.updatedAt)}</p>
    </li>)}</ul>
    {state.loading && <Loading>Đang tải hoạt động…</Loading>}
    {state.nextCursor && !state.error && <Button variant="secondary" busy={state.loading} disabled={state.loading} onClick={() => load(state.nextCursor)}>Xem thêm</Button>}
  </div>;
}
export default function ProfileActivity() {
  const [kind, setKind] = useState('registrations');
  return <section className="space-y-5"><div><h2 className="text-xl font-bold">Hoạt động hiện có</h2><p className="mt-2 text-sm text-slate-600">Các bản ghi đăng ký, đội hiện tại và công việc đang được giao; đây không phải lịch sử sự kiện hay lịch sử chuyển trạng thái.</p></div>
    <nav aria-label="Loại hoạt động" className="profile-tabs">{[['registrations', 'Hackathon'], ['teams', 'Đội nhóm'], ['tasks', 'Công việc']].map(([key, label]) => <button type="button" key={key} aria-current={kind === key ? 'page' : undefined} onClick={() => setKind(key)}>{label}</button>)}</nav>
    <ActivityList key={kind} kind={kind} />
  </section>;
}

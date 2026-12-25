import { SearchInput, ResetButton } from '../components/FilterControls.jsx';
import PageHeader from '../components/PageHeader.jsx';
import '../features/tasks/myTasks.css';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getMyTasks } from '../api/myTasks.js';
import { ManagementPagination } from '../components/AdminManagementUI.jsx';
import { teamsApi } from '../api/teams.js';
import { readMyTasksFilters, myTasksSearch } from '../features/tasks/myTasksNavigation.js';
import PersonalTaskItem, { PersonalTaskDetail } from '../features/tasks/PersonalTaskItem.jsx';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

import { taskStatuses as statuses, taskStatusMeta as statusMeta } from '../features/tasks/taskStatus.js';
const summaryIcons = {
  total: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  todo: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z',
  in_progress: 'M12 8v4l3 2M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0',
  in_review: 'M8 3h8v4H8zM8 5H5v16h14V5h-3M8 12h8M8 16h5',
  overdue: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2ZM12 13v3m0 3h.01',
  done: 'm8 12 3 3 5-6M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0',
};
const summaryFields = [['total', 'Tổng công việc'], ...Object.entries(statuses), ['overdue', 'Quá hạn']];
const statusTabs = [['', 'Tất cả'], ...Object.entries(statuses)];


export default function MyTasks() {
  const { user, sessionId } = useAuth();
  // A new session remounts the private workspace, including filters and notices.
  return <PersonalTaskWorkspace key={`${user?._id}:${sessionId.current}`} />;
}

function PersonalTaskWorkspace() {
  const { sessionId } = useAuth();
  const sessionGeneration = useRef(sessionId.current).current;
  const sessionToken = useRef(sessionStorage.getItem('authToken')).current;
  function isCurrentSession() {
    return sessionId.current === sessionGeneration && sessionStorage.getItem('authToken') === sessionToken;
  }
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigationType = useNavigationType();
  const filters = readMyTasksFilters(searchParams);
  const canonicalSearch = myTasksSearch(filters);
  const [result, setResult] = useState({ data: null, key: '', error: '', loading: true });
  const [detailId, setDetailId] = useState(null);
  const detailFallback = useRef(null);
  const pending = useRef(null);
  const requestSequence = useRef(0);
  const [busyId, setBusyId] = useState('');
  const [mutationError, setMutationError] = useState('');
  const [success, setSuccess] = useState('');
  const [revision, setRevision] = useState(0);
  const [draft, setDraft] = useState({ value: filters.q, baseQ: filters.q, popKey: location.key });
  const query = draft.baseQ === filters.q && (navigationType !== 'POP' || draft.popKey === location.key) ? draft.value : filters.q;
  const debounceTimer = useRef(null);
  const teamFilter = filters.teamId;
  const deadlineFilter = filters.deadline;
  const sort = filters.sort;
  const page = filters.page;
  const statusFilter = filters.status;
  function updateFilters(patch, replace = false) {
    setSearchParams(previous => myTasksSearch({ ...readMyTasksFilters(previous), page: 1, ...patch }), { replace });
  }
  function setPage(value) { updateFilters({ page: value }); }
  const params = { q: filters.q, ...(statusFilter ? { status: statusFilter } : {}), ...(teamFilter ? { teamId: teamFilter } : {}), ...(deadlineFilter ? { deadline: deadlineFilter } : {}), page, limit: 20, sort };
  const requestKey = JSON.stringify([params, revision]);
  const latestKey = useRef(requestKey);
  latestKey.current = requestKey;

  function changeStatusFilter(status) { updateFilters({ status }); }

  useEffect(() => {
    if (searchParams.toString() !== canonicalSearch) setSearchParams(canonicalSearch, { replace: true });
  }, [canonicalSearch, searchParams, setSearchParams]);

  useEffect(() => {
    if (navigationType === 'POP') {
      clearTimeout(debounceTimer.current);
      setDraft({ value: filters.q, baseQ: filters.q, popKey: location.key });
    }
  }, [location.key]);

  useEffect(() => {
    clearTimeout(debounceTimer.current);
    const next = query.trim();
    if (next === filters.q) return;
    debounceTimer.current = setTimeout(() => {
      if (isCurrentSession()) updateFilters({ q: next }, true);
    }, 300);
    return () => clearTimeout(debounceTimer.current);
  }, [query, filters.q, location.key]);

  useEffect(() => {
    const controller = new AbortController();
    const sequence = ++requestSequence.current;
    const current = () => !controller.signal.aborted && isCurrentSession() && sequence === requestSequence.current && latestKey.current === requestKey;
    setResult(old => ({ ...old, loading: true, error: '' }));
    getMyTasks(JSON.parse(requestKey)[0], controller.signal)
      .then(data => {
        if (!current()) return;
        const lastPage = Math.max(1, Math.ceil(data.total / data.limit));
        if (page > lastPage) { setPage(lastPage); return; }
        setResult({ data, key: requestKey, error: '', loading: false });
      })
      .catch(error => {
        if (current()) setResult(old => ({ ...old, loading: false, error: error.response?.data?.message || 'Không tải được danh sách Task.' }));
      });
    return () => controller.abort();
  }, [requestKey]);

  useEffect(() => () => { pending.current?.abort(); }, []);

  async function updateStatus(task, nextStatus, message) {
    if (task.status === nextStatus || pending.current || latestKey.current !== result.key || result.loading || result.error || !isCurrentSession()) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusyId(task._id);
    setMutationError('');
    setSuccess('');
    try {
      await teamsApi.status(task.teamId, task._id, nextStatus, controller.signal);
      if (!controller.signal.aborted && isCurrentSession()) {
        // Invalidate in-flight reads before scheduling the authoritative refresh.
        requestSequence.current++;
        setSuccess(message);
        setRevision(value => value + 1);
      }
    } catch (error) {
      if (!controller.signal.aborted && isCurrentSession()) setMutationError(error.response?.data?.message || 'Không thể cập nhật trạng thái Task.');
    } finally {
      if (!controller.signal.aborted && isCurrentSession() && pending.current === controller) {
        pending.current = null;
        setBusyId('');
      }
    }
  }

  const data = result.data;
  const tasks = data?.items || [];
  const teams = data?.teams || [];
  const summary = data?.summary;
  const loading = result.loading || (!result.error && result.key !== requestKey);
  const error = result.error;
  const stale = Boolean(data && (result.key !== requestKey || error));
  const hasToolbarFilter = Boolean(query.trim() || filters.q || teamFilter || deadlineFilter || sort !== 'priority');
  const hasFilter = hasToolbarFilter || Boolean(statusFilter);
  function resetFilters() {
    clearTimeout(debounceTimer.current);
    setDraft({ value: '', baseQ: '', popKey: location.key });
    updateFilters({ q: '', teamId: '', deadline: '', sort: 'priority' });
  }
  const summaryReady = summary && summaryFields.every(([key]) => Number.isSafeInteger(summary[key]) && summary[key] >= 0)
    && Number.isFinite(summary.completionRate) && summary.completionRate >= 0 && summary.completionRate <= 100;
  const doneCount = summary?.done;
  const totalAssigned = summary?.total;
  const progress = summary?.completionRate;

  const detailTask = !loading && !stale && summaryReady && isCurrentSession() ? tasks.find(task => task._id === detailId) : null;
  useEffect(() => {
    if (detailId && !detailTask) setDetailId(null);
  }, [detailId, detailTask]);

  function navigateStatusTabs(event) {
    const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')];
    const index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    let next;
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    tabs[next].focus();
    tabs[next].click();
  }

  return <section className="mytasks w-full min-w-0 space-y-6">
    <PageHeader title="Công việc" titleRef={detailFallback} titleTabIndex={-1} description="Theo dõi và quản lý công việc được giao cho bạn." actions={<Button variant="secondary" disabled={loading} onClick={() => setRevision(value => value + 1)}>Làm mới</Button>} />

    {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{success}</p>}
    {mutationError && <ErrorMessage message={mutationError} />}
    {data && loading && <Loading>Đang làm mới danh sách Task…</Loading>}
    {stale && <p role="status" className="text-sm text-amber-800">Dữ liệu đang hiển thị từ lần tải trước. Hãy làm mới để đồng bộ.</p>}
    {error && <ErrorMessage message={data ? `Làm mới thất bại. ${error}` : error} onRetry={() => setRevision(v => v + 1)} />}

    {!data && loading && <Loading>Đang tải danh sách Task…</Loading>}
    {data && !summaryReady && <ErrorMessage message="Chưa tải được số liệu công việc. Vui lòng thử lại." onRetry={() => setRevision(value => value + 1)} />}
    {data && summaryReady && <>
      <dl aria-label="Tổng quan công việc cá nhân" className="grid min-w-0 grid-cols-2 gap-3 md:grid-cols-3">
        {summaryFields.map(([key, label]) => <div key={key} className="relative min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <dt className="flex flex-col items-start gap-2 text-sm font-medium text-slate-600">
            <span className={`inline-flex rounded-lg p-2 ${key === 'overdue' ? 'bg-red-50 text-red-700' : statusMeta[key === 'total' ? 'in_progress' : key].badge}`}>
              <svg aria-hidden="true" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={summaryIcons[key]} /></svg>
            </span>
            {key === 'overdue' ? <button type="button" aria-pressed={deadlineFilter === 'overdue'} aria-controls="mytasks-results" onClick={() => updateFilters({ deadline: 'overdue' })} className="break-words text-left text-red-700 after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-red-700">{label}</button> : <span className="break-words">{label}</span>}
          </dt>
          <dd className="mt-2 break-words text-3xl font-bold tabular-nums text-slate-900">{summary[key].toLocaleString('vi-VN')}</dd>
        </div>)}
      </dl>

      <section aria-labelledby="personal-progress-title" className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="personal-progress-title" className="text-sm font-semibold text-slate-800">Tiến độ cá nhân</h2>
          <span className="text-lg font-bold tabular-nums text-indigo-700">{progress}%</span>
        </div>
        <div role="progressbar" aria-labelledby="personal-progress-title" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-valuetext={`${doneCount}/${totalAssigned} công việc hoàn thành (${progress}%)`} className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200">
          <div className="h-full bg-indigo-700" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-sm text-slate-600">{doneCount.toLocaleString('vi-VN')}/{totalAssigned.toLocaleString('vi-VN')} công việc hoàn thành</p>
      </section>

      <div role="tablist" aria-label="Trạng thái công việc" onKeyDown={navigateStatusTabs} className="hh-segments">
        {statusTabs.map(([key, label]) => <button
          key={key}
          id={`mytasks-tab-${key || 'all'}`}
          role="tab"
          type="button"
          aria-selected={statusFilter === key}
          aria-controls="mytasks-results"
          tabIndex={statusFilter === key ? 0 : -1}
          onClick={() => changeStatusFilter(key)}
          className="hh-motion focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
        >{label}</button>)}
      </div>

      <div id="mytasks-results" role="tabpanel" aria-labelledby={`mytasks-tab-${statusFilter || 'all'}`} tabIndex={0} aria-busy={loading || undefined} className="min-w-0 space-y-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700">
      <div className="hh-filter-toolbar sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <label className="min-w-0 text-sm font-medium text-slate-700">Tìm Task<SearchInput maxLength={200} value={query} onChange={e => setDraft({ value: e.target.value, baseQ: filters.q, popKey: location.key })} placeholder="Theo tiêu đề, đội, cuộc thi…" /></label>
        <label className="min-w-0 text-sm font-medium text-slate-700">Đội thi<Input density="compact" as="select" value={teamFilter} onChange={e => updateFilters({ teamId: e.target.value })}><option value="">Tất cả đội ({teams.length})</option>{teams.map(team => <option key={team._id} value={team._id}>{team.name}</option>)}</Input></label>
        <label className="min-w-0 text-sm font-medium text-slate-700">Thời hạn<Input density="compact" as="select" value={deadlineFilter} onChange={e => updateFilters({ deadline: e.target.value })}>
          <option value="">Tất cả thời hạn</option><option value="overdue">Quá hạn</option><option value="due_soon">Sắp đến hạn</option>
        </Input></label>
        <label className="min-w-0 text-sm font-medium text-slate-700">Sắp xếp<Input density="compact" as="select" value={sort} onChange={e => updateFilters({ sort: e.target.value })}>
          <option value="priority">Ưu tiên deadline</option><option value="due_asc">Hạn gần nhất</option><option value="due_desc">Hạn xa nhất</option><option value="updated_desc">Cập nhật gần nhất</option>
        </Input></label>
        <div className="flex items-end"><ResetButton disabled={!hasToolbarFilter} onClick={resetFilters}>Đặt lại</ResetButton></div>
      </div>

      <p role="status" aria-live={loading || stale ? "off" : "polite"} aria-atomic="true" className="text-sm text-slate-600">
        {data.total.toLocaleString('vi-VN')} công việc phù hợp<span className="text-slate-500"> · {tasks.length.toLocaleString('vi-VN')} công việc trên trang này</span>
      </p>

      {totalAssigned === 0 ? (
        <EmptyState artwork title="Bạn chưa có công việc nào được giao." hint="Khi trưởng nhóm giao việc, công việc sẽ xuất hiện tại đây." to="/teams" cta="Xem đội thi của bạn" />
      ) : !tasks.length ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <p className="font-semibold">{hasFilter ? 'Không có công việc nào khớp bộ lọc.' : 'Chưa có công việc trên trang này.'}</p>
          {hasToolbarFilter && <ResetButton className="mt-2" onClick={resetFilters}>Đặt lại bộ lọc</ResetButton>}
        </div>
      ) : (
        <div className="task-list">
          {tasks.map(task => <PersonalTaskItem key={task._id} task={task} asOf={data.asOf} busyId={busyId} disabled={loading || stale} onDetails={setDetailId} />)}
        </div>
      )}
      {data.total > 0 && <ManagementPagination page={data.page} totalPages={Math.max(1, Math.ceil(data.total / data.limit))} onPrevious={() => setPage(data.page > Math.max(1, Math.ceil(data.total / data.limit)) ? 1 : data.page - 1)} onNext={() => setPage(data.page + 1)} loading={loading} disabled={stale} label="Phân trang công việc cá nhân" />}
      </div>
    </>}
    {detailTask && <PersonalTaskDetail task={detailTask} asOf={data.asOf} onClose={() => { if (!pending.current) setDetailId(null); }} fallbackFocus={detailFallback} busyId={busyId} disabled={loading || stale} onStatus={updateStatus} error={mutationError} />}
  </section>;
}

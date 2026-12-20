import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { teamsApi } from '../api/teams.js';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

const statuses = { todo: 'Cần làm', in_progress: 'Đang làm', in_review: 'Chờ duyệt', done: 'Hoàn thành' };
const validStatus = value => (value && Object.hasOwn(statuses, value) ? value : '');
const viewMeta = {
  '': {
    title: 'Task được giao',
    subtitle: 'Tất cả công việc được giao cho bạn từ các đội thi.',
    emptyTitle: 'Bạn chưa có Task nào được giao.',
    emptyHint: 'Khi trưởng nhóm giao việc, công việc sẽ xuất hiện tại đây.',
  },
  todo: {
    title: 'Task cần làm',
    subtitle: 'Các công việc được giao đang chờ bạn nhận việc.',
    emptyTitle: 'Không có Task nào ở trạng thái Cần làm.',
    emptyHint: 'Tất cả công việc của bạn đã được nhận hoặc hoàn thành.',
  },
  in_progress: {
    title: 'Task đang làm',
    subtitle: 'Các công việc bạn đang thực hiện.',
    emptyTitle: 'Không có Task nào đang thực hiện.',
    emptyHint: 'Bấm “Nhận việc” ở một Task cần làm khi bắt đầu.',
  },
  in_review: {
    title: 'Task chờ duyệt',
    subtitle: 'Các công việc đã báo xong và đang chờ Trưởng nhóm duyệt kèm nhận xét.',
    emptyTitle: 'Không có Task nào đang chờ duyệt.',
    emptyHint: 'Khi xong việc, bấm “Gửi duyệt hoàn thành” để gửi lời nhắc cho Trưởng nhóm.',
  },
  done: {
    title: 'Task hoàn thành',
    subtitle: 'Các công việc đã được Trưởng nhóm chấp nhận hoàn thành.',
    emptyTitle: 'Chưa có Task nào hoàn thành.',
    emptyHint: 'Khi Trưởng nhóm duyệt chấp nhận, công việc sẽ xuất hiện tại đây.',
  },
};
const statusMeta = {
  todo: {
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    active: 'border-slate-400 bg-slate-200/80 text-slate-900 font-semibold shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900',
  },
  in_progress: {
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    active: 'border-indigo-300 bg-indigo-100 text-indigo-800 font-semibold shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-700',
  },
  in_review: {
    dot: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-800 ring-amber-200',
    active: 'border-amber-300 bg-amber-100 text-amber-800 font-semibold shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-amber-200 hover:bg-amber-50/70 hover:text-amber-800',
  },
  done: {
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    active: 'border-emerald-300 bg-emerald-100 text-emerald-800 font-semibold shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/70 hover:text-emerald-700',
  },
};
const navButtonClass = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-medium text-indigo-700 no-underline motion-safe:transition-colors hover:border-indigo-300 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

export default function MyTasks() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = validStatus(searchParams.get('status'));
  const [teams, setTeams] = useState([]);
  const [tasks, setTasks] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [success, setSuccess] = useState('');
  const [revision, setRevision] = useState(0);
  const [query, setQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState(urlStatus);

  useEffect(() => {
    setStatusFilter(urlStatus);
  }, [urlStatus]);

  function changeStatusFilter(next) {
    const value = validStatus(next);
    setStatusFilter(value);
    const params = new URLSearchParams(searchParams);
    if (value) params.set('status', value);
    else params.delete('status');
    setSearchParams(params, { replace: true });
  }

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    teamsApi.list(controller.signal)
      .then(async list => {
        if (controller.signal.aborted) return;
        setTeams(list);
        if (!list.length) {
          setTasks([]);
          return;
        }
        const results = await Promise.all(
          list.map(team =>
            teamsApi.tasks(team._id, controller.signal).then(teamTasks =>
              teamTasks
                .filter(task => task.assigneeId === user?._id)
                .map(task => ({ ...task, team }))
            )
          )
        );
        if (controller.signal.aborted) return;
        const merged = results.flat().sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
        setTasks(merged);
      })
      .catch(err => {
        if (!controller.signal.aborted) {
          setError(err.response?.data?.message || 'Không tải được danh sách Task.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [user?._id, revision]);

  async function updateStatus(task, nextStatus, message) {
    if (task.status === nextStatus || busyId) return;
    setBusyId(task._id);
    setError('');
    setSuccess('');
    try {
      await teamsApi.status(task.teamId, task._id, nextStatus);
      setTasks(prev => (prev || []).map(item => (item._id === task._id ? { ...item, status: nextStatus } : item)));
      setSuccess(message);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể cập nhật trạng thái Task.');
    } finally {
      setBusyId('');
    }
  }

  const allTasks = tasks || [];
  const now = new Date();
  const normalized = query.trim().toLowerCase();
  const hasFilter = Boolean(normalized || teamFilter || overdueOnly || statusFilter);
  const filteredTasks = allTasks.filter(task => {
    if (statusFilter && task.status !== statusFilter) return false;
    if (teamFilter && task.teamId !== teamFilter) return false;
    if (normalized && !task.title.toLowerCase().includes(normalized)) return false;
    if (overdueOnly && (task.status === 'done' || new Date(task.dueDate) >= now)) return false;
    return true;
  });
  function resetFilters() {
    setQuery('');
    setTeamFilter('');
    setOverdueOnly(false);
    changeStatusFilter('');
  }
  const doneCount = allTasks.filter(task => task.status === 'done').length;
  const progress = allTasks.length ? Math.round((doneCount / allTasks.length) * 100) : 0;
  const currentView = viewMeta[statusFilter] || viewMeta[''];

  return <section className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{currentView.title}</h1>
        <p className="mt-1 text-sm text-slate-600">{currentView.subtitle}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link to="/dashboard" className={navButtonClass}>← Tổng quan</Link>
        <Link to="/teams" className={navButtonClass}>Đội thi →</Link>
      </div>
    </div>

    {success && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">{success}</p>}
    {error && <ErrorMessage message={error} onRetry={() => setRevision(v => v + 1)} />}

    {loading && !tasks ? <Loading>Đang tải danh sách Task…</Loading> : allTasks.length === 0 ? (
      <EmptyState title={currentView.emptyTitle} hint={currentView.emptyHint} to="/teams" cta="Xem đội thi của bạn" />
    ) : <>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-slate-800">Tiến độ cá nhân: {doneCount}/{allTasks.length} hoàn thành ({progress}%)</span>
          <Button variant="ghost" onClick={() => setRevision(v => v + 1)} className="border border-slate-200 bg-white py-1.5 text-xs hover:bg-slate-50">Làm mới</Button>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
          <div className="h-full bg-indigo-700 motion-safe:transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc nhanh Task theo trạng thái">
        <button
          type="button"
          onClick={() => changeStatusFilter('')}
          aria-pressed={statusFilter === ''}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs motion-safe:transition-colors ${statusFilter === '' ? 'border-indigo-300 bg-indigo-100 font-semibold text-indigo-800 shadow-sm' : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/70 hover:text-indigo-700'}`}
        >
          Tất cả được giao <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[11px]">{allTasks.length}</span>
        </button>
        {Object.entries(statuses).map(([key, label]) => {
          const count = allTasks.filter(task => task.status === key).length;
          const active = statusFilter === key;
          return <button
            key={key}
            type="button"
            onClick={() => changeStatusFilter(active ? '' : key)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs motion-safe:transition-colors ${active ? statusMeta[key].active : statusMeta[key].idle}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusMeta[key].dot}`} aria-hidden="true" />
            {label} <span className="rounded-full bg-white/80 px-1.5 py-0.5 text-[11px]">{count}</span>
          </button>;
        })}
      </div>

      <div className="grid min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,220px)_auto_auto]">
        <label className="min-w-0 text-sm font-medium text-slate-700">Tìm Task<Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Theo tiêu đề…" /></label>
        <label className="min-w-0 text-sm font-medium text-slate-700">Đội thi<Input as="select" value={teamFilter} onChange={e => setTeamFilter(e.target.value)}><option value="">Tất cả đội ({teams.length})</option>{teams.map(team => <option key={team._id} value={team._id}>{team.name}</option>)}</Input></label>
        <label className="flex items-center gap-2 self-end py-3 text-sm"><input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)} />Chỉ hiện quá hạn</label>
        <div className="flex items-end">{hasFilter && <Button variant="secondary" onClick={resetFilters}>Đặt lại</Button>}</div>
      </div>

      {!filteredTasks.length ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <p className="font-semibold">{hasFilter ? 'Không có Task nào khớp bộ lọc.' : currentView.emptyTitle}</p>
          {hasFilter && <Button variant="text" className="mt-2" onClick={resetFilters}>Đặt lại bộ lọc</Button>}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredTasks.map(task => {
            const overdue = task.status !== 'done' && new Date(task.dueDate) < now;
            const meta = statusMeta[task.status] || statusMeta.todo;
            return <article key={task._id} className={`flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm motion-safe:transition-shadow hover:shadow-md ${overdue ? 'border-l-4 border-l-red-500' : ''}`}>
              <div className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="min-w-0 break-words text-lg font-bold text-slate-900">{task.title}</h2>
                  <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${meta.badge}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                    {statuses[task.status] || task.status}
                  </span>
                </div>
                {task.description && <p className="whitespace-pre-wrap break-words text-sm text-slate-600">{task.description}</p>}
                {task.status === 'todo' && task.lastReviewDecision === 'rejected' && task.reviewComment && (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
                    <p className="font-semibold">Nhận xét từ Trưởng nhóm (cần làm lại):</p>
                    <p className="mt-0.5 whitespace-pre-wrap">{task.reviewComment}</p>
                  </div>
                )}
                {task.status === 'done' && task.reviewComment && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
                    <p className="font-semibold">Nhận xét duyệt:</p>
                    <p className="mt-0.5 whitespace-pre-wrap">{task.reviewComment}</p>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                  <span className="font-medium text-slate-700">{task.team?.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>Hạn: {new Date(task.dueDate).toLocaleString('vi-VN')}</span>
                  {overdue && <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700 ring-1 ring-red-200">Quá hạn</span>}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                {task.status === 'todo' && (
                  <button
                    type="button"
                    disabled={busyId === task._id}
                    onClick={() => updateStatus(task, 'in_progress', `Đã nhận việc “${task.title}”.`)}
                    className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                  >
                    Nhận việc
                  </button>
                )}
                {task.status === 'in_progress' && (
                  <button
                    type="button"
                    disabled={busyId === task._id}
                    onClick={() => updateStatus(task, 'in_review', `Đã gửi nhắc duyệt hoàn thành cho “${task.title}”.`)}
                    className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                  >
                    Gửi duyệt hoàn thành
                  </button>
                )}
                {task.status === 'in_review' && (
                  <span className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                    Đang chờ Trưởng nhóm duyệt
                  </span>
                )}
                <Link className={navButtonClass} to={`/teams/${task.teamId}/board`}>Mở bảng công việc →</Link>
              </div>
            </article>;
          })}
        </div>
      )}
    </>}
  </section>;
}

import { useEffect, useId, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { myTasksReturn } from './myTasksNavigation.js';
import Button, { buttonClassName } from '../../components/Button.jsx';
import { taskStatuses, taskStatusMeta } from './taskStatus.js';

function validDate(value) {
  if (typeof value !== 'string' || !value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function deadlineKind(task, asOf) {
  if (task.status === 'done') return 'completed';
  if (task.dueDate == null) return 'none';
  const date = validDate(task.dueDate);
  const reference = validDate(asOf);
  if (!date || !reference) return 'unavailable';
  const remaining = date.getTime() - reference.getTime();
  if (remaining < 0) return 'overdue';
  return remaining <= 72 * 60 * 60 * 1000 ? 'due_soon' : 'normal';
}

function TaskStatus({ status }) {
  const meta = taskStatusMeta[status] || taskStatusMeta.todo;
  return <span className={`inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${meta.badge}`}>
    <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
    {taskStatuses[status] || status}
  </span>;
}

function TaskContext({ team, disabled }) {
  const location = useLocation();
  const state = { fromMyTasks: myTasksReturn(location.pathname + location.search) };
  const validId = value => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
  return <div className="space-y-1 [overflow-wrap:anywhere] text-sm text-slate-600">
    {team?.name && <p><span className="text-slate-500">Đội thi · </span>{!disabled && validId(team._id) ? <Link className="text-indigo-700 underline underline-offset-2" to={`/teams/${team._id}`} state={state}>{team.name}</Link> : team.name}</p>}
    {team?.hackathon?.title && <p><span className="text-slate-500">Hackathon · </span>{!disabled && team.hackathon.archived === false && validId(team.hackathon._id) ? <Link className="text-indigo-700 underline underline-offset-2" to={`/hackathons/${team.hackathon._id}`} state={state}>{team.hackathon.title}</Link> : team.hackathon.title}
      {team.hackathon.archived === true && <span className="ml-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Đã lưu trữ</span>}
    </p>}
  </div>;
}

function Deadline({ task, asOf }) {
  const date = validDate(task.dueDate);
  const kind = deadlineKind(task, asOf);
  return <div className="space-y-1 text-sm text-slate-600">
    <p className="font-medium text-slate-500">Hạn hoàn thành</p>
    {date ? <time dateTime={date.toISOString()}>{date.toLocaleString('vi-VN')}</time> : <p>{task.dueDate == null ? 'Không có thời hạn' : 'Deadline chưa khả dụng'}</p>}
    {kind === 'overdue' && <p className="font-semibold text-red-700">Quá hạn</p>}
    {kind === 'due_soon' && <p className="font-semibold text-amber-800">Sắp đến hạn</p>}
  </div>;
}

const reviewLabels = { approved: 'Đã chấp nhận', rejected: 'Yêu cầu chỉnh sửa' };

function ReviewFeedback({ task, full = false }) {
  if (typeof task.reviewComment !== 'string' || !task.reviewComment.trim()) return null;
  const decision = reviewLabels[task.lastReviewDecision];
  const label = task.status === 'in_review' ? 'Phản hồi từ lần duyệt trước' : 'Phản hồi duyệt gần nhất';
  return <div className="min-w-0 border-l-2 border-amber-300 pl-3 text-sm text-slate-700">
    <p className="font-medium">{label}{decision && ` · ${decision}`}</p>
    <p className={`mt-1 whitespace-pre-wrap [overflow-wrap:anywhere] ${full ? '' : 'line-clamp-2'}`}>{task.reviewComment}</p>
  </div>;
}

function BoardLink({ teamId, disabled, onNavigate }) {
  const location = useLocation();
  if (disabled || typeof teamId !== 'string' || !/^[a-f\d]{24}$/i.test(teamId)) return null;
  return <Link className={`${buttonClassName('text')} max-w-full whitespace-normal [overflow-wrap:anywhere]`} to={`/teams/${teamId}/board`} state={{ fromMyTasks: myTasksReturn(location.pathname + location.search) }} onClick={onNavigate}>Xem bảng công việc</Link>;
}

export default function PersonalTaskItem({ task, asOf, busyId, disabled, onStatus, onDetails }) {
  const busy = busyId === task._id;
  return <article className="grid min-w-0 gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-start gap-2">
        <h2 className="min-w-0 flex-1 [overflow-wrap:anywhere] text-lg font-bold text-slate-900">{task.title}</h2>
        <TaskStatus status={task.status} />
      </div>
      {task.description && <p className="line-clamp-2 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm text-slate-600">{task.description}</p>}
      <TaskContext team={task.team} disabled={disabled} />
      <ReviewFeedback task={task} />
    </div>
    <div className="flex min-w-0 flex-col justify-between gap-3 border-t border-slate-100 pt-3 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
      <Deadline task={task} asOf={asOf} />
      <div className="space-y-2">
        {task.status === 'todo' && <Button busy={busy} disabled={disabled || Boolean(busyId)} onClick={() => onStatus(task, 'in_progress', `Đã nhận việc “${task.title}”.`)}>Nhận việc</Button>}
        {task.status === 'in_progress' && <Button busy={busy} disabled={disabled || Boolean(busyId)} onClick={() => onStatus(task, 'in_review', `Đã gửi nhắc duyệt hoàn thành cho “${task.title}”.`)}>Gửi duyệt</Button>}
        {task.status === 'in_review' && <p className="text-sm text-amber-800">Chờ duyệt</p>}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <Button variant="text" disabled={disabled} aria-label={`Xem chi tiết công việc ${task.title}`} onClick={() => onDetails(task._id)}>Xem chi tiết</Button>
          <BoardLink teamId={task.teamId} disabled={disabled} />
        </div>
      </div>
    </div>
  </article>;
}

export function PersonalTaskDetail({ task, asOf, onClose, fallbackFocus }) {
  const dialog = useRef(null);
  const heading = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    const padding = document.body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbar > 0) document.body.style.paddingRight = `${parseFloat(getComputedStyle(document.body).paddingRight) + scrollbar}px`;
    document.body.style.overflow = 'hidden';
    element.showModal();
    heading.current?.focus();
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = padding;
      requestAnimationFrame(() => {
        if (element.open) return;
        const target = previous?.isConnected && !previous.disabled ? previous : fallbackFocus.current;
        if (target?.isConnected) target.focus();
      });
    };
  }, [fallbackFocus]);
  const dateFields = [['submittedAt', 'Gửi duyệt lúc'], ['reviewedAt', 'Duyệt gần nhất lúc'], ['createdAt', 'Tạo lúc'], ['updatedAt', 'Cập nhật lúc']];
  return <dialog ref={dialog} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose(); }} className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-2xl overflow-hidden open:flex open:flex-col rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50">
    <header className="z-10 flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 bg-white p-4 sm:p-5">
      <h2 ref={heading} tabIndex={-1} id={titleId} className="max-h-28 min-w-0 overflow-y-auto [overflow-wrap:anywhere] text-xl font-bold focus-visible:outline-2 focus-visible:outline-indigo-700">{task.title}</h2>
      <Button variant="ghost" className="shrink-0" onClick={onClose} aria-label="Đóng chi tiết công việc">Đóng</Button>
    </header>
    <div className="min-h-0 min-w-0 space-y-5 overflow-y-auto overscroll-contain p-4 sm:p-5">
      <TaskStatus status={task.status} />
      <TaskContext team={task.team} />
      {validDate(task.dueDate) && <Deadline task={task} asOf={asOf} />}
      {task.description && <section><h3 className="text-sm font-semibold">Mô tả</h3><p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm text-slate-600">{task.description}</p></section>}
      <ReviewFeedback task={task} full />
      {reviewLabels[task.lastReviewDecision] && <p className="text-sm text-slate-600">{task.status === 'in_review' ? 'Kết quả lần duyệt trước' : 'Kết quả duyệt gần nhất'} · {reviewLabels[task.lastReviewDecision]}</p>}
      <dl className="space-y-2 text-sm text-slate-600">{dateFields.map(([key, label]) => {
        const date = validDate(task[key]);
        return date && <div key={key} className="flex flex-wrap justify-between gap-x-4 gap-y-1"><dt>{label}</dt><dd><time dateTime={date.toISOString()}>{date.toLocaleString('vi-VN')}</time></dd></div>;
      })}</dl>
    </div>
    <footer className="flex shrink-0 flex-wrap items-center justify-end gap-4 border-t border-slate-200 bg-white p-4 sm:p-5">
      <BoardLink teamId={task.teamId} onNavigate={onClose} />
    </footer>
  </dialog>;
}

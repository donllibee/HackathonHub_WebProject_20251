import { useEffect, useId, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { myTasksReturn } from './myTasksNavigation.js';
import Button from '../../components/Button.jsx';
import Badge from '../../components/Badge.jsx';
import { taskStatuses, taskStatusMeta, formatTaskDeadline } from './taskStatus.js';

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
  return <Badge className={meta.badge}>
    <span aria-hidden="true" className={`task-status-icon task-status-icon--${status} ${meta.dot}`} />
    {taskStatuses[status] || status}
  </Badge>;
}

function TaskIcon({ kind = 'task' }) {
  const paths = {
    task: 'M8 4h8v3H8zM8 5H5v16h14V5h-3M8 12h8M8 16h5',
    team: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3a4 4 0 0 1 0 8M22 21v-2a4 4 0 0 0-3-3.87M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    hackathon: 'M8 3h8v5a4 4 0 0 1-8 0V3ZM8 5H4v2a4 4 0 0 0 4 4M16 5h4v2a4 4 0 0 1-4 4M12 12v6M8 21h8M9 18h6',
    deadline: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2M8 14h3M8 17h6',
  };
  return <svg aria-hidden="true" className="task-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind]} /></svg>;
}

function TaskContext({ team, disabled }) {
  const location = useLocation();
  const state = { fromMyTasks: myTasksReturn(location.pathname + location.search) };
  const validId = value => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);
  return <div className="task-context [overflow-wrap:anywhere] text-sm text-slate-600">
    {team?.name && <p><TaskIcon kind="team" /><span><span className="sr-only">Đội thi: </span>{!disabled && validId(team._id) ? <Link className="task-context-link" to={`/teams/${team._id}`} state={state}>{team.name}</Link> : team.name}</span></p>}
    {team?.hackathon?.title && <p><TaskIcon kind="hackathon" /><span><span className="sr-only">Hackathon: </span>{!disabled && team.hackathon.archived === false && validId(team.hackathon._id) ? <Link className="task-context-link" to={`/hackathons/${team.hackathon._id}`} state={state}>{team.hackathon.title}</Link> : team.hackathon.title}
      {team.hackathon.archived === true && <span className="ml-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Đã lưu trữ</span>}
    </span></p>}
  </div>;
}

function Deadline({ task, asOf }) {
  const date = validDate(task.dueDate);
  const kind = deadlineKind(task, asOf);
  return <div className={`task-deadline task-deadline--${kind}`}>
    <TaskIcon kind="deadline" />
    <div><p className="task-deadline-label">{kind === 'overdue' ? 'Quá hạn' : kind === 'due_soon' ? 'Sắp đến hạn' : 'Hạn hoàn thành'}</p>
    {date ? <time dateTime={date.toISOString()}>{formatTaskDeadline(date)}</time> : <p>{task.dueDate == null ? 'Chưa bổ sung thời hạn' : 'Deadline chưa khả dụng'}</p>}</div>
  </div>;
}

const reviewLabels = { approved: 'Đã chấp nhận', rejected: 'Yêu cầu chỉnh sửa' };

function ReviewFeedback({ task, full = false }) {
  if (typeof task.reviewComment !== 'string' || !task.reviewComment.trim()) return null;
  const decision = reviewLabels[task.lastReviewDecision];
  const label = task.status === 'in_review' ? 'Phản hồi từ lần duyệt trước' : 'Phản hồi duyệt gần nhất';
  if (!full) return <p className="task-review-summary" title={`${label}${decision ? ` · ${decision}` : ''}: ${task.reviewComment}`}>
    <span className="font-medium">Phản hồi: {decision || task.reviewComment}</span>
  </p>;
  return <div className="min-w-0 border-l-2 border-amber-300 pl-3 text-sm text-slate-700">
    <p className="font-medium">{label}{decision && ` · ${decision}`}</p>
    <p className={`mt-1 whitespace-pre-wrap [overflow-wrap:anywhere] ${full ? '' : 'line-clamp-2'}`}>{task.reviewComment}</p>
  </div>;
}

export default function PersonalTaskItem({ task, asOf, busyId, disabled, onStatus, onDetails }) {
  const busy = busyId === task._id;
  return <article className={`personal-task personal-task--${deadlineKind(task, asOf)}`}>
      <header className="task-header">
        <span className="task-header-icon"><TaskIcon /></span>
        <h2 className="[overflow-wrap:anywhere]">{task.title}</h2>
        <TaskStatus status={task.status} />
      </header>
    <div className="task-body">
      <div className="task-description">{task.description && <p className="line-clamp-2 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm text-slate-600">{task.description}</p>}</div>
      <TaskContext team={task.team} disabled={disabled} />
      <div className="task-review"><ReviewFeedback task={task} /></div>
    </div>
    <footer className="task-footer">
      <Deadline task={task} asOf={asOf} />
      <div className="task-actions">
        <Button variant="ghost" disabled={disabled} aria-label={`Xem chi tiết công việc ${task.title}`} onClick={() => onDetails(task._id)}>Xem chi tiết</Button>
        {task.status === 'todo' && <Button busy={busy} disabled={disabled || Boolean(busyId)} onClick={() => onStatus(task, 'in_progress', `Đã nhận việc “${task.title}”.`)}>Nhận việc</Button>}
        {task.status === 'in_progress' && <Button busy={busy} disabled={disabled || Boolean(busyId)} onClick={() => onStatus(task, 'in_review', `Đã gửi nhắc duyệt hoàn thành cho “${task.title}”.`)}>Gửi duyệt</Button>}
      </div>
    </footer>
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
      <Deadline task={task} asOf={asOf} />
      {task.description && <section><h3 className="text-sm font-semibold">Mô tả</h3><p className="mt-2 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm text-slate-600">{task.description}</p></section>}
      <ReviewFeedback task={task} full />
      {reviewLabels[task.lastReviewDecision] && <p className="text-sm text-slate-600">{task.status === 'in_review' ? 'Kết quả lần duyệt trước' : 'Kết quả duyệt gần nhất'} · {reviewLabels[task.lastReviewDecision]}</p>}
      <dl className="space-y-2 text-sm text-slate-600">{dateFields.map(([key, label]) => {
        const date = validDate(task[key]);
        return date && <div key={key} className="flex flex-wrap justify-between gap-x-4 gap-y-1"><dt>{label}</dt><dd><time dateTime={date.toISOString()}>{date.toLocaleString('vi-VN')}</time></dd></div>;
      })}</dl>
    </div>
  </dialog>;
}

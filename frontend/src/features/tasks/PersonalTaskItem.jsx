import DeadlineIcon from './DeadlineIcon.jsx';
import TaskDetailModal from './TaskDetailModal.jsx';
import { useEffect, useId, useRef } from 'react';
import { useLocation } from 'react-router-dom';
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

function Deadline({ task, asOf }) {
  const date = validDate(task.dueDate);
  const kind = deadlineKind(task, asOf);
  return <span className={`task-deadline task-deadline-row task-deadline-row--card task-deadline--${kind}`}>
    <DeadlineIcon />
    <span className="task-deadline-label">{kind === 'due_soon' ? 'Sắp đến hạn' : 'Hạn hoàn thành'}</span>
    {kind === 'overdue' && <Badge className="bg-red-50 text-red-700 ring-red-200">Quá hạn</Badge>}
    {date ? <time dateTime={date.toISOString()}>{formatTaskDeadline(date)}</time> : <span>{task.dueDate == null ? 'Chưa bổ sung thời hạn' : 'Deadline chưa khả dụng'}</span>}
  </span>;
}

const reviewLabels = { approved: 'Đã chấp nhận', rejected: 'Yêu cầu chỉnh sửa' };

export default function PersonalTaskItem({ task, asOf, busyId, disabled, onDetails }) {
  return <button type="button" disabled={disabled || Boolean(busyId)} aria-haspopup="dialog"
    onClick={() => onDetails(task._id)} className={`personal-task personal-task--${deadlineKind(task, asOf)}`}>
    <span className="task-compact-header"><span className="line-clamp-2 font-bold [overflow-wrap:anywhere]">{task.title}</span><TaskStatus status={task.status} /></span>
    <span className="task-compact-context"><span className="truncate">{task.team?.name || 'Đội thi chưa khả dụng'}</span>
      <span className="truncate">{task.team?.hackathon?.title || 'Hackathon chưa khả dụng'}</span></span>
    <span className="task-compact-indicators">
      {task.team?.hackathon?.archived === true && <span>Đã lưu trữ</span>}
      {task.reviewComment?.trim() && <span>{reviewLabels[task.lastReviewDecision] || 'Có phản hồi duyệt'}</span>}
    </span>
    <Deadline task={task} asOf={asOf} />
  </button>;
}

export function PersonalTaskDetail({ task, asOf, onClose, fallbackFocus, busyId, disabled, onStatus, error }) {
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
  const location = useLocation();
  const busy = Boolean(busyId);
  return <TaskDetailModal dialogRef={dialog} task={task} asOf={asOf} assignee="Bạn"
    titleRef={heading} aria-labelledby={titleId} onClose={onClose} busy={busy} error={error} disabled={disabled}
    allowNavigation navigationState={{ fromMyTasks: myTasksReturn(location.pathname + location.search) }}
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }} footer={<>
      {task.status === 'todo' && <Button busy={busy} disabled={disabled} onClick={() => onStatus(task, 'in_progress', `Đã nhận việc “${task.title}”.`)}>Nhận việc</Button>}
      {task.status === 'in_progress' && <Button busy={busy} disabled={disabled} onClick={() => onStatus(task, 'in_review', `Đã gửi nhắc duyệt hoàn thành cho “${task.title}”.`)}>Gửi duyệt</Button>}
    </>} />;
}

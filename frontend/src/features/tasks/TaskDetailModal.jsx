import DeadlineIcon from './DeadlineIcon.jsx';
import { Link } from 'react-router-dom';
import Button from '../../components/Button.jsx';
import Badge from '../../components/Badge.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import { containDialogFocus } from '../../components/dialogFocus.js';
import { taskStatuses, taskStatusMeta, formatTaskDeadline } from './taskStatus.js';
import './taskDetailModal.css';

const date = value => value && Number.isFinite(new Date(value).getTime()) ? new Date(value) : null;
const decisions = { approved: 'Đã chấp nhận', rejected: 'Yêu cầu chỉnh sửa' };
const validId = value => typeof value === 'string' && /^[a-f\d]{24}$/i.test(value);

// Workspaces retain ownership of lifecycle, authorization and mutations.
export default function TaskDetailModal({ dialogRef, task, team = task?.team, assignee, asOf,
  titleRef, closeRef, onClose, busy, error, showDetails = true, showFeedback = true,
  navigationState, allowNavigation = false, disabled, footer, children, onKeyDown, ...props }) {
  const titleId = props['aria-labelledby'];
  const deadline = date(task.dueDate), reference = date(asOf) || new Date();
  const overdue = task.status !== 'done' && deadline && deadline < reference;
  const meta = taskStatusMeta[task.status] || taskStatusMeta.todo;
  const context = (label, value) => value && <div><dt>{label}</dt><dd>{value}</dd></div>;
  const link = (value, url, enabled) => allowNavigation && !busy && !disabled && enabled
    ? <Link className="hh-link" to={url} state={navigationState}>{value}</Link> : value;
  return <dialog ref={dialogRef} {...props} aria-modal="true"
    className="task-detail-modal rounded-2xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-slate-900/40"
    onKeyDown={event => { onKeyDown?.(event); if (!event.defaultPrevented) containDialogFocus(event); }}>
    <header className="task-detail-header">
      <h2 ref={titleRef} tabIndex={-1} id={titleId}>{task.title}</h2>
      <Button ref={closeRef} variant="ghost" density="compact" aria-label="Đóng chi tiết Task" disabled={busy} onClick={onClose}>×</Button>
    </header>
    {error && <ErrorMessage message={error} />}
    {showDetails && <div className="task-detail-content">
      <Badge className={meta.badge}><span aria-hidden="true" className={`h-2 w-2 rounded-full ${meta.dot}`} />{taskStatuses[task.status] || task.status}</Badge>
      <dl className="task-detail-metadata">
        {context('Người nhận nhiệm vụ', assignee)}
        {context('Đội thi', team?.name && link(team.name, `/teams/${team._id}`, validId(team._id)))}
        {context('Hackathon', team?.hackathon?.title && <>{link(team.hackathon.title, `/hackathons/${team.hackathon._id}`, team.hackathon.archived === false && validId(team.hackathon._id))}{team.hackathon.archived === true && <Badge className="ml-2 bg-slate-100 text-slate-600 ring-slate-200">Đã lưu trữ</Badge>}</>)}
        {context(<span className="task-deadline-row"><DeadlineIcon /><span>Hạn hoàn thành</span></span>, <span className="task-deadline-row">{deadline ? <time dateTime={deadline.toISOString()}>{formatTaskDeadline(deadline)}</time> : 'Chưa bổ sung thời hạn'}{overdue && <Badge className="bg-red-50 text-red-700 ring-red-200">Quá hạn</Badge>}</span>)}
      </dl>
      <section><h3>Mô tả</h3><p>{task.description || 'Chưa có mô tả.'}</p></section>
      {showFeedback && (task.reviewComment?.trim() || decisions[task.lastReviewDecision]) && <section>
        <h3>{task.status === 'in_review' ? 'Phản hồi từ lần duyệt trước' : 'Phản hồi duyệt gần nhất'}</h3>
        {decisions[task.lastReviewDecision] && <p className="font-medium">{decisions[task.lastReviewDecision]}</p>}
        {task.reviewComment?.trim() && <p>{task.reviewComment}</p>}
      </section>}
      <dl className="task-detail-metadata">
        {[['createdAt', 'Ngày tạo'], ['updatedAt', 'Cập nhật'], ['submittedAt', 'Gửi duyệt'], ['reviewedAt', 'Duyệt gần nhất']].map(([field, label]) => {
          const value = date(task[field]);
          return value && <div key={field}><dt>{label}</dt><dd><time dateTime={value.toISOString()}>{formatTaskDeadline(value)}</time></dd></div>;
        })}
      </dl>
    </div>}
    {children}
    {footer && <footer className="task-detail-actions">{footer}</footer>}
  </dialog>;
}

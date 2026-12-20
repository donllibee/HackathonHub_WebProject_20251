const { fail } = require('./teamInput');

function resetReview(task) {
  task.submittedAt = null;
  task.reviewedAt = null;
  task.lastReviewDecision = null;
  task.reviewComment = '';
}

// Called inside the existing Team transaction after authorization.
function transition(task, action, nextStatus) {
  if (action === 'status') {
    const next = { todo: 'in_progress', in_progress: 'in_review' }[task.status];
    if (!next || next !== nextStatus) fail(409, 'Chuyển trạng thái không hợp lệ. Hãy dùng luồng nhận việc và gửi duyệt.');
    task.status = next;
    if (next === 'in_review') task.submittedAt = new Date();
    return;
  }
  if (action === 'reopen') {
    if (task.status !== 'done') fail(409, 'Chỉ mở lại được Task đã hoàn thành.');
    task.status = 'in_progress';
    resetReview(task);
    return;
  }
  if (action === 'approve' || action === 'reject') {
    if (task.status !== 'in_review') fail(409, 'Chỉ duyệt được công việc đang ở trạng thái Chờ duyệt.');
    task.status = action === 'approve' ? 'done' : 'in_progress';
    task.lastReviewDecision = action === 'approve' ? 'approved' : 'rejected';
    task.reviewedAt = new Date();
    if (action === 'reject') task.submittedAt = null;
    return;
  }
  fail(400, 'Thao tác Task không hợp lệ.');
}

module.exports = { resetReview, transition };

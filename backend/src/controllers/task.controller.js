const Task = require('../models/Task');
const mutate = require('../utils/teamMutation');
const { taskInput, body, text, id, fail } = require('../utils/teamInput');

exports.list = async (req, res) => res.json({ data: await Task.find({ teamId: req.team._id }).sort({ createdAt: 1, _id: 1 }) });

exports.create = async (req, res) => {
  const input = taskInput(req.body);
  const task = await mutate(req, true, async (team, session) => {
    if (!team.memberIds.some(member => member.equals(input.assigneeId))) fail(400, 'Người được giao phải thuộc đội.');
    return (await Task.create([{ ...input, status: input.status || 'todo', teamId: team._id }], { session }))[0];
  });
  res.status(201).json({ data: task });
};

exports.update = statusOnly => async (req, res) => {
  id(req.params.taskId);
  const input = taskInput(req.body, true, statusOnly);
  const task = await mutate(req, !statusOnly, async (team, session) => {
    const task = await Task.findOne({ _id: req.params.taskId, teamId: team._id }).session(session);
    if (!task) fail(404, 'Không tìm thấy Task.');
    const isLeader = team.leaderId.equals(req.user._id);
    const isAssignee = task.assigneeId.equals(req.user._id);

    if (statusOnly) {
      if (!isAssignee && !isLeader) fail(403, 'Bạn không được giao Task này.');
      if (input.status === 'in_progress' && !isAssignee) fail(403, 'Chỉ người được giao mới có thể nhận việc này.');
      if (input.status === 'in_review' && !isAssignee) fail(403, 'Chỉ người được giao mới có thể gửi duyệt hoàn thành.');
      if (!isLeader) {
        const next = input.status;
        if (next === 'done') fail(403, 'Bạn cần gửi duyệt để Trưởng nhóm xác nhận hoàn thành.');
        if (task.status === 'todo' && next !== 'in_progress') fail(409, 'Hãy nhận việc để chuyển sang Đang làm trước.');
        if (task.status === 'in_progress' && next !== 'in_review') fail(409, 'Khi xong việc, hãy gửi duyệt cho Trưởng nhóm.');
        if (task.status === 'in_review') fail(409, 'Công việc đang chờ Trưởng nhóm duyệt.');
        if (task.status === 'done') fail(409, 'Công việc đã hoàn thành.');
      }
      if (input.status === 'in_review') task.submittedAt = new Date();
      if (input.status === 'todo' && task.status !== 'todo') task.submittedAt = null;
    }

    if (input.assigneeId && !team.memberIds.some(member => member.equals(input.assigneeId))) fail(400, 'Người được giao phải thuộc đội.');
    Object.assign(task, input);
    await task.save({ session });
    return task;
  });
  res.json({ data: task });
};

exports.review = async (req, res) => {
  id(req.params.taskId);
  body(req.body, ['decision', 'comment'], ['decision', 'comment']);
  const decision = req.body.decision;
  if (!['approve', 'reject'].includes(decision)) fail(400, 'Quyết định duyệt không hợp lệ.');
  const comment = text(req.body.comment, 2000);
  const task = await mutate(req, true, async (team, session) => {
    const task = await Task.findOne({ _id: req.params.taskId, teamId: team._id }).session(session);
    if (!task) fail(404, 'Không tìm thấy Task.');
    if (task.status !== 'in_review') fail(409, 'Chỉ duyệt được công việc đang ở trạng thái Chờ duyệt.');
    task.reviewComment = comment;
    task.reviewedAt = new Date();
    if (decision === 'approve') {
      task.status = 'done';
      task.lastReviewDecision = 'approved';
    } else {
      task.status = 'todo';
      task.lastReviewDecision = 'rejected';
      task.submittedAt = null;
    }
    await task.save({ session });
    return task;
  });
  res.json({ data: task });
};

exports.remove = async (req, res) => {
  id(req.params.taskId);
  await mutate(req, true, async (team, session) => {
    if (!(await Task.deleteOne({ _id: req.params.taskId, teamId: team._id }, { session })).deletedCount) fail(404, 'Không tìm thấy Task.');
  });
  res.json({ data: null });
};

const Task = require('../models/Task');
const { resetReview, transition } = require('../utils/taskWorkflow');
const mutate = require('../utils/teamMutation');
const { taskInput, body, text, id, fail } = require('../utils/teamInput');
function requireDeadline(task, dueDate = task.dueDate) {
  if (!dueDate || !Number.isFinite(new Date(dueDate).getTime())) fail(400, 'Vui lòng bổ sung hạn hoàn thành cho Task cũ.');
}

exports.list = async (req, res) => res.json({ data: await Task.find({ teamId: req.team._id }).sort({ createdAt: 1, _id: 1 }) });

exports.create = async (req, res) => {
  const input = taskInput(req.body);
  if (input.status && input.status !== 'todo') fail(400, 'Task mới phải ở trạng thái Cần làm.');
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
    requireDeadline(task, input.dueDate || task.dueDate);
    const assigneeId = input.assigneeId || (task.assigneeId ? String(task.assigneeId) : null);
    if ((task.status !== 'done' || input.assigneeId) && (!assigneeId || !team.memberIds.some(member => member.equals(assigneeId)))) fail(400, 'Người được giao phải thuộc đội.');
    if (statusOnly) {
      if (!task.assigneeId || !task.assigneeId.equals(req.user._id)) fail(403, 'Chỉ người được giao được nhận việc hoặc gửi duyệt.');
      transition(task, 'status', input.status);
    } else {
      const reassigning = Boolean(assigneeId && (!task.assigneeId || !task.assigneeId.equals(assigneeId)));
      if (reassigning && task.status === 'done') fail(409, 'Hãy mở lại Task trước khi giao cho người khác.');
      if (reassigning) {
        task.status = 'todo';
        task.formerAssigneeLabel = null;
        resetReview(task);
      }
      Object.assign(task, input);
    }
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
    requireDeadline(task);
    if (!team.memberIds.some(member => member.equals(task.assigneeId))) fail(400, 'Người được giao phải thuộc đội.');
    transition(task, decision);
    task.reviewComment = comment;
    await task.save({ session });
    return task;
  });
  res.json({ data: task });
};

exports.reopen = async (req, res) => {
  id(req.params.taskId);
  body(req.body, []);
  const task = await mutate(req, true, async (team, session) => {
    const task = await Task.findOne({ _id: req.params.taskId, teamId: team._id }).session(session);
    if (!task) fail(404, 'Không tìm thấy Task.');
    requireDeadline(task);
    if (!task.assigneeId || !team.memberIds.some(member => member.equals(task.assigneeId))) {
      task.assigneeId = team.leaderId;
      task.formerAssigneeLabel = null;
    }
    transition(task, 'reopen');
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

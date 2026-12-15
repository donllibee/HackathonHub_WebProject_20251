const Task = require('../models/Task');
const mutate = require('../utils/teamMutation');
const { taskInput, id, fail } = require('../utils/teamInput');
exports.list = async (req, res) => res.json({ data: await Task.find({ teamId: req.team._id }).sort({ createdAt: 1, _id: 1 }) });
exports.create = async (req, res) => {
  const input = taskInput(req.body);
  const task = await mutate(req, true, async (team, session) => {
    if (!team.memberIds.some(member => member.equals(input.assigneeId))) fail(400, 'Người được giao phải thuộc đội.');
    return (await Task.create([{ ...input, teamId: team._id }], { session }))[0];
  });
  res.status(201).json({ data: task });
};
exports.update = statusOnly => async (req, res) => {
  id(req.params.taskId); const input = taskInput(req.body, true, statusOnly);
  const task = await mutate(req, !statusOnly, async (team, session) => {
    const task = await Task.findOne({ _id: req.params.taskId, teamId: team._id }).session(session);
    if (!task) fail(404, 'Không tìm thấy Task.');
    if (statusOnly && !team.leaderId.equals(req.user._id) && !task.assigneeId.equals(req.user._id)) fail(403, 'Bạn không được giao Task này.');
    if (input.assigneeId && !team.memberIds.some(member => member.equals(input.assigneeId))) fail(400, 'Người được giao phải thuộc đội.');
    Object.assign(task, input); await task.save({ session }); return task;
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

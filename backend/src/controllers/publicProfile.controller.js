const User = require('../models/User');
const Team = require('../models/Team');
const Task = require('../models/Task');
const { id } = require('../utils/teamInput');
const { publicProjection, privacyOf, canView, publicDto } = require('../utils/profilePrivacy');
const unavailable = 'Hồ sơ này không khả dụng hoặc bạn không có quyền xem.';
async function respond(req, res, preview) {
  const targetId = preview ? req.user._id : id(req.params.userId);
  const target = await User.findById(targetId).select(publicProjection).lean();
  if (!target || !require('../utils/onboarding').completed(target)) return res.status(404).json({ message: unavailable });
  // Preview targets the authenticated owner; privacy restricts other viewers.
  if (privacyOf(target).visibility === 'private' && String(targetId) !== String(req.user._id)) return res.status(404).json({ message: unavailable });
  const owner = String(targetId) === String(req.user._id);
  const teams = !preview && !owner ? await Team.find({ memberIds: { $all: [req.user._id, target._id] } }).select('_id name').sort({ _id: 1 }).lean() : [];
  if (!canView(target, req.user._id, teams.length > 0)) return res.status(404).json({ message: unavailable });
  const result = publicDto(target, teams, owner);
  if (privacyOf(target).showActivity && teams.length) {
    const filter = { teamId: { $in: teams.map(team => team._id) }, assigneeId: target._id };
    const [assignedCount, doneCount, tasks] = await Promise.all([
      Task.countDocuments(filter), Task.countDocuments({ ...filter, status: 'done' }),
      Task.find(filter).select('_id teamId title status updatedAt').sort({ updatedAt: -1, _id: -1 }).limit(5).lean(),
    ]);
    result.sharedStatistics = { teamCount: teams.length, assignedCount, doneCount };
    result.sharedActivity = tasks.map(task => ({ _id: String(task._id), title: task.title, status: task.status, updatedAt: task.updatedAt, team: { _id: String(task.teamId), name: teams.find(team => String(team._id) === String(task.teamId)).name } }));
  }
  res.json({ data: result });
}
exports.get = (req, res) => respond(req, res, false);
exports.preview = (req, res) => respond(req, res, true);

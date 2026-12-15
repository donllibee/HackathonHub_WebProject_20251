const Team = require('../models/Team');
const Task = require('../models/Task');
const User = require('../models/User');
const Hackathon = require('../models/Hackathon');
const { body, text, id, fail } = require('../utils/teamInput');
const mutate = require('../utils/teamMutation');
async function summary(team) {
  const result = team.toJSON();
  result.hackathon = await Hackathon.findById(team.hackathonId).select('_id title archived registrationDeadline startDate registrationUrl').lean();
  result.members = await User.find({ _id: { $in: team.memberIds } }).select('_id name email').lean();
  return result;
}
exports.list = async (req, res) => res.json({ data: await Promise.all((await Team.find({ memberIds: req.user._id }).sort({ createdAt: -1, _id: -1 })).map(summary)) });
exports.detail = async (req, res) => res.json({ data: await summary(req.team) });
exports.create = async (req, res) => {
  body(req.body, ['name', 'hackathonId'], ['name', 'hackathonId']);
  const name = text(req.body.name, 100); id(req.body.hackathonId);
  if (!await Hackathon.exists({ _id: req.body.hackathonId, archived: false })) fail(404, 'Không tìm thấy Hackathon.');
  const team = await Team.create({ name, hackathonId: req.body.hackathonId, leaderId: req.user._id, memberIds: [req.user._id] });
  res.status(201).json({ data: await summary(team) });
};
exports.add = async (req, res) => {
  body(req.body, ['email'], ['email']); const email = text(req.body.email, 254).toLowerCase();
  const team = await mutate(req, true, async (team, session) => {
    const user = await User.findOne({ email }).session(session);
    if (!user) fail(404, 'Không tìm thấy tài khoản.');
    if (team.memberIds.some(member => member.equals(user._id))) fail(409, 'Thành viên đã thuộc đội.');
    team.memberIds.push(user._id); await team.save({ session }); return team;
  });
  res.json({ data: await summary(team) });
};
exports.remove = async (req, res) => {
  id(req.params.userId);
  await mutate(req, true, async (team, session) => {
    if (team.leaderId.equals(req.params.userId)) fail(409, 'Không thể xóa Leader.');
    if (!team.memberIds.some(member => member.equals(req.params.userId))) fail(404, 'Không tìm thấy thành viên.');
    if (await Task.exists({ teamId: team._id, assigneeId: req.params.userId }).session(session)) fail(409, 'Hãy giao lại Task trước khi xóa thành viên.');
    team.memberIds = team.memberIds.filter(member => !member.equals(req.params.userId)); await team.save({ session });
  });
  res.json({ data: null });
};

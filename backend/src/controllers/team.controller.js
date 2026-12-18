const Team = require('../models/Team');
const Task = require('../models/Task');
const User = require('../models/User');
const Hackathon = require('../models/Hackathon');
const { body, text, id, fail } = require('../utils/teamInput');
const mutate = require('../utils/teamMutation');
const { publicProjection, teamUserSummary } = require('../utils/profilePrivacy');
async function summaries(teams, viewerId) {
  const [users, hackathons] = await Promise.all([
    User.find({ _id: { $in: teams.flatMap(team => team.memberIds) } }).select(publicProjection).lean(),
    Hackathon.find({ _id: { $in: teams.map(team => team.hackathonId) } }).select('_id title archived registrationDeadline startDate registrationUrl').lean(),
  ]);
  const userMap = new Map(users.map(user => [String(user._id), user]));
  const hackathonMap = new Map(hackathons.map(hackathon => [String(hackathon._id), hackathon]));
  return teams.map(team => {
    const result = team.toJSON();
    result.hackathon = hackathonMap.get(String(team.hackathonId)) || null;
    const viewerIsMember = team.memberIds.some(member => String(member) === String(viewerId));
    result.members = team.memberIds.map(member => userMap.get(String(member))).filter(Boolean).map(user => teamUserSummary(user, viewerId, viewerIsMember));
    return result;
  });
}
async function summary(team, viewerId) { return (await summaries([team], viewerId))[0]; }
exports.list = async (req, res) => res.json({ data: await summaries(await Team.find({ memberIds: req.user._id }).sort({ createdAt: -1, _id: -1 }), req.user._id) });
exports.detail = async (req, res) => res.json({ data: await summary(req.team, req.user._id) });
exports.create = async (req, res) => {
  body(req.body, ['name', 'hackathonId'], ['name', 'hackathonId']);
  const name = text(req.body.name, 100); id(req.body.hackathonId);
  if (!await Hackathon.exists({ _id: req.body.hackathonId, archived: false })) fail(404, 'Không tìm thấy Hackathon.');
  const team = await Team.create({ name, hackathonId: req.body.hackathonId, leaderId: req.user._id, memberIds: [req.user._id] });
  res.status(201).json({ data: await summary(team, req.user._id) });
};
exports.add = async (req, res) => {
  body(req.body, ['email'], ['email']); const email = text(req.body.email, 254).toLowerCase();
  const team = await mutate(req, true, async (team, session) => {
    const user = await User.findOne({ email }).session(session);
    if (!user || !require('../utils/onboarding').completed(user)) fail(404, 'Không tìm thấy tài khoản.');
    if (team.memberIds.some(member => member.equals(user._id))) fail(409, 'Thành viên đã thuộc đội.');
    team.memberIds.push(user._id); await team.save({ session }); return team;
  });
  res.json({ data: await summary(team, req.user._id) });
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

const mongoose = require('mongoose');
const Team = require('../models/Team');
const Task = require('../models/Task');
const User = require('../models/User');
const Hackathon = require('../models/Hackathon');
const { body, text, id, fail } = require('../utils/teamInput');
const mutate = require('../utils/teamMutation');
const { publicProjection, teamUserSummary } = require('../utils/profilePrivacy');
const {
  INVITE_CODE_TTL_MS,
  generateInviteCode,
  hashInviteCode,
  normalizeInviteCode,
} = require('../utils/inviteCode');

async function summaries(teams, viewerId) {
  const [users, hackathons] = await Promise.all([
    User.find({ _id: { $in: teams.flatMap(team => team.memberIds) } }).select(publicProjection).lean(),
    Hackathon.find({ _id: { $in: teams.map(team => team.hackathonId) } }).select('_id title archived registrationDeadline startDate endDate registrationUrl').lean(),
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
exports.getInviteCode = async (req, res) => {
  if (!req.team.leaderId.equals(req.user._id)) fail(403, 'Chỉ Leader được xem trạng thái mã mời.');
  const team = await Team.findById(req.team._id).select('+inviteCodeExpiresAt').lean();
  const expiresAt = team?.inviteCodeExpiresAt && team.inviteCodeExpiresAt > new Date() ? team.inviteCodeExpiresAt : null;
  res.json({ data: { hasActiveCode: Boolean(expiresAt), expiresAt: expiresAt ? expiresAt.toISOString() : null } });
};
exports.createInviteCode = async (req, res) => {
  body(req.body || {}, []);
  const result = await mutate(req, true, async (team, session) => {
    let inviteCode = '';
    let hash = '';
    for (let attempt = 0; attempt < 5; attempt++) {
      inviteCode = generateInviteCode(team.name);
      hash = hashInviteCode(inviteCode);
      const conflict = await Team.exists({ inviteCodeHash: hash, _id: { $ne: team._id } }).session(session);
      if (!conflict) break;
      if (attempt === 4) fail(409, 'Không thể tạo mã mời duy nhất. Hãy thử lại.');
    }
    const expiresAt = new Date(Date.now() + INVITE_CODE_TTL_MS);
    team.inviteCodeHash = hash;
    team.inviteCodeExpiresAt = expiresAt;
    await team.save({ session });
    return { inviteCode, expiresAt: expiresAt.toISOString() };
  });
  res.json({ data: result });
};
exports.revokeInviteCode = async (req, res) => {
  await mutate(req, true, async (team, session) => {
    team.inviteCodeHash = null;
    team.inviteCodeExpiresAt = null;
    await team.save({ session });
  });
  res.json({ data: null });
};
exports.joinByInviteCode = async (req, res) => {
  body(req.body, ['inviteCode'], ['inviteCode']);
  const code = normalizeInviteCode(req.body.inviteCode);
  const hash = hashInviteCode(code);
  const session = await mongoose.startSession();
  let joinedTeam;
  try {
    joinedTeam = await session.withTransaction(async () => {
      const team = await Team.findOne({ inviteCodeHash: hash }).select('+inviteCodeHash +inviteCodeExpiresAt').session(session);
      if (!team) fail(404, 'Mã mời không hợp lệ hoặc không tồn tại.');
      if (!team.inviteCodeExpiresAt || team.inviteCodeExpiresAt <= new Date()) {
        fail(410, 'Mã mời đã hết hạn. Hãy nhờ Trưởng nhóm tạo mã mới.');
      }
      if (team.memberIds.some(member => member.equals(req.user._id))) fail(409, 'Bạn đã thuộc đội này.');
      team.memberIds.push(req.user._id);
      await team.save({ session });
      return team;
    });
  } finally {
    await session.endSession();
  }
  res.json({ data: await summary(joinedTeam, req.user._id) });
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

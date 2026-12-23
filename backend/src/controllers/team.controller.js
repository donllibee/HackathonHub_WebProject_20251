const mongoose = require('mongoose');
const Team = require('../models/Team');
const TeamJoinRequest = require('../models/TeamJoinRequest');
const Task = require('../models/Task');
const User = require('../models/User');
const Hackathon = require('../models/Hackathon');
const Registration = require('../models/Registration');
const { body, text, id, fail } = require('../utils/teamInput');
const mutate = require('../utils/teamMutation');
const { publicProjection, teamUserSummary } = require('../utils/profilePrivacy');
const {
  INVITE_CODE_TTL_MS,
  generateInviteCode,
  hashInviteCode,
  normalizeInviteCode,
} = require('../utils/inviteCode');

function normalizeVisibility(value, fallback = 'private') {
  if (value === undefined) return fallback;
  if (value !== 'private' && value !== 'public') fail(400, 'Loại đội không hợp lệ.');
  return value;
}

async function summaries(teams, viewerId) {
  const [users, hackathons] = await Promise.all([
    User.find({ _id: { $in: teams.flatMap(team => team.memberIds) } }).select(publicProjection).lean(),
    Hackathon.find({ _id: { $in: teams.map(team => team.hackathonId) } }).select('_id title archived registrationDeadline startDate endDate registrationUrl').lean(),
  ]);
  const userMap = new Map(users.map(user => [String(user._id), user]));
  const hackathonMap = new Map(hackathons.map(hackathon => [String(hackathon._id), hackathon]));
  return teams.map(team => {
    const result = team.toJSON();
    result.visibility = team.visibility === 'public' ? 'public' : 'private';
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
  body(req.body, ['name', 'hackathonId', 'visibility'], ['name', 'hackathonId']);
  const name = text(req.body.name, 100);
  id(req.body.hackathonId);
  const visibility = normalizeVisibility(req.body.visibility, 'private');
  if (!await Hackathon.exists({ _id: req.body.hackathonId, archived: false })) fail(404, 'Không tìm thấy Hackathon.');
  if (!await Registration.exists({ userId: req.user._id, hackathonId: req.body.hackathonId, status: { $in: ['saved', 'registered', 'preparing'] } })) {
    fail(403, 'Chỉ được tạo đội ở cuộc thi bạn đã lưu hoặc đã đăng ký.');
  }
  const team = await Team.create({
    name,
    hackathonId: req.body.hackathonId,
    leaderId: req.user._id,
    memberIds: [req.user._id],
    visibility,
  });
  res.status(201).json({ data: await summary(team, req.user._id) });
};

exports.updateVisibility = async (req, res) => {
  body(req.body, ['visibility'], ['visibility']);
  const visibility = normalizeVisibility(req.body.visibility);
  const team = await mutate(req, true, async (team, session) => {
    team.visibility = visibility;
    if (visibility === 'public') {
      team.inviteCodeHash = null;
      team.inviteCodeExpiresAt = null;
    }
    await team.save({ session });
    return team;
  });
  res.json({ data: await summary(team, req.user._id) });
};

exports.listPublicByHackathon = async (req, res) => {
  id(req.params.id);
  const exists = await Hackathon.exists({ _id: req.params.id, archived: false });
  if (!exists) fail(404, 'Không tìm thấy Hackathon.');
  const teams = await Team.find({ hackathonId: req.params.id, visibility: 'public' })
    .select('_id name hackathonId leaderId memberIds visibility createdAt')
    .sort({ createdAt: -1, _id: -1 })
    .lean();

  const leaderIds = teams.map(team => team.leaderId);
  const viewerId = req.user?._id || null;
  const [leaders, viewerRequests, viewerInHackathon] = await Promise.all([
    leaderIds.length ? User.find({ _id: { $in: leaderIds } }).select(publicProjection).lean() : [],
    viewerId && teams.length
      ? TeamJoinRequest.find({ teamId: { $in: teams.map(team => team._id) }, userId: viewerId })
        .sort({ createdAt: -1, _id: -1 })
        .lean()
      : [],
    viewerId
      ? Team.exists({ hackathonId: req.params.id, memberIds: viewerId })
      : null,
  ]);

  const leaderMap = new Map(leaders.map(user => [String(user._id), user]));
  const requestMap = new Map();
  for (const request of viewerRequests) {
    const key = String(request.teamId);
    if (!requestMap.has(key)) requestMap.set(key, request);
  }

  const data = teams.map(team => {
    const leaderUser = leaderMap.get(String(team.leaderId));
    const isMember = Boolean(viewerId && team.memberIds.some(member => String(member) === String(viewerId)));
    const reqInfo = requestMap.get(String(team._id)) || null;
    return {
      _id: String(team._id),
      name: team.name,
      hackathonId: String(team.hackathonId),
      visibility: 'public',
      memberCount: team.memberIds.length,
      leader: leaderUser ? teamUserSummary(leaderUser, viewerId, false) : null,
      isMember,
      hasTeamInHackathon: Boolean(viewerInHackathon),
      myRequestStatus: reqInfo ? reqInfo.status : null,
      myRequestMessage: reqInfo ? reqInfo.message : '',
      createdAt: team.createdAt,
    };
  });

  res.set('Cache-Control', 'no-store');
  res.json({ data });
};

exports.createJoinRequest = async (req, res) => {
  id(req.params.id);
  body(req.body || {}, ['message']);
  const message = 'message' in (req.body || {}) ? text(req.body.message, 500, true) : '';

  const team = await Team.findById(req.params.id).lean();
  if (!team || team.visibility !== 'public') fail(404, 'Không tìm thấy đội công khai.');
  if (team.memberIds.some(member => member.equals(req.user._id))) fail(409, 'Bạn đã thuộc đội này.');
  if (await Team.exists({ hackathonId: team.hackathonId, memberIds: req.user._id })) {
    fail(409, 'Bạn đã thuộc một đội khác trong cuộc thi này.');
  }

  let joinRequest;
  try {
    joinRequest = await TeamJoinRequest.create({
      teamId: team._id,
      userId: req.user._id,
      message,
      status: 'pending',
    });
  } catch (error) {
    if (error.code === 11000) fail(409, 'Bạn đã gửi yêu cầu tham gia đội này rồi.');
    throw error;
  }

  res.status(201).json({
    data: {
      _id: String(joinRequest._id),
      teamId: String(joinRequest.teamId),
      message: joinRequest.message,
      status: joinRequest.status,
      createdAt: joinRequest.createdAt,
    },
  });
};

exports.listJoinRequests = async (req, res) => {
  if (!req.team.leaderId.equals(req.user._id)) fail(403, 'Chỉ Trưởng nhóm được xem yêu cầu tham gia.');
  const requests = await TeamJoinRequest.find({ teamId: req.team._id })
    .sort({ createdAt: -1, _id: -1 })
    .lean();
  const userIds = requests.map(item => item.userId);
  const users = userIds.length ? await User.find({ _id: { $in: userIds } }).select(publicProjection).lean() : [];
  const userMap = new Map(users.map(user => [String(user._id), user]));

  const data = requests.map(item => {
    const user = userMap.get(String(item.userId));
    return {
      _id: String(item._id),
      teamId: String(item.teamId),
      userId: String(item.userId),
      user: user ? teamUserSummary(user, req.user._id, false) : null,
      message: item.message || '',
      status: item.status,
      createdAt: item.createdAt,
      reviewedAt: item.reviewedAt,
    };
  });

  res.json({ data });
};

exports.reviewJoinRequest = async (req, res) => {
  id(req.params.requestId);
  body(req.body, ['decision'], ['decision']);
  const { decision } = req.body;
  if (!['approve', 'reject'].includes(decision)) fail(400, 'Quyết định duyệt không hợp lệ.');

  const result = await mutate(req, true, async (team, session) => {
    const joinRequest = await TeamJoinRequest.findOne({ _id: req.params.requestId, teamId: team._id }).session(session);
    if (!joinRequest) fail(404, 'Không tìm thấy yêu cầu tham gia.');
    if (joinRequest.status !== 'pending') fail(409, 'Yêu cầu này đã được xử lý.');

    joinRequest.reviewedAt = new Date();
    joinRequest.reviewedBy = req.user._id;

    if (decision === 'approve') {
      if (team.memberIds.some(member => member.equals(joinRequest.userId))) {
        fail(409, 'Người dùng đã thuộc đội này.');
      }
      const otherTeam = await Team.exists({
        _id: { $ne: team._id },
        hackathonId: team.hackathonId,
        memberIds: joinRequest.userId,
      }).session(session);
      if (otherTeam) {
        fail(409, 'Người dùng đã thuộc một đội khác trong cuộc thi này.');
      }
      team.memberIds.push(joinRequest.userId);
      await team.save({ session });
      joinRequest.status = 'approved';
      await joinRequest.save({ session });

      const sameHackathonTeamIds = await Team.find({ hackathonId: team.hackathonId, _id: { $ne: team._id } }).distinct('_id').session(session);
      if (sameHackathonTeamIds.length) {
        await TeamJoinRequest.updateMany(
          { teamId: { $in: sameHackathonTeamIds }, userId: joinRequest.userId, status: 'pending' },
          { $set: { status: 'rejected', reviewedAt: new Date(), reviewedBy: req.user._id } },
          { session }
        );
      }
    } else {
      joinRequest.status = 'rejected';
      await joinRequest.save({ session });
    }

    return {
      _id: String(joinRequest._id),
      teamId: String(joinRequest.teamId),
      userId: String(joinRequest.userId),
      status: joinRequest.status,
      reviewedAt: joinRequest.reviewedAt,
    };
  });

  res.json({ data: result });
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
    if (team.visibility === 'public') {
      fail(409, 'Đội công khai dùng yêu cầu tham gia, không dùng mã mời.');
    }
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
      if (team.visibility === 'public') fail(409, 'Đội công khai không dùng mã mời. Hãy gửi yêu cầu tham gia từ trang Hackathon.');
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

const FORMER_ASSIGNEE_LABEL = 'someone we used to know';

async function detachMemberAndTasks(team, departedUserId, rawReassignTo, session) {
  let targetId = team.leaderId;
  if (rawReassignTo !== undefined && rawReassignTo !== null && rawReassignTo !== '') {
    id(rawReassignTo);
    if (String(rawReassignTo) === String(departedUserId)) {
      fail(400, 'Không thể bàn giao công việc cho người rời nhóm.');
    }
    if (!team.memberIds.some(member => member.equals(rawReassignTo))) {
      fail(400, 'Người nhận bàn giao phải là thành viên hiện tại của đội.');
    }
    targetId = rawReassignTo;
  }

  await Task.updateMany(
    { teamId: team._id, assigneeId: departedUserId, status: { $ne: 'done' } },
    {
      $set: {
        assigneeId: targetId,
        formerAssigneeLabel: null,
        status: 'todo',
        submittedAt: null,
        reviewedAt: null,
        lastReviewDecision: null,
        reviewComment: '',
      },
    },
    { session }
  );

  await Task.updateMany(
    { teamId: team._id, assigneeId: departedUserId, status: 'done' },
    {
      $set: {
        assigneeId: null,
        formerAssigneeLabel: FORMER_ASSIGNEE_LABEL,
      },
    },
    { session }
  );

  team.memberIds = team.memberIds.filter(member => !member.equals(departedUserId));
  await team.save({ session });
}

exports.leave = async (req, res) => {
  body(req.body || {}, ['reassignTo']);
  await mutate(req, false, async (team, session) => {
    if (team.leaderId.equals(req.user._id)) fail(409, 'Trưởng nhóm không thể rời khỏi đội.');
    await detachMemberAndTasks(team, req.user._id, req.body?.reassignTo, session);
  });
  res.json({ data: null });
};

exports.remove = async (req, res) => {
  id(req.params.userId);
  body(req.body || {}, ['reassignTo']);
  await mutate(req, true, async (team, session) => {
    if (team.leaderId.equals(req.params.userId)) fail(409, 'Không thể xóa Leader.');
    if (!team.memberIds.some(member => member.equals(req.params.userId))) fail(404, 'Không tìm thấy thành viên.');
    await detachMemberAndTasks(team, req.params.userId, req.body?.reassignTo, session);
  });
  res.json({ data: null });
};

exports.destroy = async (req, res) => {
  body(req.body || {}, []);
  await mutate(req, true, async (team, session) => {
    await Task.deleteMany({ teamId: team._id }, { session });
    await TeamJoinRequest.deleteMany({ teamId: team._id }, { session });
    await Team.deleteOne({ _id: team._id }, { session });
  });
  res.json({ data: null });
};

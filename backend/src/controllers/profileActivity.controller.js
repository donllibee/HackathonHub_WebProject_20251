const Registration = require('../models/Registration');
const Team = require('../models/Team');
const Task = require('../models/Task');
const { parseActivityQuery, pageResult, activityDto } = require('../utils/profileActivity');
exports.get = async (req, res) => {
  const { kind, limit, after } = parseActivityQuery(req.query);
  const owner = req.user._id;
  let query; let teamMap;
  if (kind === 'tasks') {
    const teams = await Team.find({ memberIds: owner }).select('_id name').lean();
    teamMap = new Map(teams.map(team => [String(team._id), team]));
    query = Task.find({ assigneeId: owner, teamId: { $in: teams.map(team => team._id) }, ...after }).select('_id title status updatedAt teamId');
  } else if (kind === 'registrations') {
    query = Registration.find({ userId: owner, ...after }).select('_id status createdAt updatedAt hackathonId').populate('hackathonId', '_id title archived');
  } else {
    query = Team.find({ memberIds: owner, ...after }).select('_id name leaderId createdAt updatedAt hackathonId').populate('hackathonId', '_id title archived');
  }
  const records = await query.sort({ updatedAt: -1, _id: -1 }).limit(limit + 1).lean();
  res.json({ data: pageResult(records, kind, limit, record => activityDto(record, kind, owner, teamMap)) });
};

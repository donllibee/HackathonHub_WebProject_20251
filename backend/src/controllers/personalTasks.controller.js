const Task = require('../models/Task');
const Team = require('../models/Team');
const Hackathon = require('../models/Hackathon');
const parseQuery = require('../utils/personalTaskQuery');

exports.list = async (req, res) => {
  const query = parseQuery(req.query);
  const now = new Date();
  const teams = await Team.find({ memberIds: req.user._id }).select('_id name hackathonId').sort({ name: 1, _id: 1 }).lean();
  const hackathons = teams.length ? await Hackathon.find({ _id: { $in: teams.map(team => team.hackathonId) } }).select('_id title archived').lean() : [];
  const hackathonMap = new Map(hackathons.map(item => [String(item._id), item]));
  const teamMap = new Map(teams.map(team => [String(team._id), team]));
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.teamId) filter.teamId = { $in: teams.filter(team => String(team._id) === query.teamId).map(team => team._id) };
  const overdueFilter = { status: { $ne: 'done' }, dueDate: { $type: 'date', $lt: now } };
  const conditions = [];
  if (query.deadline === 'overdue' || query.deadline === 'due_soon') {
    conditions.push(query.deadline === 'overdue' ? overdueFilter : {
      status: { $ne: 'done' },
      dueDate: { $type: 'date', $gte: now, $lte: new Date(now.getTime() + 72 * 60 * 60 * 1000) },
    });
  }
  if (query.dueFrom || query.dueTo) {
    const bounds = { $type: 'date' };
    if (query.dueFrom) bounds.$gte = query.dueFrom;
    if (query.dueTo) bounds.$lt = query.dueTo;
    conditions.push({ dueDate: bounds });
  }
  if (conditions.length) filter.$and = conditions;
  if (query.q) {
    const regex = new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const contextTeams = teams.filter(team => regex.test(team.name || '') || regex.test(hackathonMap.get(String(team.hackathonId))?.title || ''));
    filter.$or = [{ title: regex }, { teamId: { $in: contextTeams.map(team => team._id) } }];
  }
  // Computed sort keys are projected away before building the public DTO.
  const validDeadline = { $eq: [{ $type: '$dueDate' }, 'date'] };
  const sortFields = {
    deadlineMissing: { $cond: [validDeadline, 0, 1] },
    deadlineValue: { $cond: [validDeadline, '$dueDate', null] },
  };
  let order;
  if (query.sort === 'priority') {
    sortFields.deadlineGroup = { $switch: { branches: [
      { case: { $eq: ['$status', 'done'] }, then: 3 },
      { case: { $not: [validDeadline] }, then: 2 },
      { case: { $lt: ['$dueDate', now] }, then: 0 },
    ], default: 1 } };
    sortFields.activeDeadline = { $cond: [{ $and: [validDeadline, { $ne: ['$status', 'done'] }] }, '$dueDate', null] };
    sortFields.recentUpdate = { $cond: [{ $or: [{ $not: [validDeadline] }, { $eq: ['$status', 'done'] }] }, '$updatedAt', null] };
    order = { deadlineGroup: 1, activeDeadline: 1, recentUpdate: -1, _id: 1 };
  } else if (query.sort === 'updated_desc') {
    order = { updatedAt: -1, _id: 1 };
  } else {
    order = { deadlineMissing: 1, deadlineValue: query.sort === 'due_desc' ? -1 : 1, _id: 1 };
  }
  const [result] = await Task.aggregate([
    { $match: { assigneeId: req.user._id, teamId: { $in: teams.map(team => team._id) } } },
    { $facet: {
      overdue: [{ $match: overdueFilter }, { $count: 'count' }],
      summary: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
      total: [{ $match: filter }, { $count: 'count' }],
      items: [
        { $match: filter }, { $addFields: sortFields }, { $sort: order }, { $skip: (query.page - 1) * query.limit }, { $limit: query.limit },
        { $project: { _id: 1, teamId: 1, assigneeId: 1, title: 1, description: 1, status: 1, dueDate: 1, submittedAt: 1, reviewedAt: 1, lastReviewDecision: 1, reviewComment: 1, createdAt: 1, updatedAt: 1 } },
      ],
    } },
  ]);
  const summary = { total: 0, todo: 0, in_progress: 0, in_review: 0, done: 0, completionRate: 0 };
  for (const group of result.summary) {
    summary.total += group.count;
    if (Object.hasOwn(summary, group._id) && group._id !== 'total' && group._id !== 'completionRate') summary[group._id] = group.count;
  }
  summary.overdue = result.overdue[0]?.count || 0;
  summary.completionRate = summary.total ? Math.round(summary.done / summary.total * 100) : 0;
  const items = result.items.map(task => {
    const team = teamMap.get(String(task.teamId));
    const hackathon = hackathonMap.get(String(team.hackathonId));
    return { ...task, team: { _id: team._id, name: team.name, hackathon: hackathon ? { _id: hackathon._id, title: hackathon.title, archived: hackathon.archived } : null } };
  });
  res.json({ data: { items, total: result.total[0]?.count || 0, page: query.page, limit: query.limit, summary, teams: teams.map(team => ({ _id: team._id, name: team.name })), asOf: now.toISOString() } });
};

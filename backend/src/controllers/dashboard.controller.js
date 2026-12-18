const Registration = require('../models/Registration');
const Team = require('../models/Team');
const Task = require('../models/Task');
exports.get = async (req, res) => {
  const now = new Date();
  const owner = req.user._id;
  const [teams, savedCount, registeredCount, ledTeamCount, hackathonDeadlines] = await Promise.all([
    Team.find({ memberIds: req.user._id }).select('_id name').lean(),
    Registration.countDocuments({ userId: owner }),
    Registration.countDocuments({ userId: owner, status: 'registered' }),
    Team.countDocuments({ memberIds: owner, leaderId: owner }),
    Registration.aggregate([
      { $match: { userId: owner, status: { $ne: 'registered' } } },
      { $lookup: { from: 'hackathons', localField: 'hackathonId', foreignField: '_id', as: 'hackathon' } },
      { $unwind: '$hackathon' },
      { $match: { 'hackathon.archived': false, 'hackathon.registrationDeadline': { $gte: now } } },
      { $project: { _id: '$hackathon._id', title: '$hackathon.title', dueDate: '$hackathon.registrationDeadline', type: { $literal: 'hackathon' } } },
      { $sort: { dueDate: 1, _id: 1 } }, { $limit: 5 },
    ]),
  ]);
  const scope = { assigneeId: owner, teamId: { $in: teams.map(t => t._id) } };
  const [assignedCount, doneCount, taskDeadlines, recent] = await Promise.all([
    Task.countDocuments(scope), Task.countDocuments({ ...scope, status: 'done' }),
    Task.find({ ...scope, status: { $ne: 'done' } }).select('_id teamId title dueDate').sort({ dueDate: 1, _id: 1 }).limit(5).lean(),
    Task.find(scope).select('_id teamId title status dueDate updatedAt').sort({ updatedAt: -1, _id: 1 }).limit(5).lean(),
  ]);
  const teamMap = new Map(teams.map(team => [String(team._id), team]));
  const taskRecords = recent.map(task => ({ ...task, team: teamMap.get(String(task.teamId)) }));
  const deadlines = [...hackathonDeadlines, ...taskDeadlines.map(t => ({ type: 'task', _id: t._id, title: t.title, dueDate: t.dueDate, teamId: t.teamId }))];
  const tie = (a, b) => String(a._id).localeCompare(String(b._id));
  deadlines.sort((a, b) => a.dueDate - b.dueDate || a.type.localeCompare(b.type) || tie(a, b));
  res.set('Cache-Control', 'no-store');
  res.json({ data: { savedCount, registeredCount, assignedCount, doneCount, teamCount: teams.length, ledTeamCount, completionRate: assignedCount ? Math.round(doneCount / assignedCount * 100) : 0, upcomingDeadlines: deadlines.slice(0, 5), recentTasks: taskRecords } });
};

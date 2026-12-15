const Registration = require('../models/Registration');
const Team = require('../models/Team');
const Task = require('../models/Task');
exports.get = async (req, res) => {
  const now = new Date();
  const [registrations, teams] = await Promise.all([
    Registration.find({ userId: req.user._id }).populate('hackathonId', '_id title archived registrationDeadline').lean(),
    Team.find({ memberIds: req.user._id }).select('_id name').lean(),
  ]);
  const tasks = await Task.find({ assigneeId: req.user._id, teamId: { $in: teams.map(t => t._id) } }).select('_id teamId title status dueDate updatedAt').lean();
  const taskRecords = tasks.map(task => ({ ...task, team: teams.find(team => team._id.equals(task.teamId)) }));
  const deadlines = registrations.filter(r => r.status !== 'registered' && r.hackathonId && !r.hackathonId.archived && r.hackathonId.registrationDeadline >= now).map(r => ({ type: 'hackathon', _id: r.hackathonId._id, title: r.hackathonId.title, dueDate: r.hackathonId.registrationDeadline }));
  deadlines.push(...taskRecords.filter(t => t.status !== 'done').map(t => ({ type: 'task', _id: t._id, title: t.title, dueDate: t.dueDate, teamId: t.teamId })));
  const tie = (a, b) => String(a._id).localeCompare(String(b._id));
  deadlines.sort((a, b) => a.dueDate - b.dueDate || a.type.localeCompare(b.type) || tie(a, b));
  taskRecords.sort((a, b) => b.updatedAt - a.updatedAt || tie(a, b));
  res.set('Cache-Control', 'no-store');
  res.json({ data: { savedCount: registrations.length, registeredCount: registrations.filter(r => r.status === 'registered').length, assignedCount: tasks.length, doneCount: tasks.filter(t => t.status === 'done').length, upcomingDeadlines: deadlines.slice(0, 5), recentTasks: taskRecords.slice(0, 5) } });
};
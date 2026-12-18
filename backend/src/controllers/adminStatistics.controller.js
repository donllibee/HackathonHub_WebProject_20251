const User = require('../models/User');
const Hackathon = require('../models/Hackathon');
const Team = require('../models/Team');
const Registration = require('../models/Registration');
const Task = require('../models/Task');

exports.get = async (req, res) => {
  const [userCount, hackathonCount, visibleHackathonCount, archivedHackathonCount, teamCount, registrationRecordCount, taskCount] = await Promise.all([
    User.countDocuments({}),
    Hackathon.countDocuments({}),
    Hackathon.countDocuments({ archived: false }),
    Hackathon.countDocuments({ archived: true }),
    Team.countDocuments({}),
    Registration.countDocuments({}),
    Task.countDocuments({}),
  ]);
  res.json({ data: { userCount, hackathonCount, visibleHackathonCount, archivedHackathonCount, teamCount, registrationRecordCount, taskCount } });
};

const mongoose = require('mongoose');
const Team = require('../models/Team');
const { fail } = require('./teamInput');
// Touch the team in every member/task transaction so conflicting writes retry
// and recheck current membership before making changes.
module.exports = async function teamMutation(req, leaderOnly, action) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      const team = await Team.findOneAndUpdate({ _id: req.params.id, memberIds: req.user._id }, { $inc: { __v: 1 } }, { returnDocument: 'after', session });
      if (!team) fail(404, 'Không tìm thấy đội.');
      if (leaderOnly && !team.leaderId.equals(req.user._id)) fail(403, 'Chỉ Leader được thực hiện thao tác này.');
      return action(team, session);
    });
  } finally { await session.endSession(); }
};

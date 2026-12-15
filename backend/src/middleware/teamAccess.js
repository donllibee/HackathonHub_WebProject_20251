const mongoose = require('mongoose');
const Team = require('../models/Team');
module.exports = async (req, res, next) => {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) return res.status(400).json({ message: 'ID không hợp lệ.' });
  req.team = await Team.findOne({ _id: req.params.id, memberIds: req.user._id });
  if (!req.team) return res.status(404).json({ message: 'Không tìm thấy đội.' });
  next();
};

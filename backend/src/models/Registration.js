const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hackathonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hackathon', required: true },
  status: { type: String, enum: ['saved', 'preparing', 'registered'], required: true, default: 'saved' },
}, { timestamps: true, versionKey: false });
schema.index({ userId: 1, hackathonId: 1 }, { unique: true });
module.exports = mongoose.model('Registration', schema);
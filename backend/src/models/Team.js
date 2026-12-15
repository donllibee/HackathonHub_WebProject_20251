const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, trim: true, required: true, maxlength: 100 },
  hackathonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hackathon', required: true },
  leaderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  memberIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });
schema.index({ hackathonId: 1, memberIds: 1 }, { unique: true });
schema.set('toJSON', { transform(doc, ret) { delete ret.__v; } });
module.exports = mongoose.model('Team', schema);

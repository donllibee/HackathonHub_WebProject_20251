const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, trim: true, required: true, maxlength: 100 },
  hackathonId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hackathon', required: true },
  leaderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  memberIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  visibility: { type: String, enum: ['private', 'public'], default: 'private' },
  inviteCodeHash: { type: String, default: null, select: false },
  inviteCodeExpiresAt: { type: Date, default: null, select: false },
}, { timestamps: true });
schema.index({ hackathonId: 1, memberIds: 1 }, { unique: true });
schema.index({ hackathonId: 1, visibility: 1 });
schema.index({ inviteCodeHash: 1 }, { unique: true, partialFilterExpression: { inviteCodeHash: { $type: 'string' } } });
schema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
    delete ret.inviteCodeHash;
    delete ret.inviteCodeExpiresAt;
  },
});
module.exports = mongoose.model('Team', schema);

const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  message: { type: String, trim: true, default: '', maxlength: 500 },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  reviewedAt: { type: Date, default: null },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
}, { timestamps: true });

schema.index(
  { teamId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);
schema.set('toJSON', {
  transform(doc, ret) {
    delete ret.__v;
  },
});

module.exports = mongoose.model('TeamJoinRequest', schema);

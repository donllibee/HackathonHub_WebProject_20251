const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
  title: { type: String, trim: true, required: true, maxlength: 200 },
  description: { type: String, default: '', maxlength: 10000 },
  assigneeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  formerAssigneeLabel: { type: String, default: null, maxlength: 100 },
  dueDate: { type: Date, required: true },
  status: { type: String, enum: ['todo', 'in_progress', 'in_review', 'done'], default: 'todo' },
  submittedAt: { type: Date, default: null },
  reviewedAt: { type: Date, default: null },
  lastReviewDecision: { type: String, enum: ['approved', 'rejected', null], default: null },
  reviewComment: { type: String, default: '', maxlength: 2000 },
}, { timestamps: true });
schema.set('toJSON', { transform(doc, ret) { delete ret.__v; } });
module.exports = mongoose.model('Task', schema);

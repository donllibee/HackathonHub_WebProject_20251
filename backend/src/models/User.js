const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254, unique: true },
  passwordHash: { type: String, required: true, select: false },
  authVersion: { type: Number, default: 0 },
  loginFailedAttempts: { type: Number, default: 0, select: false },
  loginLockedUntil: { type: Date, select: false },
  loginLockEventId: { type: String, select: false },
  loginRecoveryAcceptedEventId: { type: String, select: false },
  loginAlertAttemptedAt: { type: Date, select: false },
  loginStateVersion: { type: Number, default: 0, select: false },
  passwordResetTokenHash: { type: String, select: false },
  passwordResetExpiresAt: { type: Date, select: false },
  passwordResetRequestedAt: { type: Date, select: false },
  role: { type: String, enum: ['user', 'admin'], default: 'user', required: true },
}, { timestamps: true });
schema.set('toJSON', { transform(doc, ret) {
  for (const key of ['passwordHash', 'authVersion', 'passwordResetTokenHash', 'passwordResetExpiresAt', 'passwordResetRequestedAt']) delete ret[key];
  for (const key of ['loginFailedAttempts', 'loginLockedUntil', 'loginLockEventId', 'loginAlertAttemptedAt', 'loginStateVersion']) delete ret[key];
  delete ret.loginRecoveryAcceptedEventId;
  return ret;
} });
module.exports = mongoose.model('User', schema);

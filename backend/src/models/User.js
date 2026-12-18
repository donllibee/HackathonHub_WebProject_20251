const mongoose = require('mongoose');
const { colors, roles, experiences, availabilities, limits, socials } = require('../utils/profile');
const socialSchema = new mongoose.Schema(Object.fromEntries(socials.map(key => [key, { type: String, default: '', maxlength: 2048 }])), { _id: false });
const profileSchema = new mongoose.Schema({
  ...Object.fromEntries(Object.entries(limits).map(([key, maxlength]) => [key, { type: String, default: '', maxlength, trim: true }])),
  avatarColor: { type: String, enum: colors, default: 'indigo' },
  preferredRole: { type: String, enum: roles, default: '' },
  experienceLevel: { type: String, enum: experiences, default: '' },
  availability: { type: String, enum: availabilities, default: '' },
  skills: { type: [{ type: String, maxlength: 40 }], default: [], validate: value => value.length <= 20 },
  socialLinks: { type: socialSchema, default: () => ({}) },
}, { _id: false });
const privacySchema = new mongoose.Schema({
  visibility: { type: String, enum: ['members', 'team_members', 'private'], default: 'team_members' },
  showEmail: { type: Boolean, default: false }, showSocialLinks: { type: Boolean, default: false }, showActivity: { type: Boolean, default: false },
}, { _id: false });
const pendingEmailSchema = new mongoose.Schema({
  newEmail: String, originalEmail: String, tokenHash: String, authVersionAtRequest: Number, requestedAt: Date, expiresAt: Date,
}, { _id: false });
const schema = new mongoose.Schema({
  emailChangePending: { type: pendingEmailSchema, default: undefined, select: false },
  emailChangeRequestedAt: { type: Date, select: false },
  profile: { type: profileSchema, default: () => ({}) },
  privacy: { type: privacySchema, default: () => ({}) },
  onboardingCompleted: { type: Boolean, default: undefined },
  profileRevision: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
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
schema.index({ 'emailChangePending.tokenHash': 1 }, { unique: true, sparse: true });
schema.set('toJSON', { transform(doc, ret) {
  for (const key of ['passwordHash', 'authVersion', 'passwordResetTokenHash', 'passwordResetExpiresAt', 'passwordResetRequestedAt']) delete ret[key];
  for (const key of ['loginFailedAttempts', 'loginLockedUntil', 'loginLockEventId', 'loginAlertAttemptedAt', 'loginStateVersion']) delete ret[key];
  delete ret.loginRecoveryAcceptedEventId;
  delete ret.emailChangePending; delete ret.emailChangeRequestedAt;
  return ret;
} });
module.exports = mongoose.model('User', schema);

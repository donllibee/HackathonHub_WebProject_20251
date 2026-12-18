const { createHash } = require('node:crypto');
const revision = (field, value) => value === 0 ? { $or: [{ [field]: 0 }, { [field]: { $exists: false } }] } : { [field]: value };
const resetUnset = { passwordResetTokenHash: '', passwordResetExpiresAt: '', passwordResetRequestedAt: '' };
const pendingUnset = { emailChangePending: '' };
const lockUnset = { loginLockedUntil: '', loginLockEventId: '', loginRecoveryAcceptedEventId: '' };
const digest = token => createHash('sha256').update(token).digest('hex');
const tokenValid = token => typeof token === 'string' && /^[a-f0-9]{64}$/.test(token);
function securityFilter(user, withLoginState = false) {
  return { _id: user._id, $and: [revision('authVersion', user.authVersion || 0), ...(withLoginState ? [revision('loginStateVersion', user.loginStateVersion || 0)] : [])] };
}
module.exports = { revision, resetUnset, pendingUnset, lockUnset, digest, tokenValid, securityFilter };

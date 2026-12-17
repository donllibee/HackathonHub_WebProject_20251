const bcrypt = require('bcrypt');
const { randomBytes, randomUUID } = require('node:crypto');
const User = require('../models/User');
const { requestRecovery } = require('./passwordRecovery');
let dummyHash;
function prepareDummyHash() {
  if (!dummyHash) dummyHash = bcrypt.hash(randomBytes(32).toString('hex'), 12);
  return dummyHash;
}
const securityFields = '+passwordHash +loginFailedAttempts +loginLockedUntil +loginLockEventId +loginAlertAttemptedAt +loginStateVersion +loginRecoveryAcceptedEventId';
function revision(field, value) {
  return value === 0 ? { $or: [{ [field]: 0 }, { [field]: { $exists: false } }] } : { [field]: value };
}
async function passwordLogin(input, config, emailConfig) {
  let user = await User.findOne({ email: input.email }).select(securityFields);
  const initialHash = user?.passwordHash;
  const initialVersion = user?.authVersion || 0;
  const matches = await bcrypt.compare(input.password, initialHash || await prepareDummyHash());
  if (!user) return null;
  // Bounded optimistic retries; every write is conditional on the state we read.
  for (let retry = 0; retry < 8; retry++) {
    const now = new Date();
    if (!user || user.passwordHash !== initialHash || (user.authVersion || 0) !== initialVersion) return null;
    if (user.loginLockedUntil && user.loginLockedUntil > now) return { locked: true, recoveryAccepted: Boolean(user.loginLockEventId && user.loginRecoveryAcceptedEventId === user.loginLockEventId) };
    const expired = user.loginLockedUntil && user.loginLockedUntil <= now;
    const failures = matches ? 0 : (expired ? 0 : user.loginFailedAttempts || 0) + 1;
    const locking = !matches && failures >= config.failures;
    const claimAlert = locking && (!user.loginAlertAttemptedAt || now - user.loginAlertAttemptedAt >= config.alertMinutes * 60000);
    const set = { loginFailedAttempts: failures };
    const unset = {};
    if (locking) {
      set.loginLockedUntil = new Date(+now + config.lockMinutes * 60000);
      set.loginLockEventId = randomUUID();
      if (claimAlert) set.loginAlertAttemptedAt = now;
    } else { unset.loginLockedUntil = ''; unset.loginLockEventId = ''; }
    const query = { _id: user._id, passwordHash: initialHash, $and: [revision('authVersion', initialVersion), revision('loginStateVersion', user.loginStateVersion || 0)] };
    const update = { $set: set, $inc: { loginStateVersion: 1 } };
    if (Object.keys(unset).length) update.$unset = unset;
    const updated = await User.findOneAndUpdate(query, update, { returnDocument: 'after' });
    if (updated) {
      if (locking) {
        let accepted = false;
        if (claimAlert) {
          try { accepted = await requestRecovery(updated.email, emailConfig, { automaticEvent: set.loginLockEventId }); }
          catch { console.warn('Automatic recovery unavailable.'); }
        }
        return { locked: true, recoveryAccepted: accepted };
      }
      return matches ? updated : null;
    }
    user = await User.findById(user._id).select(securityFields);
  }
  return null;
}
module.exports = { passwordLogin, prepareDummyHash };

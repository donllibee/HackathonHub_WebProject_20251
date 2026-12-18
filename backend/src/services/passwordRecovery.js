const { randomBytes, createHash } = require('node:crypto');
const User = require('../models/User');
const { consume } = require('../middleware/recoveryRate');
const { sendEmail, resetEmail } = require('./email');
async function requestRecovery(email, config, { automaticEvent } = {}) {
  if (!config) return false;
  const quota = await consume(config, 'recovery-email', email, 3600, config.emailMax);
  if (!quota.allowed) return false;
  const cooldown = await consume(config, 'recovery-cooldown', email, config.cooldown, 1);
  if (!cooldown.allowed) return false;
  const user = await User.findOne({ email }).select('+passwordResetTokenHash +passwordResetExpiresAt +passwordResetRequestedAt');
  if (!user) return false;
  const now = new Date();
  // Automatic recovery must not invalidate an existing usable link.
  if (automaticEvent && user.passwordResetTokenHash && user.passwordResetExpiresAt > now) return false;
  const token = randomBytes(32).toString('hex');
  const hash = createHash('sha256').update(token).digest('hex');
  const version = user.authVersion || 0;
  const conditions = [version === 0 ? { $or: [{ authVersion: 0 }, { authVersion: { $exists: false } }] } : { authVersion: version },
    { $or: [{ passwordResetRequestedAt: { $exists: false } }, { passwordResetRequestedAt: { $lte: new Date(now - config.cooldown * 1000) } }] }];
  if (automaticEvent) conditions.push({ loginLockEventId: automaticEvent }, { $or: [{ passwordResetExpiresAt: { $exists: false } }, { passwordResetExpiresAt: { $lte: now } }] });
  const claimed = await User.findOneAndUpdate({ _id: user._id, email, $and: conditions }, { $set: { passwordResetTokenHash: hash, passwordResetExpiresAt: new Date(+now + config.ttl * 60000), passwordResetRequestedAt: now } });
  if (!claimed) return false;
  try { await sendEmail(config, resetEmail(config, email, token)); }
  catch {
    console.warn('Password recovery email delivery failed.');
    const set = {}; const unset = {};
    for (const key of ['passwordResetTokenHash', 'passwordResetExpiresAt']) {
      if (user[key] !== undefined) set[key] = user[key]; else unset[key] = '';
    }
    const update = {};
    if (Object.keys(set).length) update.$set = set;
    if (Object.keys(unset).length) update.$unset = unset;
    await User.updateOne({ _id: user._id, email, passwordResetTokenHash: hash, $and: [conditions[0]] }, update);
    return false;
  }
  if (automaticEvent) await User.updateOne({ _id: user._id, loginLockEventId: automaticEvent, passwordResetTokenHash: hash }, { $set: { loginRecoveryAcceptedEventId: automaticEvent } });
  return true;
}
module.exports = { requestRecovery };

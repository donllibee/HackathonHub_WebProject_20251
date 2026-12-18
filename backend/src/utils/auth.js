const jwt = require('jsonwebtoken');
function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || Buffer.byteLength(value) < 32) throw new Error('JWT_SECRET needs at least 32 bytes');
  return value;
}
function publicUser(user) { return { _id: String(user._id), name: user.name, email: user.email, role: user.role, onboardingCompleted: require('./onboarding').completed(user) }; }
function tokenFor(user) { return jwt.sign({ userId: String(user._id), authVersion: user.authVersion || 0 }, secret(), { algorithm: 'HS256', expiresIn: '2h' }); }
module.exports = { secret, publicUser, tokenFor };

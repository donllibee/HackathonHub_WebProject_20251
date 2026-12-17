function integer(env, key, fallback, max) {
  const value = Number(env[key] || fallback);
  if (!Number.isInteger(value) || value < 1 || value > max) throw new Error(`Invalid ${key}`);
  return value;
}
function readSecurity(env = process.env) {
  if (Buffer.byteLength(env.AUTH_RATE_KEY_SECRET || '') < 32) throw new Error('AUTH_RATE_KEY_SECRET needs at least 32 bytes');
  // No production topology evidence yet: fail configuration rather than trusting headers.
  if (env.AUTH_TRUST_PROXY && env.AUTH_TRUST_PROXY !== 'false') throw new Error('AUTH_TRUST_PROXY must remain false until proxy verification');
  return {
    keySecret: env.AUTH_RATE_KEY_SECRET, trustProxy: false,
    window: integer(env, 'AUTH_RATE_WINDOW_MINUTES', 15, 60),
    loginMax: integer(env, 'AUTH_LOGIN_IP_MAX', 30, 1000),
    forgotMax: integer(env, 'AUTH_FORGOT_IP_MAX', 5, 100),
    resetMax: integer(env, 'AUTH_RESET_IP_MAX', 10, 100),
    failures: integer(env, 'AUTH_LOGIN_MAX_FAILURES', 5, 20),
    lockMinutes: integer(env, 'AUTH_LOGIN_LOCK_MINUTES', 5, 60),
    alertMinutes: integer(env, 'AUTH_ALERT_COOLDOWN_MINUTES', 30, 1440),
  };
}
module.exports = { readSecurity, integer };

function readRecovery(env = process.env) {
  if (!['true', 'false', undefined, ''].includes(env.PASSWORD_RECOVERY_ENABLED)) throw new Error('Invalid recovery configuration');
  if (env.PASSWORD_RECOVERY_ENABLED !== 'true') return null;
  const { integer, readSecurity } = require('./authSecurity');
  const security = readSecurity(env);
  const number = (key, fallback, max) => integer(env, key, fallback, max);
  return {
    ...require('./email')(env, 'PASSWORD_RESET_ORIGIN', 'PASSWORD_RESET_TTL_MINUTES'), keySecret: env.AUTH_RATE_KEY_SECRET,
    cooldown: number('PASSWORD_RESET_COOLDOWN_SECONDS', 60, 3600),
    emailMax: number('PASSWORD_RESET_EMAIL_MAX_PER_HOUR', 3, 20),
    timeout: number('EMAIL_TIMEOUT_MS', 5000, 7000),
    window: security.window,
    forgotMax: security.forgotMax, resetMax: security.resetMax,
  };
}
module.exports = readRecovery;

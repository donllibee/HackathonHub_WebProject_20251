function readRecovery(env = process.env) {
  if (!['true', 'false', undefined, ''].includes(env.PASSWORD_RECOVERY_ENABLED)) throw new Error('Invalid recovery configuration');
  if (env.PASSWORD_RECOVERY_ENABLED !== 'true') return null;
  const { integer, readSecurity } = require('./authSecurity');
  const security = readSecurity(env);
  const number = (key, fallback, max) => integer(env, key, fallback, max);
  const origin = new URL(env.PASSWORD_RESET_ORIGIN);
  if (origin.origin !== env.PASSWORD_RESET_ORIGIN || !['https:', 'http:'].includes(origin.protocol)
    || (origin.protocol !== 'https:' && (env.NODE_ENV === 'production' || !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)))) throw new Error('Invalid recovery origin');
  if (!env.BREVO_API_KEY?.trim() || !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(env.EMAIL_FROM_ADDRESS || '') || !env.EMAIL_FROM_NAME?.trim() || env.EMAIL_FROM_NAME.length > 100 || /[\r\n]/.test(env.EMAIL_FROM_NAME) || Buffer.byteLength(env.AUTH_RATE_KEY_SECRET || '') < 32) throw new Error('Missing recovery configuration');
  return {
    apiKey: env.BREVO_API_KEY, from: { name: env.EMAIL_FROM_NAME.trim(), email: env.EMAIL_FROM_ADDRESS }, origin: origin.origin, keySecret: env.AUTH_RATE_KEY_SECRET,
    ttl: number('PASSWORD_RESET_TTL_MINUTES', 15, 15),
    cooldown: number('PASSWORD_RESET_COOLDOWN_SECONDS', 60, 3600),
    emailMax: number('PASSWORD_RESET_EMAIL_MAX_PER_HOUR', 3, 20),
    timeout: number('EMAIL_TIMEOUT_MS', 5000, 7000),
    window: security.window,
    forgotMax: security.forgotMax, resetMax: security.resetMax,
  };
}
module.exports = readRecovery;

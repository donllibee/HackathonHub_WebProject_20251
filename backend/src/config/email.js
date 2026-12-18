const { integer } = require('./authSecurity');
module.exports = function readEmail(env, originKey, ttlKey) {
  const origin = new URL(env[originKey]);
  if (origin.origin !== env[originKey] || !['https:', 'http:'].includes(origin.protocol)
    || (origin.protocol !== 'https:' && (env.NODE_ENV === 'production' || !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)))) throw new Error('Invalid email origin');
  if (!env.BREVO_API_KEY?.trim() || !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(env.EMAIL_FROM_ADDRESS || '') || !env.EMAIL_FROM_NAME?.trim() || env.EMAIL_FROM_NAME.length > 100 || /[\r\n]/.test(env.EMAIL_FROM_NAME)) throw new Error('Missing email configuration');
  return { apiKey: env.BREVO_API_KEY, from: { name: env.EMAIL_FROM_NAME.trim(), email: env.EMAIL_FROM_ADDRESS }, origin: origin.origin,
    ttl: integer(env, ttlKey, 15, 15), timeout: integer(env, 'EMAIL_TIMEOUT_MS', 5000, 7000) };
};

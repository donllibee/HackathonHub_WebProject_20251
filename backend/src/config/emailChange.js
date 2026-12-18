module.exports = function readEmailChange(env = process.env) {
  if (env.EMAIL_CHANGE_ENABLED !== 'true') return null;
  try {
    const security = require('./authSecurity').readSecurity(env);
    return { ...require('./email')(env, 'EMAIL_CHANGE_ORIGIN', 'EMAIL_CHANGE_TTL_MINUTES'), keySecret: security.keySecret };
  } catch { return null; } // An unavailable mail feature must not disable password/logout operations.
};

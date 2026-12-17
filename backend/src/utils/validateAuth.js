function invalid() { const error = new Error('Invalid input'); error.status = 400; throw error; }
function validate(body, fields, { login = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(k => !fields.includes(k))) invalid();
  const result = {};
  for (const field of fields) {
    if (typeof body[field] !== 'string') invalid();
    const value = field === 'password' ? body[field] : body[field].trim();
    if (field === 'name' && (!value || value.length > 100)) invalid();
    if (field === 'email' && (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) invalid();
    if (field === 'password' && (Array.from(value).length < 8 || Buffer.byteLength(value) > 72)) invalid();
    if (field === 'password' && !login && (!/^[!-~]+$/.test(value) || !/[a-z]/i.test(value) || !/[0-9]/.test(value) || !/[^a-z0-9]/i.test(value))) invalid();
    result[field] = field === 'email' ? value.toLowerCase() : value;
  }
  return result;
}
module.exports = validate;

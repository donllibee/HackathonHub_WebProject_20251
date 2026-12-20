const crypto = require('node:crypto');
const { fail } = require('./teamInput');

const INVITE_CODE_LENGTH = 16;
const INVITE_CODE_TTL_MS = 10 * 60 * 1000;
const INVITE_CODE_PATTERN = /^[0-9A-F]{16}$/;

function generateInviteCode(teamName) {
  const seed = `${Date.now()}:${teamName || ''}:${crypto.randomBytes(16).toString('hex')}`;
  return crypto.createHash('sha256').update(seed).digest('hex').slice(0, INVITE_CODE_LENGTH).toUpperCase();
}

function hashInviteCode(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

function normalizeInviteCode(raw) {
  if (typeof raw !== 'string') fail(400, 'Mã mời không hợp lệ.');
  const normalized = raw.trim().toUpperCase();
  if (!INVITE_CODE_PATTERN.test(normalized)) fail(400, 'Mã mời phải gồm đúng 16 ký tự (0-9, A-F).');
  return normalized;
}

module.exports = {
  INVITE_CODE_LENGTH,
  INVITE_CODE_TTL_MS,
  generateInviteCode,
  hashInviteCode,
  normalizeInviteCode,
};

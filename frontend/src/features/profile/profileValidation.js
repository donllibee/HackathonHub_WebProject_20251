// Mirrors backend/src/utils/profile.js; parity covered by targeted tests.
const colors = ['indigo', 'blue', 'emerald', 'orange', 'rose', 'violet', 'cyan', 'slate'];
const roles = ['', 'frontend', 'backend', 'fullstack', 'mobile', 'ai_ml', 'data', 'designer', 'product', 'business', 'other'];
const experiences = ['', 'beginner', 'intermediate', 'advanced'];
const availabilities = ['', 'looking_for_team', 'available', 'has_team', 'unavailable'];
const limits = { headline: 120, bio: 2000, organization: 120, major: 120, location: 100 };
const socials = ['github', 'linkedin', 'portfolio', 'facebook'];
function invalid(message = 'Dữ liệu hồ sơ không hợp lệ.') { const error = new Error(message); error.status = 400; throw error; }
function object(value, keys) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).some(k => !keys.includes(k))) invalid();
}
function text(value, max, required = false) {
  if (typeof value !== 'string') invalid();
  const result = value.trim();
  if (result.length > max || (required && !result)) invalid();
  return result;
}
function skills(value) {
  if (!Array.isArray(value) || value.length > 20) invalid('Tối đa 20 kỹ năng.');
  const seen = new Set();
  return value.map(item => text(typeof item === 'string' ? item.normalize('NFC') : item, 40, true)).filter(item => {
    if (item.length > 40) invalid();
    const key = item.toLowerCase(); if (seen.has(key)) return false; seen.add(key); return true;
  });
}
function socialUrl(key, value) {
  const result = text(value, 2048);
  if (!result) return '';
  let url; try { url = new URL(result); } catch { invalid('Nhập URL HTTPS hợp lệ.'); }
  const host = url.hostname.toLowerCase();
  if (url.protocol !== 'https:' || url.username || url.password) invalid('URL phải dùng HTTPS, không chứa thông tin đăng nhập.');
  const allowed = { github: 'github.com', linkedin: 'linkedin.com', facebook: 'facebook.com' };
  const domain = allowed[key];
  if (key !== 'portfolio' && (!domain || (host !== domain && !host.endsWith(`.${domain}`)))) invalid('Tên miền liên kết không phù hợp.');
  if (key === 'portfolio' && (host === 'localhost' || host.endsWith('.localhost') || !host.includes('.') || /^[\d.]+$/.test(host) || host.includes(':') || host.includes('[') || host.endsWith('.'))) invalid('Portfolio cần tên miền công khai hợp lệ.');
  return result;
}
function validatePatch(body) {
  object(body, ['revision', 'name', 'profile']);
  if (!Number.isSafeInteger(body.revision) || body.revision < 0) invalid();
  const set = {};
  if (Object.hasOwn(body, 'name')) set.name = text(body.name, 100, true);
  if (Object.hasOwn(body, 'profile')) {
    object(body.profile, [...Object.keys(limits), 'avatarColor', 'preferredRole', 'experienceLevel', 'skills', 'socialLinks', 'availability']);
    for (const [key, value] of Object.entries(body.profile)) {
      if (key in limits) set[`profile.${key}`] = text(value, limits[key]);
      else if (key === 'socialLinks') {
        object(value, socials);
        for (const [social, link] of Object.entries(value)) set[`profile.socialLinks.${social}`] = socialUrl(social, link);
      } else if (key === 'skills') set['profile.skills'] = skills(value);
      else {
        const choices = { avatarColor: colors, preferredRole: roles, experienceLevel: experiences, availability: availabilities }[key];
        if (typeof value !== 'string' || !choices.includes(value)) invalid();
        set[`profile.${key}`] = value;
      }
    }
  }
  if (!Object.keys(set).length) invalid();
  return { revision: body.revision, set };
}

export { colors, roles, experiences, availabilities, limits, socials, skills, socialUrl, validatePatch };

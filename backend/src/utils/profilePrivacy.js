const { ownerDto, limits } = require('./profile');
const { body, fail } = require('./teamInput');
const publicProjection = 'onboardingCompleted _id name email profile privacy';
function privacyOf(user) {
  const p = user.privacy || {};
  return { visibility: ['members', 'team_members', 'private'].includes(p.visibility) ? p.visibility : 'team_members', showEmail: p.showEmail === true, showSocialLinks: p.showSocialLinks === true, showActivity: p.showActivity === true };
}
function canView(user, viewerId, teammate = false) {
  if (!viewerId) return false;
  if (String(user._id) === String(viewerId)) return true;
  const { visibility } = privacyOf(user);
  return visibility === 'members' || (visibility === 'team_members' && teammate);
}
function publicDto(user, mutualTeams, owner = false) {
  const normalized = ownerDto(user).profile;
  const profile = {};
  for (const key of [...Object.keys(limits), 'avatarColor', 'preferredRole', 'experienceLevel', 'skills', 'availability']) profile[key] = normalized[key];
  const privacy = privacyOf(user);
  if (owner || privacy.showSocialLinks) profile.socialLinks = normalized.socialLinks;
  const result = { _id: String(user._id), name: user.name, profile, mutualTeams: mutualTeams.slice(0, 10).map(team => ({ _id: String(team._id), name: team.name })), hasMoreMutualTeams: mutualTeams.length > 10 };
  if (owner || privacy.showEmail) result.email = user.email;
  return result;
}
// Called only after Team resource authorization; membership in this team is verified.
function teamUserSummary(user, viewerId, teammate) {
  const result = { _id: String(user._id), name: user.name };
  const owner = String(user._id) === String(viewerId);
  if (canView(user, viewerId, teammate)) {
    result.avatarColor = ownerDto(user).profile.avatarColor;
    if (owner || privacyOf(user).showEmail) result.email = user.email;
  }
  return result;
}
function validatePrivacy(value) {
  body(value, ['revision', 'visibility', 'showEmail', 'showSocialLinks', 'showActivity'], ['revision']);
  if (!Number.isSafeInteger(value.revision) || value.revision < 0) fail(400, 'Revision không hợp lệ.');
  const set = {};
  for (const [key, item] of Object.entries(value)) {
    if (key === 'revision') continue;
    if (key === 'visibility' ? !['members', 'team_members', 'private'].includes(item) : typeof item !== 'boolean') fail(400, 'Thiết lập quyền riêng tư không hợp lệ.');
    set[`privacy.${key}`] = item;
  }
  if (!Object.keys(set).length) fail(400, 'Không có trường cập nhật.');
  return { revision: value.revision, set };
}
module.exports = { publicProjection, privacyOf, canView, publicDto, teamUserSummary, validatePrivacy };

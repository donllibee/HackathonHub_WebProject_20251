const completed = user => user.onboardingCompleted !== false;
function validateRequired(user) {
  const { ownerDto, validatePatch } = require('./profile');
  const { validatePrivacy } = require('./profilePrivacy');
  const dto = ownerDto(user);
  const value = { ...dto.profile, ...user.profile, socialLinks: { ...dto.profile.socialLinks, ...user.profile?.socialLinks } };
  validatePatch({ revision: dto.revision, name: user.name, profile: value });
  // Legacy per-field flags remain stored but no longer participate in policy.
  validatePrivacy({ revision: dto.revision, visibility: user.privacy?.visibility ?? dto.privacy.visibility });
  if (!user.name?.trim() || ['headline', 'organization', 'bio', 'preferredRole', 'experienceLevel'].some(key => !value[key]?.trim()) || !value.skills?.length) {
    const error = new Error('Vui lòng bổ sung thông tin cá nhân, chuyên môn và ít nhất một kỹ năng.'); error.status = 400; throw error;
  }
}
module.exports = { completed, validateRequired };

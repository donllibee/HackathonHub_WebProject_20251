import { errorsFor } from './profileForm.js';
import { safeAuthTarget } from '../auth/authValidation.js';
export function stepErrors(draft, step) {
  const errors = errorsFor(draft);
  const keys = step === 1 ? ['name', 'headline', 'organization', 'major', 'location'] : step === 2 ? ['preferredRole', 'experienceLevel', 'bio', 'skills'] : ['github', 'linkedin', 'portfolio', 'facebook'];
  const required = step === 1 ? ['headline', 'organization'] : step === 2 ? ['preferredRole', 'experienceLevel', 'bio'] : [];
  for (const key of required) if (!draft.profile[key]?.trim()) errors[key] = 'Vui lòng bổ sung thông tin này.';
  if (step === 2 && !draft.profile.skills.length) errors.skills = 'Thêm ít nhất một kỹ năng.';
  return Object.fromEntries(Object.entries(errors).filter(([key]) => keys.includes(key)));
}
export function resumeStep(saved) { return Object.keys(stepErrors(saved, 1)).length ? 1 : Object.keys(stepErrors(saved, 2)).length ? 2 : 3; }
export function onboardingDestination(value) {
  const target = safeAuthTarget(value);
  return /^\/(onboarding|login|register|forgot-password|reset-password|verify-email-change)(\/|[?#]|$)/.test(target) || target === '/profile' ? '/dashboard' : target;
}

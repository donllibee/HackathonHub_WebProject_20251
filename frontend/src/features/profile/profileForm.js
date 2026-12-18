import { limits, socials, socialUrl } from './profileValidation.js';
export const labels = { availability: 'Khả năng cộng tác (tự khai báo)', name: 'Họ và tên', headline: 'Tiêu đề hồ sơ', bio: 'Giới thiệu bản thân', organization: 'Tổ chức / Trường học', major: 'Chuyên ngành', location: 'Địa điểm', preferredRole: 'Vai trò chuyên môn', experienceLevel: 'Kinh nghiệm', github: 'GitHub', linkedin: 'LinkedIn', portfolio: 'Portfolio', facebook: 'Facebook' };
export function errorsFor(draft) {
  const errors = {};
  if (!draft.name.trim() || draft.name.trim().length > 100) errors.name = 'Nhập họ tên từ 1 đến 100 ký tự.';
  for (const [key, max] of Object.entries(limits)) if (draft.profile[key].trim().length > max) errors[key] = `Tối đa ${max} ký tự.`;
  for (const key of socials) { try { socialUrl(key, draft.profile.socialLinks[key]); } catch (e) { errors[key] = e.message; } }
  return errors;
}

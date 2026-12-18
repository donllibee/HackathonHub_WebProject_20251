import { validateAuth } from '../auth/authValidation.js';
export function validatePasswordChange(values) {
  const currentPassword = validateAuth({ email: 'account@example.test', password: values.currentPassword }, false).password;
  const next = validateAuth({ name: 'Account', email: 'account@example.test', password: values.newPassword, confirmPassword: values.confirmPassword }, true);
  return Object.fromEntries(Object.entries({ currentPassword, newPassword: next.password, confirmPassword: next.confirmPassword }).filter(([, value]) => value));
}
export function validateEmailChange(values, currentEmail) {
  const errors = validateAuth({ email: values.newEmail, password: values.currentPassword }, false);
  if (!errors.email && values.newEmail.trim().toLowerCase() === currentEmail.trim().toLowerCase()) errors.email = 'Email mới phải khác email hiện tại.';
  return Object.fromEntries(Object.entries({ newEmail: errors.email, currentPassword: errors.password }).filter(([, value]) => value));
}

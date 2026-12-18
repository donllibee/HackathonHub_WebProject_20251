import client from './client.js';
export const changePassword = (body, signal) => client.post('/auth/change-password', body, { signal });
export const requestEmailChange = (body, signal) => client.post('/auth/change-email', body, { signal });
export const verifyEmailChange = (token, signal) => client.post('/auth/verify-email-change', { token }, { signal });
export const logoutAll = signal => client.post('/auth/logout-all', {}, { signal });

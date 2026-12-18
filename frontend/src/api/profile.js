import client from './client.js';
export const getProfile = signal => client.get('/profile/me', { signal }).then(r => r.data.data);
export const updateProfile = (body, signal) => client.patch('/profile/me', body, { signal }).then(r => r.data.data);
export const getProfileActivity = (params, signal) => client.get('/profile/me/activity', { params, signal }).then(r => r.data.data);

export const updatePrivacy = (body, signal) => client.patch('/profile/me/privacy', body, { signal }).then(r => r.data.data);
export const getPublicProfile = (id, signal) => client.get(`/users/${encodeURIComponent(id)}/profile`, { signal }).then(r => r.data.data);
export const getProfilePreview = signal => client.get('/profile/me/preview', { signal }).then(r => r.data.data);

export const completeOnboarding = (revision, signal) => client.post('/profile/me/complete-onboarding', { revision }, { signal }).then(r => r.data.data);

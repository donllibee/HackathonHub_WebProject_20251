import client from './client.js';
export const registrationsApi = {
  list: signal => client.get('/registrations', { signal }).then(r => r.data.data),
  create: hackathonId => client.post('/registrations', { hackathonId }),
  status: (id, status) => client.patch(`/registrations/${id}`, { status }),
  remove: id => client.delete(`/registrations/${id}`),
};
export const getDashboard = signal => client.get('/dashboard', { signal }).then(r => r.data.data);
export const getSchedule = signal => client.get('/schedule', { signal }).then(r => r.data.data);

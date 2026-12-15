import client from './client.js';
export const teamsApi = {
  list: signal => client.get('/teams', { signal }).then(r => r.data.data),
  detail: (id, signal) => client.get(`/teams/${id}`, { signal }).then(r => r.data.data),
  tasks: (id, signal) => client.get(`/teams/${id}/tasks`, { signal }).then(r => r.data.data),
  create: input => client.post('/teams', input),
  add: (id, email) => client.post(`/teams/${id}/members`, { email }),
  remove: (id, userId) => client.delete(`/teams/${id}/members/${userId}`),
  saveTask: (id, taskId, input) => taskId ? client.patch(`/teams/${id}/tasks/${taskId}`, input) : client.post(`/teams/${id}/tasks`, input),
  status: (id, taskId, status) => client.patch(`/teams/${id}/tasks/${taskId}/status`, { status }),
  deleteTask: (id, taskId) => client.delete(`/teams/${id}/tasks/${taskId}`),
};

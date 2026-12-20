import client from './client.js';
export const teamsApi = {
  list: signal => client.get('/teams', { signal }).then(r => r.data.data),
  detail: (id, signal) => client.get(`/teams/${id}`, { signal }).then(r => r.data.data),
  tasks: (id, signal) => client.get(`/teams/${id}/tasks`, { signal }).then(r => r.data.data),
  create: input => client.post('/teams', input),
  join: inviteCode => client.post('/teams/join', { inviteCode }).then(r => r.data.data),
  inviteStatus: (id, signal) => client.get(`/teams/${id}/invite-code`, { signal }).then(r => r.data.data),
  createInvite: id => client.post(`/teams/${id}/invite-code`, {}).then(r => r.data.data),
  revokeInvite: id => client.delete(`/teams/${id}/invite-code`),
  remove: (id, userId) => client.delete(`/teams/${id}/members/${userId}`),
  saveTask: (id, taskId, input) => taskId ? client.patch(`/teams/${id}/tasks/${taskId}`, input) : client.post(`/teams/${id}/tasks`, input),
  status: (id, taskId, status, signal) => client.patch(`/teams/${id}/tasks/${taskId}/status`, { status }, { signal }),
  reviewTask: (id, taskId, decision, comment) => client.post(`/teams/${id}/tasks/${taskId}/review`, { decision, comment }),
  reopenTask: (id, taskId) => client.post(`/teams/${id}/tasks/${taskId}/reopen`, {}),
  deleteTask: (id, taskId) => client.delete(`/teams/${id}/tasks/${taskId}`),
};

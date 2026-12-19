import client from './client.js';
export const listHackathons = async (params, admin = false, signal) => (await client.get(admin ? '/admin/hackathons' : '/hackathons', { params, signal })).data.data;
export const getHackathon = async (id, signal) => (await client.get(`/hackathons/${id}`, { signal })).data.data;
export const saveHackathon = async (input, id) => (await (id ? client.patch(`/hackathons/${id}`, input) : client.post('/hackathons', input))).data.data;
export const archiveHackathon = async id => (await client.delete(`/hackathons/${id}`)).data.data;

export const restoreHackathon = async id => (await client.post(`/hackathons/${id}/restore`)).data.data;

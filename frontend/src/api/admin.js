import client from './client.js';
export const getAdminStatistics = signal => client.get('/admin/statistics', { signal }).then(response => response.data.data);

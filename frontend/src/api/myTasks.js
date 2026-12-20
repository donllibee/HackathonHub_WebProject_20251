import client from './client.js';
export const getMyTasks = (params, signal) => client.get('/my-tasks', { params, signal }).then(response => response.data.data);

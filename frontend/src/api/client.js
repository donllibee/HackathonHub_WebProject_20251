import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

client.interceptors.request.use(config => {
  const token = sessionStorage.getItem('authToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.authTokenAtRequest = token;
  return config;
});
client.interceptors.response.use(response => response, error => {
  if (error.response?.status === 401 && sessionStorage.getItem('authToken') === error.config?.authTokenAtRequest && !/\/auth\/(login|register)$/.test(error.config?.url || '')) {
    sessionStorage.removeItem('authToken');
    window.dispatchEvent(new Event('auth:expired'));
  }
  return Promise.reject(error);
});
export default client;

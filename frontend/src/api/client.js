import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

// TODO Phase 2: add token handling only when Authentication is implemented.
export default client;

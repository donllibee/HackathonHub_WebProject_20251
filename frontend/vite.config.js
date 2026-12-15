import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  if (process.env.VERCEL === '1') {
    const value = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL;
    let url;
    try { url = new URL(value); } catch { throw new Error('Set VITE_API_URL to the HTTPS backend URL ending in /api.'); }
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || url.pathname !== '/api' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) {
      throw new Error('VITE_API_URL must be a public HTTPS backend URL ending in /api.');
    }
  }
  return {
  plugins: [react(), tailwindcss()],
  server: { host: 'localhost', port: 5173, strictPort: true },
  preview: { host: 'localhost', port: 4173, strictPort: true },
  };
});

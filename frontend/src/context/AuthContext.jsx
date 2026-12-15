import { createContext, useContext, useEffect, useState } from 'react';
import client from '../api/client.js';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  function logout() { sessionStorage.removeItem('authToken'); setUser(null); setError(''); }
  async function refresh() {
    setLoading(true); setError('');
    const token = sessionStorage.getItem('authToken');
    try {
      if (token) {
        const response = await client.get('/auth/me');
        if (sessionStorage.getItem('authToken') === token) setUser(response.data.data);
      }
    }
    catch (e) { if (sessionStorage.getItem('authToken') === token) { if (e.response?.status === 401) logout(); else setError('Không tải được phiên đăng nhập. Hãy thử lại.'); } }
    finally { setLoading(false); }
  }
  useEffect(() => {
    refresh();
    const expire = () => { logout(); setError('Phiên đăng nhập đã hết hạn.'); };
    window.addEventListener('auth:expired', expire);
    return () => window.removeEventListener('auth:expired', expire);
  }, []);
  useEffect(() => {
    if (!user) return;
    try {
      const token = sessionStorage.getItem('authToken');
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      const timer = setTimeout(() => { logout(); setError('Phiên đăng nhập đã hết hạn.'); }, Math.max(0, payload.exp * 1000 - Date.now()));
      return () => clearTimeout(timer);
    } catch { logout(); }
  }, [user]);
  async function authenticate(action, input) {
    const { data } = await client.post(`/auth/${action}`, input);
    sessionStorage.setItem('authToken', data.data.token); setUser(data.data.user); setError('');
  }
  return <AuthContext.Provider value={{ user, loading, error, refresh, logout, authenticate, setUser }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);

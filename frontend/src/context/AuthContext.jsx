import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import client from '../api/client.js';
import { getProfile } from '../api/profile.js';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [sessionEpoch, setSessionEpoch] = useState(0);
  const profileRequest = useRef(null);
  const profileRef = useRef(null);
  const sessionId = useRef(0);
  const userRef = useRef(user); userRef.current = user;
  function logout() { sessionId.current++; setSessionEpoch(value => value + 1); profileRequest.current?.abort(); profileRef.current = null; sessionStorage.removeItem('authToken'); setUser(null); setProfile(null); setProfileError(''); setError(''); }
  const acceptProfile = useCallback((value, token, generation) => {
    if (sessionId.current !== generation || sessionStorage.getItem('authToken') !== token || userRef.current?._id !== value._id) return false;
    if (profileRef.current?._id === value._id && profileRef.current.revision > value.revision) return false;
    profileRef.current = value;
    setProfile(value);
    setUser(current => current?._id === value._id ? { ...current, name: value.name, onboardingCompleted: value.onboardingCompleted, profile: { avatarColor: value.profile.avatarColor } } : current);
    return true;
  }, []);
  const loadProfile = useCallback(async () => {
    profileRequest.current?.abort();
    const controller = new AbortController(); profileRequest.current = controller;
    const token = sessionStorage.getItem('authToken'); const generation = sessionId.current;
    setProfileLoading(true); setProfileError('');
    try {
      const value = await getProfile(controller.signal);
      if (!controller.signal.aborted && acceptProfile(value, token, generation)) return value;
    } catch (e) {
      if (!controller.signal.aborted && sessionId.current === generation && sessionStorage.getItem('authToken') === token) setProfileError(e.response?.data?.message || 'Không tải được hồ sơ. Hãy thử lại.');
    } finally { if (!controller.signal.aborted) setProfileLoading(false); }
  }, [acceptProfile]);
  useEffect(() => {
    setProfile(null);
    profileRef.current = null;
    if (user?._id) loadProfile();
    return () => profileRequest.current?.abort();
  }, [user?._id, sessionEpoch, loadProfile]);
  async function refresh() {
    setLoading(true); setError('');
    const token = sessionStorage.getItem('authToken');
    const generation = sessionId.current;
    try {
      if (token) {
        const response = await client.get('/auth/me');
        if (sessionStorage.getItem('authToken') === token && sessionId.current === generation) setUser(current => ({ ...response.data.data, ...(current?._id === response.data.data._id && current.onboardingCompleted === true ? { onboardingCompleted: true } : {}), ...(current?._id === response.data.data._id && current.profile ? { profile: current.profile } : {}) }));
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
    const generation = sessionId.current;
    const { data } = await client.post(`/auth/${action}`, input);
    if (sessionId.current !== generation) return;
    sessionId.current++; setSessionEpoch(value => value + 1); profileRequest.current?.abort(); profileRef.current = null; setProfile(null);
    try { sessionStorage.setItem('authToken', data.data.token); } catch { const error = new Error('Tài khoản đã được xác thực nhưng không thể lưu phiên. Vui lòng đăng nhập lại.'); error.accountCreated = action === 'register'; throw error; }
    setUser(data.data.user); setError('');
    return data.data.user;
  }
  return <AuthContext.Provider value={{ user, loading, error, refresh, logout, authenticate, setUser, profile, profileLoading, profileError, loadProfile, acceptProfile, sessionId }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { registrationsApi } from '../../api/registrations.js';
import { normalizeRegistrationStatus } from './registrationStatus.js';

const RegistrationsContext = createContext(null);
export function RegistrationsProvider({ children }) {
  const { user, sessionId } = useAuth();
  const { pathname } = useLocation();
  const owner = user && user.onboardingCompleted !== false ? `${user._id}:${sessionId.current}` : '';
  const currentOwner = useRef(owner); currentOwner.current = owner;
  const request = useRef(0);
  const [state, setState] = useState({ owner: '', items: [], loaded: false, loading: true, error: '' });
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision(value => value + 1), []);
  const savedPage = pathname === '/my-hackathons';
  useEffect(() => {
    const sequence = ++request.current;
    if (!owner) return;
    const controller = new AbortController();
    const token = sessionStorage.getItem('authToken');
    const active = () => !controller.signal.aborted && request.current === sequence && currentOwner.current === owner && sessionStorage.getItem('authToken') === token;
    setState(previous => ({ ...(previous.owner === owner ? previous : { items: [], loaded: false }), owner, loading: true, error: '' }));
    registrationsApi.list(controller.signal).then(items => {
      if (active()) setState({ owner, items: items.map(item => ({ ...item, status: normalizeRegistrationStatus(item.status) })), loaded: true, loading: false, error: '' });
    }).catch(error => {
      if (active()) setState(previous => ({ ...previous, loading: false, error: error.response?.data?.message || 'Không tải được danh sách đã lưu.' }));
    });
    return () => controller.abort();
  }, [owner, revision, savedPage]);

  async function mutate(action, apply) {
    const generation = sessionId.current;
    const token = sessionStorage.getItem('authToken');
    const response = await action();
    if (currentOwner.current !== owner || sessionId.current !== generation || sessionStorage.getItem('authToken') !== token) return false;
    ++request.current; // A pre-mutation list must never overwrite the confirmed result.
    setState(previous => previous.owner === owner ? { ...previous, items: apply(previous.items, response?.data?.data), loading: false } : previous);
    reload();
    return true;
  }
  const visible = state.owner === owner && owner ? state : { items: [], loaded: false, loading: Boolean(owner), error: '' };
  const savedIds = useMemo(() => new Set(visible.items.map(item => item.hackathonId)), [visible.items]);
  async function save(hackathonId) {
    try { return await mutate(() => registrationsApi.create(hackathonId), (items, item) => items.some(value => value.hackathonId === hackathonId) ? items : [...items, item]); }
    catch (error) { if (error.response?.status === 409 && currentOwner.current === owner) reload(); throw error; }
  }
  const updateStatus = (id, status) => mutate(() => registrationsApi.status(id, status), (items, item) => items.map(value => value._id === id ? item : value));
  const remove = id => mutate(() => registrationsApi.remove(id), items => items.filter(item => item._id !== id));
  return <RegistrationsContext.Provider value={{ ...visible, savedIds, reload, save, updateStatus, remove, owner }}>{children}</RegistrationsContext.Provider>;
}
export const useRegistrations = () => useContext(RegistrationsContext);

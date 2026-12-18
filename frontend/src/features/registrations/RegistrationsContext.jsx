import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { registrationsApi } from '../../api/registrations.js';

const RegistrationsContext = createContext({ items: [], savedIds: new Set(), loading: false, error: '', reload: () => {}, save: async () => {} });

// Reads the signed-in user's saved list once and shares it: the saved page
// renders from it and every SaveButton derives its state from the same set,
// so the state survives a reload without one request per card.
export function RegistrationsProvider({ children }) {
  const { user, sessionId } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    setItems([]); setError('');
    if (!user || user.onboardingCompleted === false) { setLoading(false); return; }
    const controller = new AbortController();
    setLoading(true);
    registrationsApi.list(controller.signal)
      .then(list => { if (!controller.signal.aborted) setItems(list); })
      .catch(e => { if (!controller.signal.aborted) setError(e.response?.data?.message || 'Không tải được danh sách đã lưu.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [user?._id, user?.onboardingCompleted, sessionId.current, revision]);

  const savedIds = useMemo(() => new Set(items.map(item => item.hackathonId)), [items]);
  const reload = useCallback(() => setRevision(value => value + 1), []);

  async function save(hackathonId) {
    const { data } = await registrationsApi.create(hackathonId);
    setItems(previous => previous.some(item => item.hackathonId === hackathonId) ? previous : [...previous, data.data]);
  }

  return <RegistrationsContext.Provider value={{ items, savedIds, loading, error, reload, save }}>{children}</RegistrationsContext.Provider>;
}

export const useRegistrations = () => useContext(RegistrationsContext);

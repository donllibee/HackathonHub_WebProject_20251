import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { registrationsApi } from '../../api/registrations.js';
import { normalizeRegistrationStatus } from './registrationStatus.js';
import Button from '../../components/Button.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import './bookmark.css';

const RegistrationsContext = createContext(null);
export function RegistrationsProvider({ children }) {
  const { user, sessionId } = useAuth();
  const { pathname } = useLocation();
  const owner = user && user.onboardingCompleted !== false ? `${user._id}:${sessionId.current}` : '';
  const currentOwner = useRef(owner); currentOwner.current = owner;
  const request = useRef(0), locks = useRef(new Map()), versions = useRef(new Map());
  const needsRefresh = useRef(new Set());
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; ++request.current; }; }, []);
  const [state, setState] = useState({ owner: '', items: [], loaded: false, loading: true, error: '' });
  const latest = useRef(state); latest.current = state;
  function commit(update) { latest.current = update(latest.current); setState(latest.current); }
  const [revision, setRevision] = useState(0);
  const [notices, setNotices] = useState([]);
  const noticeId = useRef(0);
  const reload = useCallback(() => setRevision(value => value + 1), []);
  const savedPage = pathname === '/my-hackathons';
  const hasPending = () => [...locks.current.keys()].some(key => key.startsWith(`${owner}/`));
  const isPending = hackathonId => locks.current.has(`${owner}/${hackathonId}`);
  const dismiss = id => setNotices(values => values.filter(value => value.id !== id));
  function notify(message, extra = {}) {
    setNotices(values => [...values, { id: ++noticeId.current, owner, message, ...extra }]);
  }
  useEffect(() => {
    const sequence = ++request.current;
    if (!owner || hasPending()) return;
    const controller = new AbortController();
    const token = sessionStorage.getItem('authToken');
    const active = () => mounted.current && !controller.signal.aborted && request.current === sequence && currentOwner.current === owner && sessionStorage.getItem('authToken') === token;
    commit(previous => ({ ...(previous.owner === owner ? previous : { items: [], loaded: false }), owner, loading: true, error: '' }));
    registrationsApi.list(controller.signal).then(items => {
      if (active()) commit(() => ({ owner, items: items.map(item => ({ ...item, status: normalizeRegistrationStatus(item.status) })), loaded: true, loading: false, error: '' }));
    }).catch(error => {
      if (active()) commit(previous => ({ ...previous, loading: false, error: error.response?.data?.message || 'Không tải được danh sách đã lưu.' }));
    });
    return () => controller.abort();
  }, [owner, revision, savedPage]);

  async function mutate(hackathonId, action, optimistic, apply, message, undoable = false) {
    const key = `${owner}/${hackathonId}`;
    if (!mounted.current || !owner || currentOwner.current !== owner || latest.current.owner !== owner || locks.current.has(key)) return false;
    const generation = sessionId.current, token = sessionStorage.getItem('authToken');
    const active = () => mounted.current && currentOwner.current === owner && sessionId.current === generation && sessionStorage.getItem('authToken') === token;
    const snapshot = latest.current.items.find(item => item.hackathonId === hackathonId);
    const position = latest.current.items.findIndex(item => item.hackathonId === hackathonId);
    const previousVersion = versions.current.get(key) || 0;
    const version = previousVersion + 1;
    versions.current.set(key, version); locks.current.set(key, version); ++request.current;
    commit(previous => ({ ...previous, loading: false, items: optimistic(previous.items) }));
    try {
      const response = await action();
      if (!active()) return false;
      needsRefresh.current.add(owner);
      commit(previous => ({ ...previous, items: apply(previous.items, response?.data?.data) }));
      notify(message, undoable ? { undo: { hackathonId, version, key, snapshot } } : {});
      return true;
    } catch (error) {
      if (!active()) return false;
      if ([404, 409].includes(error.response?.status)) needsRefresh.current.add(owner);
      versions.current.set(key, previousVersion);
      // Roll back only this resource; concurrent changes to other items survive.
      commit(previous => {
        const items = previous.items.filter(item => item.hackathonId !== hackathonId);
        if (snapshot) items.splice(Math.max(0, position), 0, snapshot);
        return { ...previous, items };
      });
      notify(error.response?.data?.message || 'Không thể cập nhật Hackathon. Hãy thử lại.', { error: true });
      throw error;
    } finally {
      if (locks.current.get(key) === version) locks.current.delete(key);
      // Reconcile only after all mutations finish, never from an older list response.
      if (active() && !hasPending() && needsRefresh.current.delete(owner)) reload();
    }
  }
  const visible = state.owner === owner && owner ? state : { items: [], loaded: false, loading: Boolean(owner), error: '' };
  const savedIds = useMemo(() => new Set(visible.items.map(item => item.hackathonId)), [visible.items]);
  const save = (hackathonId, message = 'Đã lưu Hackathon.', snapshot) => {
    if (latest.current.owner !== owner || latest.current.items.some(item => item.hackathonId === hackathonId)) return Promise.resolve(false);
    return mutate(hackathonId, () => registrationsApi.create(hackathonId),
      items => [{ _id: `pending:${hackathonId}`, hackathonId, status: 'saved', hackathon: snapshot?.hackathon || null }, ...items],
      (items, item) => items.map(value => value.hackathonId === hackathonId ? item : value), message);
  };
  const updateStatus = (id, status) => {
    const item = latest.current.items.find(value => value._id === id);
    if (!item) return Promise.resolve(false);
    return mutate(item.hackathonId, () => registrationsApi.status(id, status),
      items => items.map(value => value._id === id ? { ...value, status } : value),
      (items, updated) => items.map(value => value._id === id ? updated : value), 'Đã cập nhật trạng thái.');
  };
  const remove = id => {
    const item = latest.current.items.find(value => value._id === id);
    if (!item) return Promise.resolve(false);
    return mutate(item.hackathonId, () => registrationsApi.remove(id),
      items => items.filter(value => value._id !== id), items => items, 'Đã bỏ lưu Hackathon.',
      item.status === 'saved' && item.hackathon && !item.hackathon.archived);
  };
  async function undo(notice) {
    const { key, version, hackathonId } = notice.undo;
    if (notice.owner !== currentOwner.current || versions.current.get(key) !== version || isPending(hackathonId)) return;
    try { if (await save(hackathonId, 'Đã hoàn tác bỏ lưu Hackathon.', notice.undo.snapshot)) dismiss(notice.id); }
    catch { /* Keep Undo available for retry after a failed request. */ }
  }
  return <RegistrationsContext.Provider value={{ ...visible, savedIds, reload, save, updateStatus, remove, owner, isPending }}>
    {children}
    <div className="registration-toasts" aria-label="Thông báo Hackathon">{notices.filter(notice => notice.owner === owner).map(notice =>
      <RegistrationNotice key={notice.id} notice={notice} onDismiss={() => dismiss(notice.id)} onUndo={() => undo(notice)}
        canUndo={Boolean(notice.undo && versions.current.get(notice.undo.key) === notice.undo.version)} busy={notice.undo && isPending(notice.undo.hackathonId)} />
    )}</div>
  </RegistrationsContext.Provider>;
}
function RegistrationNotice({ notice, onDismiss, onUndo, canUndo, busy }) {
  // Undo and errors stay available until dismissed; no action disappears mid-use.
  useEffect(() => {
    if (notice.undo || notice.error) return;
    const timer = setTimeout(onDismiss, 4000);
    return () => clearTimeout(timer);
  }, [notice.id]);
  return <div className="registration-toast">
    {notice.error ? <ErrorMessage message={notice.message} /> : <p role="status">{notice.message}</p>}
    <div className="registration-toast-actions">
      {canUndo && <Button variant="text" density="compact" busy={busy} onClick={onUndo}>Hoàn tác</Button>}
      <Button variant="ghost" density="compact" onClick={onDismiss} aria-label="Đóng thông báo">Đóng</Button>
    </div>
  </div>;
}
export const useRegistrations = () => useContext(RegistrationsContext);

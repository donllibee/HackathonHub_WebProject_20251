import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useRegistrations } from './RegistrationsContext.jsx';

// Shows the real saved state (shared context, survives reload) and keeps the
// current page as the post-login destination when the user is a guest.
export default function SaveButton({ hackathonId }) {
  const { user } = useAuth();
  const { savedIds, loading, save, owner, items } = useRegistrations();
  const location = useLocation();
  const [feedback, setState] = useState({});
  const current = useRef({ owner, hackathonId }); current.current = { owner, hackathonId };
  const pending = useRef(false);
  const state = feedback.owner === owner && feedback.hackathonId === hackathonId ? feedback : {};
  function publish(value, startedOwner, startedId) {
    if (current.current.owner === startedOwner && current.current.hackathonId === startedId) setState({ ...value, owner: startedOwner, hackathonId: startedId });
  }
  if (!user) return <Link to="/login" state={{ from: location.pathname }} className="font-medium text-indigo-700 underline underline-offset-4">Đăng nhập để lưu</Link>;
  const saved = savedIds.has(hackathonId);
  const registered = items.some(item => item.hackathonId === hackathonId && item.status === 'registered');
  async function saveHackathon() {
    if (pending.current) return;
    pending.current = true;
    const startedOwner = owner, startedId = hackathonId;
    publish({ busy: true }, startedOwner, startedId);
    try { await save(hackathonId); publish({}, startedOwner, startedId); }
    catch (error) { publish(error.response?.status === 409 ? {} : { error: error.response?.data?.message || 'Không thể lưu. Hãy thử lại.' }, startedOwner, startedId); }
    finally { pending.current = false; }
  }
  return <div>
    <button className="rounded-lg border border-indigo-700 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-50" disabled={state.busy || loading || saved} onClick={saveHackathon}>
      {state.busy ? 'Đang lưu…' : saved ? registered ? 'Đã đăng ký' : 'Đã lưu' : 'Lưu cuộc thi'}
    </button>
    {saved && <Link to="/my-hackathons" className="ml-3 text-sm font-medium underline underline-offset-4">Xem cuộc thi đã lưu</Link>}
    {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
  </div>;
}

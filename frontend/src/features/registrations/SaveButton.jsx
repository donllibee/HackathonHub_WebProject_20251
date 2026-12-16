import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useRegistrations } from './RegistrationsContext.jsx';

// Shows the real saved state (shared context, survives reload) and keeps the
// current page as the post-login destination when the user is a guest.
export default function SaveButton({ hackathonId }) {
  const { user } = useAuth();
  const { savedIds, loading, save } = useRegistrations();
  const location = useLocation();
  const [state, setState] = useState({});
  if (!user) return <Link to="/login" state={{ from: location.pathname }} className="font-medium text-indigo-700 underline underline-offset-4">Đăng nhập để lưu</Link>;
  const saved = state.saved || savedIds.has(hackathonId);
  async function saveHackathon() {
    setState({ busy: true });
    try { await save(hackathonId); setState({ saved: true }); }
    catch (error) { setState(error.response?.status === 409 ? { saved: true } : { error: error.response?.data?.message || 'Không thể lưu. Hãy thử lại.' }); }
  }
  return <div>
    <button className="rounded-lg border border-indigo-700 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-50" disabled={state.busy || loading || saved} onClick={saveHackathon}>
      {state.busy ? 'Đang lưu…' : saved ? 'Đã lưu' : 'Lưu cuộc thi'}
    </button>
    {saved && <Link to="/my-hackathons" className="ml-3 text-sm font-medium underline underline-offset-4">Xem cuộc thi đã lưu</Link>}
    {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
  </div>;
}

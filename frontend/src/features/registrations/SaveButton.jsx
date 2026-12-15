import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { registrationsApi } from '../../api/registrations.js';
export default function SaveButton({ hackathonId }) {
  const { user } = useAuth();
  const [state, setState] = useState({});
  if (!user) return <Link to="/login" className="text-indigo-700 underline">Đăng nhập để lưu</Link>;
  async function save() {
    setState({ busy: true });
    try { await registrationsApi.create(hackathonId); setState({ saved: true }); }
    catch (error) { setState(error.response?.status === 409 ? { saved: true } : { error: error.response?.data?.message || 'Không thể lưu. Hãy thử lại.' }); }
  }
  return <div><button className="rounded border border-indigo-700 px-4 py-2 text-indigo-700 disabled:opacity-50" disabled={state.busy || state.saved} onClick={save}>{state.busy ? 'Đang lưu…' : state.saved ? 'Đã lưu' : 'Lưu cuộc thi'}</button>{state.saved && <Link to="/my-hackathons" className="ml-3 underline">Xem cuộc thi đã lưu</Link>}{state.error && <p role="alert">{state.error}</p>}</div>;
}

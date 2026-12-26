import { useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { updatePrivacy } from '../../api/profile.js';
import Button, { buttonClassName } from '../../components/Button.jsx';
import { Link } from 'react-router-dom';
import PrivacyControls from './PrivacyControls.jsx';
import ErrorMessage from '../../components/ErrorMessage.jsx';
import ConfirmAction from '../../components/ConfirmAction.jsx';

export default function PrivacyForm({ onSaved, onReload }) {
  const { profile, acceptProfile, sessionId, loadProfile, profileError, profileLoading } = useAuth();
  const [draft, setDraft] = useState(() => ({ ...profile.privacy }));
  const [busy, setBusy] = useState(false); const saving = useRef(false);
  const [error, setError] = useState(''); const [success, setSuccess] = useState(''); const [conflict, setConflict] = useState(false);
  const dirty = Object.keys(profile.privacy).some(key => draft[key] !== profile.privacy[key]);
  function change(key, value) { setDraft(old => ({ ...old, [key]: value })); setSuccess(''); }
  async function save(event) {
    event.preventDefault(); if (saving.current || conflict || !dirty) return;
    saving.current = true; setBusy(true); setError(''); setSuccess('');
    const token = sessionStorage.getItem('authToken'); const generation = sessionId.current;
    try {
      const value = await updatePrivacy({ revision: profile.revision, ...draft });
      if (acceptProfile(value, token, generation)) { setDraft({ ...value.privacy }); onSaved(value); setSuccess('Đã lưu quyền riêng tư.'); }
    } catch (e) {
      if (sessionId.current === generation && sessionStorage.getItem('authToken') === token) { setConflict(e.response?.status === 409); setError(e.response?.data?.message || 'Không thể lưu. Bản nháp vẫn được giữ.'); }
    } finally { saving.current = false; setBusy(false); }
  }
  return <form onSubmit={save} className="profile-card space-y-5" aria-busy={busy}>
    <h2 className="text-xl font-bold">Quyền riêng tư</h2><ErrorMessage message={error} />
    {success && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{success}</p>}
    {conflict && <div><ConfirmAction key={sessionId.current} variant="secondary" busy={profileLoading} icon="reset" title="Bỏ bản nháp quyền riêng tư?" description="Bản nháp thông tin cá nhân và quyền riêng tư sẽ bị bỏ để tải hồ sơ mới nhất." confirmLabel="Bỏ bản nháp và tải lại" onConfirm={async () => { const value = await loadProfile(); if (!value) throw new Error('Không tải được hồ sơ. Bản nháp vẫn được giữ. Hãy thử lại.'); setDraft({ ...value.privacy }); onReload(value); setConflict(false); setError(''); }}>Tải lại hồ sơ</ConfirmAction><ErrorMessage message={profileError} /></div>}
    <p className="text-sm text-slate-600">Người có quyền xem sẽ thấy thông tin hồ sơ và các liên kết công khai bạn đã khai báo. Email đăng nhập được giữ riêng tư. Hoạt động và thống kê chỉ chia sẻ trong đội chung hiện tại.</p>
    <PrivacyControls value={draft} onChange={change} disabled={busy} />
    <section className="rounded-xl bg-slate-50 p-4"><h3 className="font-semibold">Xem trước hồ sơ</h3><p className="mt-1 text-sm text-slate-600">{dirty ? 'Bạn có thay đổi chưa lưu. Hãy lưu để xem đúng hiệu lực của thiết lập mới.' : 'Bạn luôn có thể xem hồ sơ của mình. Thiết lập riêng tư áp dụng với người dùng khác.'}</p><Link to="/profile/preview" className={`${buttonClassName('secondary')} mt-3`}>Xem trước hồ sơ đã lưu</Link></section>
    {dirty && <p role="status" className="text-sm text-amber-800">Có thay đổi chưa lưu</p>}
    <div className="profile-form-actions"><Button type="submit" busy={busy} disabled={busy || conflict || !dirty}>Lưu quyền riêng tư</Button><Button variant="ghost" disabled={busy} onClick={() => { setDraft({ ...profile.privacy }); setError(''); setSuccess(''); setConflict(false); }}>Hủy</Button></div>
  </form>;
}

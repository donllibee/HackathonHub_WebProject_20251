import PageHeader from '../components/PageHeader.jsx';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { updateProfile } from '../api/profile.js';
import { Link } from 'react-router-dom';
import PrivacyForm from '../features/profile/PrivacyForm.jsx';
import { ProfileHeader, ProfilePortfolio } from '../features/profile/ProfileUI.jsx';
import { buttonClassName } from '../components/Button.jsx';
import Button from '../components/Button.jsx';
import Loading from '../components/Loading.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ConfirmAction from '../components/ConfirmAction.jsx';
import ProfileFields from '../features/profile/ProfileFields.jsx';
import { errorsFor } from '../features/profile/profileForm.js';
import ProfileStatistics from '../features/profile/ProfileStatistics.jsx';
import { validatePatch } from '../features/profile/profileValidation.js';


const clone = value => structuredClone(value);

export default function Profile() {
  const { user, profile, profileLoading, profileError, loadProfile, acceptProfile, sessionId } = useAuth();
  const isAdmin = user.role === 'admin';
  const [selectedTab, setTab] = useState('overview'); const [draft, setDraft] = useState(null);
  const tab = ['overview', 'edit', 'privacy'].includes(selectedTab) ? selectedTab : 'overview';
  const [errors, setErrors] = useState({}); const [error, setError] = useState(''); const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false); const [conflict, setConflict] = useState(false);
  const [skill, setSkill] = useState(''); const [skillError, setSkillError] = useState('');
  const request = useRef(null); const saving = useRef(false); const nameInput = useRef(null);
  useEffect(() => {
    request.current?.abort(); saving.current = false;
    setDraft(null); setBusy(false); setError(''); setSuccess(''); setConflict(false); setErrors({}); setSkill(''); setSkillError(''); setTab('overview');
  }, [user._id, sessionId.current]);
  useEffect(() => { if (profile?._id === user._id && !draft) setDraft(clone(profile)); }, [profile, draft, user._id]);
  useEffect(() => () => request.current?.abort(), []);
  function edit() { setTab('edit'); setTimeout(() => nameInput.current?.focus(), 0); }
  function change(key, value) {
    setDraft(old => key === 'name' ? { ...old, name: value } : { ...old, profile: { ...old.profile, [key]: value } });
    setErrors(old => ({ ...old, [key]: '' })); setSuccess('');
  }
  function cancel() { setDraft(clone(profile)); setErrors({}); setError(''); setConflict(false); setSkill(''); setSkillError(''); setTab('overview'); }
  async function save(event) {
    event.preventDefault(); if (saving.current || conflict) return;
    const nextErrors = isAdmin ? (!draft.name.trim() || draft.name.trim().length > 100 ? { name: 'Nhập họ tên từ 1 đến 100 ký tự.' } : {}) : errorsFor(draft); setErrors(nextErrors); setError(''); setSuccess('');
    if (Object.keys(nextErrors).length) return;
    if (!isAdmin && skill.trim()) { setSkillError('Hãy thêm hoặc xóa nội dung kỹ năng đang nhập trước khi lưu.'); return; }
    const body = { revision: draft.revision, name: draft.name, profile: draft.profile };
    if (isAdmin) {
      delete body.name;
      delete body.profile;
      if (draft.name !== profile.name) body.name = draft.name;
      if (draft.profile.avatarColor !== profile.profile.avatarColor) body.profile = { avatarColor: draft.profile.avatarColor };
      if (Object.keys(body).length === 1) { setSuccess('Không có thay đổi cần lưu.'); return; }
    }
    try { validatePatch(body); } catch { setError('Vui lòng kiểm tra thông tin hồ sơ.'); return; }
    saving.current = true; setBusy(true);
    const token = sessionStorage.getItem('authToken'); const generation = sessionId.current;
    const controller = new AbortController(); request.current = controller;
    try {
      const value = await updateProfile(body, controller.signal);
      if (!controller.signal.aborted && acceptProfile(value, token, generation)) { setDraft(clone(value)); setSuccess('Đã lưu hồ sơ.'); }
    } catch (e) {
      if (!controller.signal.aborted && sessionStorage.getItem('authToken') === token && sessionId.current === generation) {
        setConflict(e.response?.status === 409);
        setError(e.response?.data?.message || 'Không thể lưu hồ sơ. Dữ liệu bạn nhập vẫn được giữ lại.');
      }
    } finally { saving.current = false; if (!controller.signal.aborted) setBusy(false); }
  }
  if (profile?._id !== user._id || draft?._id !== user._id) return <section className="profile-page profile-card space-y-4"><PageHeader title="Hồ sơ" />{profileError ? <ErrorMessage message={profileError} onRetry={loadProfile} /> : <Loading>Đang tải hồ sơ…</Loading>}</section>;
  const data = profile.profile;
  return <section className="profile-page space-y-6">
    {isAdmin ? <PageHeader eyebrow="Tài khoản quản trị viên" title="Hồ sơ cá nhân" /> : <ProfileHeader name={profile.name} profile={data} owner admin={user.role === 'admin'} personalOnly={user.role === 'admin'} actions={<><Link className={buttonClassName('secondary')} to="/profile/preview">Xem trước hồ sơ</Link><Button onClick={edit} disabled={busy}>Chỉnh sửa hồ sơ</Button></>} />}
    {!isAdmin && <nav aria-label="Các mục hồ sơ" className="profile-tabs">{[['overview', 'Tổng quan'], ['edit', 'Thông tin cá nhân'], ...(user.role === 'user' ? [['privacy', 'Quyền riêng tư']] : [])].map(([key, title]) => <button key={key} type="button" aria-current={tab === key ? 'page' : undefined} onClick={() => setTab(key)}>{title}</button>)}</nav>}
    {success && <p role="status" className="rounded-lg bg-emerald-50 p-4 text-emerald-800">{success}</p>}
    {!isAdmin && <div hidden={tab !== 'privacy'}><PrivacyForm onReload={value => setDraft(clone(value))} key={`${user._id}:${sessionId.current}`} onSaved={value => setDraft(old => ({ ...old, revision: value.revision, privacy: value.privacy }))} /></div>}
    {!isAdmin && tab === 'overview' ? <div className="space-y-5"><ProfilePortfolio profile={data} email={profile.email} owner /><ProfileStatistics key={`${user._id}:${sessionId.current}`} /></div> : isAdmin || tab === 'edit' ? <form noValidate onSubmit={save} className={isAdmin ? "space-y-6" : "profile-editor space-y-6"} aria-busy={busy}>
      <ErrorMessage message={error} />
      {conflict && <div className="rounded-lg border border-amber-300 bg-amber-50 p-4"><p>Hồ sơ đã thay đổi ở nơi khác. Bản nháp vẫn được giữ. Tải lại sẽ bỏ bản nháp hiện tại.</p><ConfirmAction key={sessionId.current} variant="secondary" busy={profileLoading} icon="reset" title="Bỏ bản nháp hồ sơ?" description="Các thay đổi chưa lưu sẽ bị bỏ. Hồ sơ sẽ được thay bằng dữ liệu mới nhất đã lưu." confirmLabel="Bỏ bản nháp và tải lại" onConfirm={async () => { const value = await loadProfile(); if (!value) throw new Error('Không tải được hồ sơ. Bản nháp vẫn được giữ. Hãy thử lại.'); setDraft(clone(value)); setConflict(false); setError(''); }}>Tải lại hồ sơ</ConfirmAction>{profileError && <ErrorMessage message={profileError} />}</div>}
      <fieldset disabled={busy} className="space-y-6">
        <ProfileFields group={isAdmin ? 'admin' : 'all'} draft={draft} change={change} errors={errors} setErrors={setErrors} skill={skill} setSkill={setSkill} skillError={skillError} setSkillError={setSkillError} nameInput={nameInput} profile={profile} user={user} />
        <div className="profile-form-actions"><Button type="submit" busy={busy} disabled={busy || conflict}>Lưu thay đổi</Button><Button variant="ghost" onClick={cancel}>Hủy</Button></div>
      </fieldset>
    </form> : null}

  </section>;
}

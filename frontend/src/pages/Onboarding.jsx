import PageHeader from '../components/PageHeader.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { updateProfile, updatePrivacy, completeOnboarding } from '../api/profile.js';
import ProfileFields from '../features/profile/ProfileFields.jsx';
import PrivacyControls, { visibilityLabels } from '../features/profile/PrivacyControls.jsx';
import { resumeStep, stepErrors, onboardingDestination } from '../features/profile/onboarding.js';
import { roleLabels, experienceLabels } from '../features/profile/profileLabels.js';
import AvailabilityBadge from '../features/profile/AvailabilityBadge.jsx';
import Avatar from '../components/Avatar.jsx';
import Button, { buttonClassName } from '../components/Button.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import ConfirmAction from '../components/ConfirmAction.jsx';
import Loading from '../components/Loading.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import ThemeToggle from '../features/theme/ThemeToggle.jsx';
import { ManagementIcon } from '../components/AdminManagementUI.jsx';
import '../features/profile/onboarding.css';
const titles = ['Cá nhân', 'Chuyên môn', 'Kết nối', 'Xác nhận'];
export default function Onboarding() {
  const { user, sessionId } = useAuth(); const location = useLocation();
  if (user.onboardingCompleted === true) return <Navigate to={onboardingDestination(location.state?.from)} replace />;
  return <OnboardingWizard key={`${user._id}:${sessionId.current}`} />;
}
function OnboardingWizard() {
  const { user, profile, acceptProfile, loadProfile, profileError, profileLoading, logout, sessionId } = useAuth();
  const navigate = useNavigate(); const location = useLocation();
  const [draft, setDraft] = useState(null); const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({}); const [error, setError] = useState(''); const [conflict, setConflict] = useState(false); const [busy, setBusy] = useState(false);
  const [skill, setSkill] = useState(''); const [skillError, setSkillError] = useState('');
  const saving = useRef(false); const request = useRef(null);
  useEffect(() => { if (!draft && profile?._id === user._id) { setDraft(structuredClone(profile)); setStep(resumeStep(profile)); } }, [draft, profile, user._id]);
  useEffect(() => () => request.current?.abort(), []);
  function change(key, value) { setDraft(old => key === 'name' ? { ...old, name: value } : { ...old, profile: { ...old.profile, [key]: value } }); setErrors(old => ({ ...old, [key]: '' })); }
  async function submit(event) {
    event.preventDefault(); if (saving.current || conflict) return;
    const nextErrors = step === 4 ? {} : stepErrors(draft, step); setErrors(nextErrors); setError('');
    if (nextErrors.skills) setSkillError(nextErrors.skills);
    if (Object.keys(nextErrors).length) return;
    if (step === 2 && skill.trim()) { setSkillError('Hãy thêm hoặc xóa kỹ năng đang nhập trước khi tiếp tục.'); return; }
    saving.current = true; setBusy(true);
    const controller = new AbortController(); request.current = controller;
    const token = sessionStorage.getItem('authToken'); const generation = sessionId.current;
    const accept = value => !controller.signal.aborted && acceptProfile(value, token, generation);
    try {
      if (step === 4) {
        const value = await completeOnboarding(draft.revision, controller.signal);
        if (accept(value)) { setDraft(null); navigate(onboardingDestination(location.state?.from), { replace: true, state: { onboardingWelcome: true } }); }
      } else {
        const keys = step === 1 ? ['avatarColor', 'headline', 'organization', 'major', 'location'] : step === 2 ? ['preferredRole', 'experienceLevel', 'skills', 'bio'] : ['availability', 'socialLinks'];
        const body = { revision: draft.revision, profile: Object.fromEntries(keys.map(key => [key, draft.profile[key]])), ...(step === 1 ? { name: draft.name } : {}) };
        let value = await updateProfile(body, controller.signal);
        if (!accept(value)) return;
        const saved = value;
        setDraft(old => ({ ...old, revision: saved.revision, name: step === 1 ? saved.name : old.name, profile: { ...old.profile, ...Object.fromEntries(keys.map(key => [key, saved.profile[key]])) } }));
        if (step === 3) {
          value = await updatePrivacy({ revision: value.revision, ...draft.privacy }, controller.signal);
          if (!accept(value)) return;
          setDraft(old => ({ ...old, revision: value.revision, privacy: value.privacy }));
        }
        setStep(old => old + 1);
      }
    } catch (e) {
      if (!controller.signal.aborted && sessionId.current === generation && sessionStorage.getItem('authToken') === token) { setConflict(e.response?.status === 409); setError(e.response?.data?.message || 'Không thể lưu. Bản nháp vẫn được giữ, hãy thử lại.'); }
    } finally { saving.current = false; if (!controller.signal.aborted) setBusy(false); }
  }
  return <div className="onboarding-page astroship-scope min-h-screen bg-hh-canvas">
    <header className="border-b border-hh-border bg-hh-panel">
      <div className="onboarding-header mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <BrandLogo className="w-48" />
        <nav aria-label="Tài khoản" className="onboarding-account flex items-center gap-1 sm:gap-2">
          <ThemeToggle className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100" labelClassName="sr-only" />
          <Link className={buttonClassName('ghost')} to="/account/security"><ManagementIcon name="security" />Bảo mật tài khoản</Link>
          <Button variant="ghost" onClick={logout}><ManagementIcon name="logout" />Đăng xuất</Button>
        </nav>
      </div>
    </header>
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:space-y-8 sm:px-6 sm:py-10">
      <PageHeader title="Hoàn thiện hồ sơ của bạn" description="Chia sẻ thông tin cốt lõi để bắt đầu cộng tác. Các liên kết và thiết lập chia sẻ đều do bạn lựa chọn." />
      <ol aria-label="Các bước hoàn thiện hồ sơ" className="onboarding-stepper">{titles.map((title, index) => {
        const completed = step > index + 1;
        const active = step === index + 1;
        return <li key={title} aria-current={active ? 'step' : undefined} className={`onboarding-step ${completed ? 'is-complete' : active ? 'is-active' : ''}`}>
          <span className="onboarding-step-circle" aria-hidden="true">{completed ? <ManagementIcon name="check" /> : index + 1}</span>
          <span className="onboarding-step-label">{title}</span>
          <span className="sr-only">{completed ? ' — Đã hoàn thành' : active ? ' — Hiện tại' : ' — Sắp tới'}</span>
        </li>;
      })}</ol>
    {!draft ? <>{profileError ? <ErrorMessage message={profileError} onRetry={loadProfile} /> : <Loading>Đang tải tiến độ đã lưu…</Loading>}</> : <form noValidate onSubmit={submit} aria-busy={busy} className="space-y-5"><ErrorMessage message={error} />
      {conflict && <section className="rounded-xl border border-amber-200 bg-amber-50 p-4"><p>Hồ sơ đã thay đổi. Bản nháp vẫn được giữ. Tải lại sẽ dùng dữ liệu mới nhất và bỏ thay đổi chưa lưu.</p><ConfirmAction key={sessionId.current} variant="secondary" busy={profileLoading} icon="reset" title="Bỏ bản nháp và tải lại?" description="Các thay đổi chưa lưu sẽ bị bỏ. Bạn sẽ tiếp tục từ tiến độ mới nhất đã lưu." confirmLabel="Bỏ bản nháp và tải lại" onConfirm={async () => { const value = await loadProfile(); if (!value) throw new Error('Không tải được hồ sơ. Bản nháp vẫn được giữ. Hãy thử lại.'); setDraft(structuredClone(value)); setStep(resumeStep(value)); setConflict(false); setError(''); setErrors({}); setSkill(''); setSkillError(''); }}>Tải lại để tiếp tục</ConfirmAction><ErrorMessage message={profileError} /></section>}
      <fieldset disabled={busy} className="space-y-5">{step < 4 ? <><ProfileFields group={step === 1 ? 'personal' : step === 2 ? 'professional' : 'connections'} draft={draft} change={change} errors={errors} setErrors={setErrors} skill={skill} setSkill={setSkill} skillError={skillError} setSkillError={setSkillError} showAccountFields={false} requiredKeys={['headline', 'organization', 'bio', 'preferredRole', 'experienceLevel']} validate={value => stepErrors(value, step)} />{step === 3 && <section className="rounded-xl border border-slate-200 bg-white p-6"><PrivacyControls value={draft.privacy} onChange={(key, value) => setDraft(old => ({ ...old, privacy: { ...old.privacy, [key]: value } }))} disabled={busy} /></section>}</> : <section className="profile-card space-y-5"><h2 className="profile-section-title">Kiểm tra thông tin của bạn</h2><div className="flex items-center gap-4"><Avatar name={draft.name} color={draft.profile.avatarColor} size="lg" /><div className="min-w-0"><h3 className="break-words text-xl font-bold">{draft.name}</h3><p className="break-words">{draft.profile.headline}</p><p className="break-words text-slate-600">{draft.profile.organization}</p></div></div><p>{roleLabels[draft.profile.preferredRole]} · {experienceLabels[draft.profile.experienceLevel]}</p><ul className="flex flex-wrap gap-2">{draft.profile.skills.map(value => <li key={value} className="max-w-full break-words rounded-full bg-indigo-50 px-3 py-1 text-indigo-900">{value}</li>)}</ul><p className="whitespace-pre-wrap break-words">{draft.profile.bio}</p><AvailabilityBadge value={draft.profile.availability} /><p>Khả năng hiển thị: {visibilityLabels[draft.privacy.visibility]}</p><p className="text-sm text-slate-600">Bạn có thể chỉnh sửa thông tin hồ sơ bất cứ lúc nào sau khi hoàn tất.</p></section>}
      <div className="onboarding-actions flex flex-wrap items-center justify-between gap-3 border-t border-hh-border pt-5">{step > 1 && <Button variant="secondary" className="w-full sm:w-auto" onClick={() => { setStep(old => old - 1); setErrors({}); setError(''); }}><ManagementIcon name="arrowLeft" />Quay lại</Button>}<Button type="submit" className="w-full sm:ml-auto sm:w-auto" busy={busy} disabled={busy || conflict}>{step === 4 ? 'Bắt đầu khám phá' : 'Tiếp tục'}<ManagementIcon name="arrowRight" /></Button></div></fieldset></form>}
    </main>
  </div>;
}

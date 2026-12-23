import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { teamsApi } from '../api/teams.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { myTasksReturn } from '../features/tasks/myTasksNavigation.js';
import ProfileLink from '../components/ProfileLink.jsx';
import Avatar from '../components/Avatar.jsx';
import Loading from '../components/Loading.jsx';
import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import EmptyState from '../components/EmptyState.jsx';

import { taskStatuses as statuses, taskStatusMeta as statusMeta } from '../features/tasks/taskStatus.js';
const navButtonClass = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-medium text-indigo-700 no-underline motion-safe:transition-colors hover:border-indigo-300 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

function formatCountdown(expiresAt, nowMs) {
  if (!expiresAt) return '00:00';
  const remainingSec = Math.max(0, Math.floor((new Date(expiresAt).getTime() - nowMs) / 1000));
  const min = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const sec = String(remainingSec % 60).padStart(2, '0');
  return `${min}:${sec}`;
}

export default function TeamDetail() {
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = myTasksReturn(location.state?.fromMyTasks);
  const { id } = useParams(), { user } = useAuth();
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState(null);
  const [editorAssigneeId, setEditorAssigneeId] = useState('');
  const [assigneePickerOpen, setAssigneePickerOpen] = useState(false);
  const [memberAction, setMemberAction] = useState(null);
  const [reassignTo, setReassignTo] = useState('');
  const [taskQuery, setTaskQuery] = useState(''), [assigneeFilter, setAssigneeFilter] = useState(''), [overdueOnly, setOverdueOnly] = useState(false);
  const [inviteState, setInviteState] = useState({ hasActiveCode: false, expiresAt: null, code: '' });
  const [inviteBusy, setInviteBusy] = useState(false), [inviteError, setInviteError] = useState(''), [copied, setCopied] = useState(false);
  const [joinRequests, setJoinRequests] = useState([]), [joinReqError, setJoinReqError] = useState(''), [joinReqBusy, setJoinReqBusy] = useState(false);
  const [visibilityBusy, setVisibilityBusy] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reviewComments, setReviewComments] = useState({});
  const editorRef = useRef(null), editorSequence = useRef(0), pending = useRef(null);
  const taskFormRef = useRef(null), taskTitleRef = useRef(null), createButtonRef = useRef(null), editorTrigger = useRef(null), assigneePickerRef = useRef(null);
  const routeRef = useRef({ id });
  if (routeRef.current.id !== id) routeRef.current = { id };
  const editing = editor?.task;
  const leader = data?.team.leaderId === user?._id;
  const isPublic = data?.team.visibility === 'public';

  useEffect(() => {
    setData(null); setEditor(null); editorRef.current = null;
    setEditorAssigneeId(''); setAssigneePickerOpen(false);
    setMemberAction(null); setReassignTo('');
    pending.current = null; setBusy(false); setNotice('');
    setTaskQuery(''); setAssigneeFilter(''); setOverdueOnly(false);
    setInviteState({ hasActiveCode: false, expiresAt: null, code: '' });
    setInviteError(''); setCopied(false); setReviewComments({});
    setJoinRequests([]); setJoinReqError('');
  }, [id]);
  useEffect(() => {
    const controller = new AbortController(); setError('');
    Promise.all([teamsApi.detail(id, controller.signal), teamsApi.tasks(id, controller.signal)]).then(([team, tasks]) => { if (!controller.signal.aborted) setData({ team, tasks }); }).catch(e => { if (!controller.signal.aborted) setError(e.response?.data?.message || 'Không tải được đội.'); });
    return () => controller.abort();
  }, [id, revision]);
  useEffect(() => {
    if (!leader || isPublic || !teamsApi.inviteStatus) return;
    const controller = new AbortController();
    teamsApi.inviteStatus(id, controller.signal)
      .then(result => {
        if (!controller.signal.aborted && result) {
          setInviteState(prev => ({
            hasActiveCode: result.hasActiveCode,
            expiresAt: result.expiresAt,
            code: prev.expiresAt === result.expiresAt ? prev.code : '',
          }));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [id, leader, isPublic]);
  useEffect(() => {
    if (!leader || !isPublic || !teamsApi.joinRequests) return;
    const controller = new AbortController();
    setJoinReqError('');
    teamsApi.joinRequests(id, controller.signal)
      .then(list => { if (!controller.signal.aborted && Array.isArray(list)) setJoinRequests(list); })
      .catch(e => { if (!controller.signal.aborted) setJoinReqError(e.response?.data?.message || 'Không tải được yêu cầu tham gia.'); });
    return () => controller.abort();
  }, [id, leader, isPublic, revision]);
  useEffect(() => {
    if (!inviteState.expiresAt) return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [inviteState.expiresAt]);
  useEffect(() => {
    if (!editor) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    taskFormRef.current?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
    taskTitleRef.current?.focus({ preventScroll: true });
  }, [editor]);

  useEffect(() => {
    if (!assigneePickerOpen) return;
    const onPointerDown = event => {
      if (assigneePickerRef.current && !assigneePickerRef.current.contains(event.target)) setAssigneePickerOpen(false);
    };
    const onKeyDown = event => {
      if (event.key === 'Escape') setAssigneePickerOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [assigneePickerOpen]);

  useEffect(() => {
    if (!memberAction) return;
    const onKeyDown = event => {
      if (event.key === 'Escape' && !busy) setMemberAction(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [memberAction, busy]);

  function openLeaveModal() {
    setReassignTo(data?.team.leaderId || '');
    setMemberAction({ type: 'leave', member: user });
  }
  function openRemoveModal(member) {
    setReassignTo(data?.team.leaderId || '');
    setMemberAction({ type: 'remove', member });
  }
  function openDeleteModal() {
    setMemberAction({ type: 'delete', member: user });
  }
  async function confirmMemberAction() {
    if (!memberAction || pending.current) return;
    const { type, member } = memberAction;
    if (type === 'leave' || type === 'delete') {
      const request = routeRef.current; pending.current = request;
      setBusy(true); setError(''); setNotice('');
      try {
        if (type === 'delete') await teamsApi.destroy(id);
        else await teamsApi.leave(id, reassignTo || undefined);
        if (routeRef.current !== request) return;
        setMemberAction(null);
        navigate('/teams', { replace: true });
      } catch (e) {
        if (routeRef.current === request) setError(e.response?.data?.message || (type === 'delete' ? 'Không thể xóa đội.' : 'Không thể rời khỏi nhóm.'));
      } finally {
        if (pending.current === request) { pending.current = null; setBusy(false); }
      }
      return;
    }
    act(
      () => teamsApi.remove(id, member._id, reassignTo || undefined),
      () => setMemberAction(null),
      `Đã xóa ${member.name} khỏi nhóm.`
    );
  }

  function openEditor(task, trigger) {
    const next = { key: ++editorSequence.current, task };
    editorTrigger.current = trigger; editorRef.current = next; setEditor(next);
    setEditorAssigneeId(task?.assigneeId || user?._id || data?.team.leaderId || '');
    setAssigneePickerOpen(false);
  }
  function closeEditor(key) {
    if (editorRef.current?.key !== key) return;
    editorRef.current = null; setEditor(null);
    setAssigneePickerOpen(false);
    const trigger = editorTrigger.current;
    (trigger?.isConnected ? trigger : createButtonRef.current)?.focus();
  }
  async function act(action, onDone, successMessage = '') {
    if (pending.current) return;
    const request = routeRef.current; pending.current = request;
    setBusy(true); setError(''); setNotice('');
    try {
      await action();
      if (routeRef.current !== request) return;
      if (successMessage) setNotice(successMessage);
      onDone?.(); setRevision(v => v + 1);
    }
    catch (e) { if (routeRef.current === request) setError(e.response?.data?.message || 'Không kết nối được máy chủ.'); }
    finally { if (pending.current === request) { pending.current = null; setBusy(false); } }
  }
  function submitReview(task, decision) {
    const comment = (reviewComments[task._id] || '').trim();
    if (!comment) {
      setError('Vui lòng nhập nhận xét trước khi chấp nhận hoặc không chấp nhận công việc.');
      return;
    }
    act(
      () => teamsApi.reviewTask(id, task._id, decision, comment),
      () => setReviewComments(prev => ({ ...prev, [task._id]: '' })),
      decision === 'approve'
        ? `Đã duyệt hoàn thành công việc “${task.title}”.`
        : `Đã trả công việc “${task.title}” về Đang thực hiện kèm nhận xét.`
    );
  }
  async function generateInvite() {
    if (inviteBusy) return;
    setInviteBusy(true); setInviteError(''); setCopied(false);
    try {
      const result = await teamsApi.createInvite(id);
      setInviteState({ hasActiveCode: true, expiresAt: result.expiresAt, code: result.inviteCode });
      setNowMs(Date.now());
    } catch (e) {
      setInviteError(e.response?.data?.message || 'Không thể tạo mã mời.');
    } finally {
      setInviteBusy(false);
    }
  }
  async function revokeInvite() {
    if (inviteBusy) return;
    setInviteBusy(true); setInviteError(''); setCopied(false);
    try {
      await teamsApi.revokeInvite(id);
      setInviteState({ hasActiveCode: false, expiresAt: null, code: '' });
    } catch (e) {
      setInviteError(e.response?.data?.message || 'Không thể hủy mã mời.');
    } finally {
      setInviteBusy(false);
    }
  }
  async function copyInvite() {
    if (!inviteState.code) return;
    try {
      await navigator.clipboard.writeText(inviteState.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setInviteError('Không thể tự động sao chép. Hãy chọn và copy mã thủ công.');
    }
  }

  async function toggleVisibility(nextVisibility) {
    if (visibilityBusy || nextVisibility === data?.team.visibility) return;
    setVisibilityBusy(true); setError(''); setNotice('');
    try {
      await teamsApi.updateVisibility(id, nextVisibility);
      if (nextVisibility === 'public') setInviteState({ hasActiveCode: false, expiresAt: null, code: '' });
      setNotice(nextVisibility === 'public' ? 'Đã chuyển đội sang Công khai.' : 'Đã chuyển đội sang Riêng tư.');
      setRevision(v => v + 1);
    } catch (e) {
      setError(e.response?.data?.message || 'Không thể đổi loại đội.');
    } finally {
      setVisibilityBusy(false);
    }
  }
  async function handleJoinRequest(request, decision) {
    if (joinReqBusy) return;
    setJoinReqBusy(true); setJoinReqError(''); setNotice('');
    try {
      await teamsApi.reviewJoinRequest(id, request._id, decision);
      setNotice(decision === 'approve'
        ? `Đã chấp nhận ${request.user?.name || 'thành viên'} vào đội.`
        : `Đã từ chối yêu cầu của ${request.user?.name || 'người dùng'}.`);
      setRevision(v => v + 1);
    } catch (e) {
      setJoinReqError(e.response?.data?.message || 'Không thể xử lý yêu cầu tham gia.');
    } finally {
      setJoinReqBusy(false);
    }
  }

  const inviteActive = Boolean(inviteState.hasActiveCode && inviteState.expiresAt && new Date(inviteState.expiresAt).getTime() > nowMs);
  const pendingJoinRequests = joinRequests.filter(item => item.status === 'pending');
  const totalTasks = data?.tasks.length || 0;
  const doneTasks = data?.tasks.filter(task => task.status === 'done').length || 0;
  const pendingReviewTasks = data?.tasks.filter(task => task.status === 'in_review') || [];
  const progress = totalTasks ? Math.round(doneTasks / totalTasks * 100) : 0;
  const now = new Date();
  const normalizedQuery = taskQuery.trim().toLowerCase();
  const hasFilter = Boolean(normalizedQuery || assigneeFilter || overdueOnly);
  const filteredTasks = (data?.tasks || []).filter(task =>
    (!normalizedQuery || task.title.toLowerCase().includes(normalizedQuery)) &&
    (!assigneeFilter || task.assigneeId === assigneeFilter) &&
    (!overdueOnly || (task.status !== 'done' && new Date(task.dueDate) < now)));
  function resetFilters() { setTaskQuery(''); setAssigneeFilter(''); setOverdueOnly(false); }
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link className={navButtonClass} to={returnTo || "/teams"}>{returnTo ? "← Công việc" : "← Đội thi"}</Link>
    </div>
    {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">{notice}</p>}
    {error && <ErrorMessage message={error} onRetry={() => setRevision(v => v + 1)} />}
    {!data ? !error && <Loading /> : <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="break-words text-2xl font-bold sm:text-3xl">{data.team.name}</h1>
            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${isPublic ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-slate-100 text-slate-700 ring-slate-200'}`}>
              {isPublic ? 'Công khai' : 'Riêng tư'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {data.team.hackathon?.title}
            {data.team.hackathon?.archived && <span className="ml-2 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Đã lưu trữ</span>}
          </p>
        </div>
        {leader && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="group" aria-label="Chế độ đội">
            <button
              type="button"
              disabled={visibilityBusy}
              aria-pressed={!isPublic}
              onClick={() => toggleVisibility('private')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold motion-safe:transition-colors disabled:opacity-50 ${!isPublic ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              Riêng tư
            </button>
            <button
              type="button"
              disabled={visibilityBusy}
              aria-pressed={isPublic}
              onClick={() => toggleVisibility('public')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold motion-safe:transition-colors disabled:opacity-50 ${isPublic ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              Công khai
            </button>
          </div>
        )}
      </div>
      {leader && pendingReviewTasks.length > 0 && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 shadow-sm">
          <div>
            <p className="font-bold">Có {pendingReviewTasks.length} công việc đang chờ bạn duyệt hoàn thành</p>
            <p className="mt-0.5 text-xs text-amber-800">Thành viên đã báo xong việc. Hãy xem cột “Chờ duyệt” và để lại nhận xét khi chấp nhận hoặc yêu cầu làm lại.</p>
          </div>
          <span className="inline-flex rounded-full bg-amber-200/80 px-3 py-1 text-xs font-bold text-amber-900">{pendingReviewTasks.length} chờ duyệt</span>
        </div>
      )}
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Thành viên</h2>
          {!leader ? (
            <button
              type="button"
              disabled={busy}
              onClick={openLeaveModal}
              className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-50"
            >
              Rời khỏi nhóm
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={openDeleteModal}
              className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-50"
            >
              Xóa đội
            </button>
          )}
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {data.team.members.map(member => <div key={member._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
            <span className="min-w-0 break-all text-sm">
              <ProfileLink member={member} />
              {member.email && <span className="text-slate-600"> · {member.email}</span>}
              {member._id === data.team.leaderId && <span className="ml-1.5 inline-flex rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-800">(Trưởng nhóm)</span>}
            </span>
            {leader && member._id !== data.team.leaderId && <button type="button" className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50" disabled={busy} onClick={() => openRemoveModal(member)}>Xóa thành viên</button>}
          </div>)}
        </div>
        {leader && !isPublic && (
          <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">Mã mời vào đội</h3>
              {inviteActive && (
                <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-emerald-800">
                  Còn {formatCountdown(inviteState.expiresAt, nowMs)}
                </span>
              )}
            </div>
            {inviteActive && inviteState.code && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg border border-indigo-200 bg-white px-3.5 py-2.5">
                <code className="select-all text-base font-bold tracking-widest text-indigo-800">{inviteState.code}</code>
                <button type="button" onClick={copyInvite} className="ml-auto rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100">
                  {copied ? 'Đã sao chép ✓' : 'Sao chép'}
                </button>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button busy={inviteBusy} onClick={generateInvite} className="px-4 py-2 text-sm">
                {inviteActive ? 'Tạo mã mới' : 'Tạo mã mời'}
              </Button>
              {inviteActive && (
                <button type="button" disabled={inviteBusy} onClick={revokeInvite} className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-50">
                  Hủy mã mời
                </button>
              )}
            </div>
            {inviteError && <ErrorMessage message={inviteError} />}
          </div>
        )}
        {leader && isPublic && (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">Yêu cầu tham gia đội</h3>
              <span className="inline-flex shrink-0 items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                {pendingJoinRequests.length} chờ duyệt
              </span>
            </div>
            {joinReqError && <ErrorMessage message={joinReqError} />}
            {!joinRequests.length ? (
              <p className="rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">Chưa có yêu cầu tham gia nào.</p>
            ) : (
              <ul className="space-y-2">
                {joinRequests.map(reqItem => (
                  <li key={reqItem._id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        {reqItem.user ? <ProfileLink member={reqItem.user} /> : <span className="font-semibold">Người dùng</span>}
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${reqItem.status === 'pending' ? 'bg-amber-50 text-amber-800 ring-amber-200' : reqItem.status === 'approved' ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200'}`}>
                          {reqItem.status === 'pending' ? 'Chờ duyệt' : reqItem.status === 'approved' ? 'Đã chấp nhận' : 'Đã từ chối'}
                        </span>
                      </div>
                      {reqItem.message && <p className="whitespace-pre-wrap break-words text-xs text-slate-600">“{reqItem.message}”</p>}
                      <p className="text-[11px] text-slate-400">{new Date(reqItem.createdAt).toLocaleString('vi-VN')}</p>
                    </div>
                    {reqItem.status === 'pending' && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={joinReqBusy}
                          onClick={() => handleJoinRequest(reqItem, 'approve')}
                          className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                        >
                          Chấp nhận
                        </button>
                        <button
                          type="button"
                          disabled={joinReqBusy}
                          onClick={() => handleJoinRequest(reqItem, 'reject')}
                          className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          Từ chối
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold">Tiến độ: {doneTasks}/{totalTasks} hoàn thành ({progress}%)</span>
          {leader && <Button ref={createButtonRef} onClick={event => openEditor(null, event.currentTarget)}>+ Tạo Task</Button>}
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true"><div className="h-full bg-indigo-700 motion-safe:transition-all" style={{ width: `${progress}%` }} /></div>
      </div>
      {leader && editor && (() => {
        const orderedMembers = [
          ...data.team.members.filter(m => m._id === user?._id),
          ...data.team.members.filter(m => m._id !== user?._id),
        ];
        const currentAssigneeId = editorAssigneeId || editing?.assigneeId || user?._id || data.team.leaderId;
        const selectedMember = orderedMembers.find(m => m._id === currentAssigneeId) || orderedMembers[0];
        const assigneeLocked = editing?.status === 'done';
        return <form ref={taskFormRef} key={editor.key} className="grid min-w-0 scroll-mt-4 gap-3 rounded-xl border border-indigo-200 bg-white p-5 shadow-sm" onSubmit={e => {
          e.preventDefault(); if (pending.current) return;
          const input = Object.fromEntries(new FormData(e.currentTarget));
          if (!input.assigneeId && currentAssigneeId) input.assigneeId = currentAssigneeId;
          input.dueDate = new Date(input.dueDate).toISOString();
          if (editing && input.assigneeId && input.assigneeId !== editing.assigneeId && !window.confirm('Giao cho người khác sẽ đưa Task về Cần làm và xóa nhận xét duyệt cũ. Tiếp tục?')) return;
          const key = editor.key;
          act(() => teamsApi.saveTask(id, editing?._id, input), () => closeEditor(key));
        }}><h2 className="text-lg font-bold">{editing ? 'Sửa Task' : 'Tạo Task'}</h2>
          <label className="min-w-0 text-sm font-medium text-slate-700">Tiêu đề <Input ref={taskTitleRef} name="title" required maxLength={200} defaultValue={editing?.title || ''} /></label>
          <label className="min-w-0 text-sm font-medium text-slate-700">Mô tả <textarea className="mt-1 w-full min-w-0 rounded-lg border border-slate-300 p-3 font-normal" name="description" maxLength={10000} rows={3} defaultValue={editing?.description || ''} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="relative min-w-0" ref={assigneePickerRef}>
              <span className="block text-sm font-medium text-slate-700">Người nhận nhiệm vụ</span>
              <input type="hidden" name="assigneeId" value={selectedMember?._id || ''} />
              <button
                type="button"
                disabled={assigneeLocked}
                aria-haspopup="listbox"
                aria-expanded={assigneePickerOpen}
                onClick={() => setAssigneePickerOpen(open => !open)}
                className="mt-1 flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm text-slate-900 hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {selectedMember && <Avatar name={selectedMember.name} color={selectedMember.avatarColor} size="sm" />}
                  <span className="min-w-0 truncate font-medium">
                    {selectedMember ? selectedMember.name : 'Chọn người nhận'}
                    {selectedMember?._id === user?._id && <span className="ml-1.5 text-xs font-semibold text-indigo-700">(Bạn)</span>}
                  </span>
                </span>
                <span aria-hidden="true" className="shrink-0 text-xs text-slate-500">{assigneePickerOpen ? '▴' : '▾'}</span>
              </button>
              {assigneePickerOpen && !assigneeLocked && (
                <div
                  role="listbox"
                  aria-label="Bảng chọn người nhận nhiệm vụ"
                  className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                >
                  <div className="grid gap-1">
                    {orderedMembers.map(member => {
                      const selected = member._id === selectedMember?._id;
                      const isSelf = member._id === user?._id;
                      const isLeader = member._id === data.team.leaderId;
                      return (
                        <button
                          key={member._id}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          onClick={() => {
                            setEditorAssigneeId(member._id);
                            setAssigneePickerOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm motion-safe:transition-colors ${selected ? 'bg-indigo-50 text-indigo-900 ring-1 ring-indigo-200' : 'text-slate-700 hover:bg-slate-50'}`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Avatar name={member.name} color={member.avatarColor} size="sm" />
                            <span className="min-w-0">
                              <span className="flex flex-wrap items-center gap-1.5 font-medium text-slate-900">
                                <span className="truncate">{member.name}</span>
                                {isSelf && <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">Bạn</span>}
                                {isLeader && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">Trưởng nhóm</span>}
                              </span>
                              {member.email && <span className="block truncate text-xs text-slate-500">{member.email}</span>}
                            </span>
                          </span>
                          {selected && <span aria-hidden="true" className="shrink-0 font-bold text-indigo-700">✓</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <label className="min-w-0 text-sm font-medium text-slate-700">Hạn hoàn thành <input className="mt-1 w-full min-w-0 rounded-lg border border-slate-300 p-2.5 font-normal" name="dueDate" type="datetime-local" required defaultValue={editing ? new Date(new Date(editing.dueDate).getTime() - new Date(editing.dueDate).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''} /></label>
          </div>
          <div className="flex flex-wrap gap-3 pt-1"><Button type="submit" busy={busy}>Lưu Task</Button><Button variant="secondary" onClick={() => closeEditor(editor.key)}>Hủy</Button></div>
        </form>;
      })()}
      {totalTasks > 0 && <div className="grid min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
        <label className="min-w-0 text-sm">Tìm Task<Input value={taskQuery} onChange={e => setTaskQuery(e.target.value)} placeholder="Theo tiêu đề…" /></label>
        <label className="min-w-0 text-sm">Người được giao<Input as="select" value={assigneeFilter} onChange={e => setAssigneeFilter(e.target.value)}><option value="">Tất cả thành viên</option>{data.team.members.some(member => member._id === user?._id) && <option value={user._id}>Việc của tôi ({user.name})</option>}{data.team.members.filter(member => member._id !== user?._id).map(member => <option key={member._id} value={member._id}>{member.name}</option>)}</Input></label>
        <label className="flex items-center gap-2 self-end py-3 text-sm"><input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)} />Chỉ hiện quá hạn</label>
        <div className="flex items-end">{hasFilter && <Button variant="secondary" onClick={resetFilters}>Đặt lại</Button>}</div>
      </div>}
      {!totalTasks ? <EmptyState title="Đội chưa có Task." hint={leader ? 'Bấm “+ Tạo Task” để giao việc đầu tiên.' : 'Trưởng nhóm chưa tạo công việc nào.'} /> : !filteredTasks.length ? <div><EmptyState title="Không có Task nào khớp bộ lọc." /><Button variant="text" onClick={resetFilters}>Đặt lại bộ lọc</Button></div> : <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{Object.entries(statuses).map(([status, label]) => <section className="min-w-0 space-y-3 rounded-xl bg-slate-100/90 p-3.5" key={status}><h2 className="flex items-center justify-between gap-2 text-sm font-bold text-slate-800"><span className="inline-flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${statusMeta[status].dot}`} aria-hidden="true" />{label}</span><span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 shadow-sm">{filteredTasks.filter(task => task.status === status).length}</span></h2>{filteredTasks.filter(t => t.status === status).map(task => {
        const isAssignee = task.assigneeId === user?._id;
        return <article key={task._id} className="space-y-3 break-words rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="font-bold text-slate-900">{task.title}</h3>
          {task.description && <p className="whitespace-pre-wrap text-sm text-slate-600">{task.description}</p>}
          {task.status !== 'done' && task.lastReviewDecision === 'rejected' && task.reviewComment && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
              <p className="font-semibold">Nhận xét lần duyệt trước (yêu cầu chỉnh sửa):</p>
              <p className="mt-0.5 whitespace-pre-wrap">{task.reviewComment}</p>
            </div>
          )}
          {task.status === 'done' && task.reviewComment && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
              <p className="font-semibold">Nhận xét duyệt:</p>
              <p className="mt-0.5 whitespace-pre-wrap">{task.reviewComment}</p>
            </div>
          )}
          <div className="space-y-1 text-sm">
            {(() => {
              const assignee = task.assigneeId ? data.team.members.find(m => m._id === task.assigneeId) : null;
              if (assignee) return <p><ProfileLink member={assignee} /></p>;
              return <p className="inline-flex items-center gap-1.5 text-xs italic text-slate-500">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-[11px] font-bold not-italic text-slate-600" aria-hidden="true">?</span>
                <span>{task.formerAssigneeLabel || 'someone we used to know'}</span>
              </p>;
            })()}
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{new Date(task.dueDate).toLocaleString('vi-VN')}</span>
              {task.status !== 'done' && new Date(task.dueDate) < now && <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700 ring-1 ring-red-200">Quá hạn</span>}
            </div>
          </div>

          {task.status === 'todo' && (
            <div className="border-t border-slate-100 pt-2.5">
              {isAssignee ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => act(() => teamsApi.status(id, task._id, 'in_progress'), null, `Đã nhận việc “${task.title}”.`)}
                  className="w-full rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                >
                  Nhận việc
                </button>
              ) : (
                <p className="text-xs text-slate-500">Chờ người được giao nhận việc</p>
              )}
            </div>
          )}

          {task.status === 'in_progress' && (
            <div className="border-t border-slate-100 pt-2.5">
              {isAssignee ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => act(() => teamsApi.status(id, task._id, 'in_review'), null, `Đã gửi nhắc duyệt hoàn thành cho “${task.title}”.`)}
                  className="w-full rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                >
                  Gửi duyệt
                </button>
              ) : (
                <p className="text-xs text-slate-500">Đang được người nhận thực hiện</p>
              )}
            </div>
          )}

          {task.status === 'in_review' && (
            <div className="space-y-2 border-t border-slate-100 pt-2.5">
              {leader ? (
                <>
                  <label className="block text-xs font-medium text-slate-700">
                    Nhận xét duyệt (bắt buộc)
                    <textarea
                      rows={2}
                      maxLength={2000}
                      value={reviewComments[task._id] || ''}
                      onChange={e => setReviewComments(prev => ({ ...prev, [task._id]: e.target.value }))}
                      placeholder="Nhập nhận xét khi chấp nhận hoặc yêu cầu làm lại…"
                      className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-xs font-normal"
                    />
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => submitReview(task, 'approve')}
                      className="flex-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      Chấp nhận
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => submitReview(task, 'reject')}
                      className="flex-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      Không chấp nhận
                    </button>
                  </div>
                </>
              ) : (
                <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200">
                  Đang chờ Trưởng nhóm duyệt hoàn thành
                </p>
              )}
            </div>
          )}

          {leader && task.status === 'done' && <Button variant="secondary" busy={busy} onClick={() => {
            const isFormer = !task.assigneeId || !data.team.members.some(m => m._id === task.assigneeId);
            const message = isFormer
              ? 'Mở lại Task sẽ đưa về Đang thực hiện, giao lại cho Trưởng nhóm và xóa nhận xét duyệt cũ. Tiếp tục?'
              : 'Mở lại Task sẽ đưa về Đang thực hiện và xóa nhận xét duyệt cũ. Tiếp tục?';
            if (window.confirm(message)) {
              act(() => teamsApi.reopenTask(id, task._id), null, `Đã mở lại công việc “${task.title}”.`);
            }
          }}>Mở lại</Button>}
          {leader && <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-2"><Button variant="text" onClick={event => openEditor(task, event.currentTarget)}>Sửa</Button><Button variant="text" className="text-red-700 hover:text-red-800" disabled={busy} onClick={() => { if (window.confirm(`Xóa Task “${task.title}”? Thao tác không thể hoàn tác.`)) act(() => teamsApi.deleteTask(id, task._id)); }}>Xóa Task</Button></div>}
        </article>;
      })}</section>)}</div></>}
    </>}
    {memberAction && data && (() => {
      const targetId = memberAction.member?._id;
      const isLeave = memberAction.type === 'leave';
      const isDelete = memberAction.type === 'delete';
      const remainingMembers = data.team.members.filter(m => m._id !== targetId);
      const incompleteCount = data.tasks.filter(t => t.assigneeId === targetId && t.status !== 'done').length;
      const doneCountForMember = data.tasks.filter(t => t.assigneeId === targetId && t.status === 'done').length;
      return (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          onMouseDown={e => { if (e.target === e.currentTarget && !busy) setMemberAction(null); }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-action-title"
            className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="member-action-title" className="text-lg font-bold text-slate-900">
                {isDelete ? 'Xác nhận xóa đội' : isLeave ? 'Xác nhận rời khỏi nhóm' : 'Xác nhận xóa thành viên'}
              </h2>
              <button
                type="button"
                aria-label="Đóng"
                disabled={busy}
                onClick={() => setMemberAction(null)}
                className="rounded-lg px-2 py-1 text-lg leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                ×
              </button>
            </div>
            <p className="text-sm text-slate-700">
              {isDelete
                ? <>Bạn có chắc chắn muốn xóa đội <strong>{data.team.name}</strong>? Toàn bộ công việc và yêu cầu tham gia của đội sẽ bị xóa và không thể khôi phục.</>
                : isLeave
                ? <>Bạn có chắc chắn muốn rời khỏi đội <strong>{data.team.name}</strong>?</>
                : <>Bạn có chắc chắn muốn xóa <strong>{memberAction.member?.name}</strong> khỏi đội <strong>{data.team.name}</strong>?</>}
            </p>
            {!isDelete && incompleteCount > 0 && remainingMembers.length > 0 && (
              <label className="block text-sm font-medium text-slate-700">
                Bàn giao {incompleteCount} công việc chưa hoàn thành cho
                <select
                  value={reassignTo || data.team.leaderId}
                  onChange={e => setReassignTo(e.target.value)}
                  disabled={busy}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm font-normal text-slate-900"
                >
                  {remainingMembers.map(m => (
                    <option key={m._id} value={m._id}>
                      {m.name}{m._id === data.team.leaderId ? ' (Trưởng nhóm)' : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!isDelete && doneCountForMember > 0 && (
              <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                {doneCountForMember} công việc đã hoàn thành sẽ được gán cho <strong>someone we used to know</strong> (nếu mở lại sẽ giao cho Trưởng nhóm).
              </p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" disabled={busy} onClick={() => setMemberAction(null)}>Hủy</Button>
              <Button variant="danger" busy={busy} onClick={confirmMemberAction}>
                {isDelete ? 'Xóa đội' : isLeave ? 'Xác nhận rời nhóm' : 'Xóa thành viên'}
              </Button>
            </div>
          </div>
        </div>
      );
    })()}
  </section>;
}

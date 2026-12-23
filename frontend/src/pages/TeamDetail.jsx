import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { teamsApi } from '../api/teams.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { myTasksReturn } from '../features/tasks/myTasksNavigation.js';
import ProfileLink from '../components/ProfileLink.jsx';
import Loading from '../components/Loading.jsx';
import Button, { buttonClassName } from '../components/Button.jsx';
import Badge from '../components/Badge.jsx';
import Input from '../components/Input.jsx';
import EmptyState from '../components/EmptyState.jsx';

import { taskStatuses as statuses, taskStatusMeta as statusMeta, formatTaskDeadline } from '../features/tasks/taskStatus.js';
const navButtonClass = buttonClassName('secondary', 'compact');

function formatCountdown(expiresAt, nowMs) {
  if (!expiresAt) return '00:00';
  const remainingSec = Math.max(0, Math.floor((new Date(expiresAt).getTime() - nowMs) / 1000));
  const min = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const sec = String(remainingSec % 60).padStart(2, '0');
  return `${min}:${sec}`;
}

export default function TeamDetail({ board = false }) {
  const location = useLocation();
  const returnTo = myTasksReturn(location.state?.fromMyTasks);
  const returnState = returnTo ? { fromMyTasks: returnTo } : undefined;
  const { id } = useParams(), { user, sessionId } = useAuth();
  const generation = sessionId.current;
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState(null);
  const [taskQuery, setTaskQuery] = useState(''), [assigneeFilter, setAssigneeFilter] = useState(''), [overdueOnly, setOverdueOnly] = useState(false);
  const [inviteState, setInviteState] = useState({ hasActiveCode: false, expiresAt: null, code: '' });
  const [inviteBusy, setInviteBusy] = useState(false), [inviteError, setInviteError] = useState(''), [copied, setCopied] = useState(false);
  const [joinRequests, setJoinRequests] = useState([]), [joinReqError, setJoinReqError] = useState(''), [joinReqBusy, setJoinReqBusy] = useState(false);
  const [visibilityBusy, setVisibilityBusy] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reviewComments, setReviewComments] = useState({});
  const editorRef = useRef(null), editorSequence = useRef(0), pending = useRef(null);
  const taskFormRef = useRef(null), taskTitleRef = useRef(null), createButtonRef = useRef(null), editorTrigger = useRef(null);
  const routeRef = useRef({ id, userId: user?._id, generation });
  if (routeRef.current.id !== id || routeRef.current.userId !== user?._id || routeRef.current.generation !== generation) {
    routeRef.current = { id, userId: user?._id, generation };
  }
  const context = routeRef.current;
  const mounted = useRef(true), operations = useRef({}), inviteVersion = useRef(0), copiedTimer = useRef(null);
  function isCurrent(request) {
    return mounted.current && routeRef.current === request && sessionId.current === request.generation;
  }
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; clearTimeout(copiedTimer.current); };
  }, []);
  const editing = editor?.task;
  const leader = Boolean(user && data?.team.leaderId === user._id);
  const isPublic = data?.team.visibility === 'public';

  useEffect(() => {
    setData(null); setEditor(null); editorRef.current = null;
    pending.current = null; operations.current = {}; inviteVersion.current++;
    clearTimeout(copiedTimer.current);
    setBusy(false); setInviteBusy(false); setVisibilityBusy(false); setJoinReqBusy(false); setNotice('');
    setTaskQuery(''); setAssigneeFilter(''); setOverdueOnly(false);
    setInviteState({ hasActiveCode: false, expiresAt: null, code: '' });
    setInviteError(''); setCopied(false); setReviewComments({});
    setJoinRequests([]); setJoinReqError('');
  }, [context]);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController(); setError('');
    Promise.all([teamsApi.detail(id, controller.signal), teamsApi.tasks(id, controller.signal)]).then(([team, tasks]) => { if (!controller.signal.aborted && isCurrent(context)) setData({ team, tasks }); }).catch(e => { if (!controller.signal.aborted && isCurrent(context)) setError(e.response?.data?.message || 'Không tải được đội.'); });
    return () => controller.abort();
  }, [context, revision]);
  useEffect(() => {
    if (!leader || isPublic || !teamsApi.inviteStatus) return;
    const controller = new AbortController();
    const version = inviteVersion.current;
    teamsApi.inviteStatus(id, controller.signal)
      .then(result => {
        if (!controller.signal.aborted && isCurrent(context) && inviteVersion.current === version && result) {
          setInviteState(prev => ({
            hasActiveCode: result.hasActiveCode,
            expiresAt: result.expiresAt,
            code: prev.expiresAt === result.expiresAt ? prev.code : '',
          }));
        }
      })
      .catch(e => { if (!controller.signal.aborted && isCurrent(context) && inviteVersion.current === version) setInviteError(e.response?.data?.message || 'Không tải được trạng thái mã mời.'); });
    return () => controller.abort();
  }, [context, leader, isPublic]);
  useEffect(() => {
    if (!leader || !isPublic || !teamsApi.joinRequests) return;
    const controller = new AbortController();
    setJoinReqError('');
    teamsApi.joinRequests(id, controller.signal)
      .then(list => { if (!controller.signal.aborted && isCurrent(context) && Array.isArray(list)) setJoinRequests(list); })
      .catch(e => { if (!controller.signal.aborted && isCurrent(context)) setJoinReqError(e.response?.data?.message || 'Không tải được yêu cầu tham gia.'); });
    return () => controller.abort();
  }, [context, leader, isPublic, revision]);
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

  function openEditor(task, trigger) {
    const next = { key: ++editorSequence.current, task };
    editorTrigger.current = trigger; editorRef.current = next; setEditor(next);
  }
  function closeEditor(key) {
    if (editorRef.current?.key !== key) return;
    editorRef.current = null; setEditor(null);
    const trigger = editorTrigger.current;
    (trigger?.isConnected ? trigger : createButtonRef.current)?.focus();
  }
  async function act(action, onDone, successMessage = '') {
    if (pending.current || !isCurrent(context)) return;
    const request = routeRef.current; pending.current = request;
    setBusy(true); setError(''); setNotice('');
    try {
      await action();
      if (!isCurrent(request)) return;
      if (successMessage) setNotice(successMessage);
      onDone?.(); setRevision(v => v + 1);
    }
    catch (e) { if (isCurrent(request)) setError(e.response?.data?.message || 'Không kết nối được máy chủ.'); }
    finally { if (pending.current === request && isCurrent(request)) { pending.current = null; setBusy(false); } }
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
    if (operations.current.invite || !isCurrent(context)) return;
    const request = context; operations.current.invite = request;
    const version = ++inviteVersion.current;
    clearTimeout(copiedTimer.current);
    setInviteBusy(true); setInviteError(''); setCopied(false);
    try {
      const result = await teamsApi.createInvite(id);
      if (!isCurrent(request) || inviteVersion.current !== version) return;
      setInviteState({ hasActiveCode: true, expiresAt: result.expiresAt, code: result.inviteCode });
      setNowMs(Date.now());
    } catch (e) {
      if (isCurrent(request) && inviteVersion.current === version) setInviteError(e.response?.data?.message || 'Không thể tạo mã mời.');
    } finally {
      if (isCurrent(request) && operations.current.invite === request) { operations.current.invite = null; setInviteBusy(false); }
    }
  }
  async function revokeInvite() {
    if (operations.current.invite || !isCurrent(context)) return;
    const request = context; operations.current.invite = request;
    const version = ++inviteVersion.current;
    clearTimeout(copiedTimer.current);
    setInviteBusy(true); setInviteError(''); setCopied(false);
    try {
      await teamsApi.revokeInvite(id);
      if (!isCurrent(request) || inviteVersion.current !== version) return;
      setInviteState({ hasActiveCode: false, expiresAt: null, code: '' });
    } catch (e) {
      if (isCurrent(request) && inviteVersion.current === version) setInviteError(e.response?.data?.message || 'Không thể hủy mã mời.');
    } finally {
      if (isCurrent(request) && operations.current.invite === request) { operations.current.invite = null; setInviteBusy(false); }
    }
  }
  async function copyInvite() {
    if (!inviteState.code || !isCurrent(context)) return;
    const request = context, version = inviteVersion.current;
    try {
      await navigator.clipboard.writeText(inviteState.code);
      if (!isCurrent(request) || inviteVersion.current !== version) return;
      setCopied(true); clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => { if (isCurrent(request) && inviteVersion.current === version) setCopied(false); }, 2000);
    } catch {
      if (isCurrent(request) && inviteVersion.current === version) setInviteError('Không thể tự động sao chép. Hãy chọn và copy mã thủ công.');
    }
  }

  async function toggleVisibility(nextVisibility) {
    if (operations.current.visibility || nextVisibility === data?.team.visibility || !isCurrent(context)) return;
    const request = context; operations.current.visibility = request;
    setVisibilityBusy(true); setError(''); setNotice('');
    try {
      await teamsApi.updateVisibility(id, nextVisibility);
      if (!isCurrent(request)) return;
      inviteVersion.current++;
      if (nextVisibility === 'public') setInviteState({ hasActiveCode: false, expiresAt: null, code: '' });
      setNotice(nextVisibility === 'public' ? 'Đã chuyển đội sang Công khai.' : 'Đã chuyển đội sang Riêng tư.');
      setRevision(v => v + 1);
    } catch (e) {
      if (isCurrent(request)) setError(e.response?.data?.message || 'Không thể đổi loại đội.');
    } finally {
      if (isCurrent(request) && operations.current.visibility === request) { operations.current.visibility = null; setVisibilityBusy(false); }
    }
  }
  async function handleJoinRequest(request, decision) {
    if (operations.current.join || !isCurrent(context)) return;
    const requestContext = context; operations.current.join = requestContext;
    setJoinReqBusy(true); setJoinReqError(''); setNotice('');
    try {
      await teamsApi.reviewJoinRequest(id, request._id, decision);
      if (!isCurrent(requestContext)) return;
      setNotice(decision === 'approve'
        ? `Đã chấp nhận ${request.user?.name || 'thành viên'} vào đội.`
        : `Đã từ chối yêu cầu của ${request.user?.name || 'người dùng'}.`);
      setRevision(v => v + 1);
    } catch (e) {
      if (isCurrent(requestContext)) setJoinReqError(e.response?.data?.message || 'Không thể xử lý yêu cầu tham gia.');
    } finally {
      if (isCurrent(requestContext) && operations.current.join === requestContext) { operations.current.join = null; setJoinReqBusy(false); }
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
    (!overdueOnly || (task.status !== 'done' && task.dueDate && new Date(task.dueDate) < now)));
  function resetFilters() { setTaskQuery(''); setAssigneeFilter(''); setOverdueOnly(false); }
  return <section className="min-w-0 space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link className={navButtonClass} to={returnTo || "/teams"}>{returnTo ? "← Công việc" : "← Đội thi"}</Link>
    </div>
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</p>}
    {error && <ErrorMessage message={error} onRetry={() => setRevision(v => v + 1)} />}
    {!data ? !error && <Loading /> : <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-72">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="hh-page-title">{data.team.name}</h1>
            <Badge className={`${isPublic ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-slate-100 text-slate-700 ring-slate-200'}`}>
              {isPublic ? 'Công khai' : 'Riêng tư'}
            </Badge>
          </div>
          <p className="hh-page-description [overflow-wrap:anywhere]">
            {data.team.hackathon?.title}
            {data.team.hackathon?.archived && <Badge className="ml-2 bg-slate-100 text-slate-600 ring-slate-200">Đã lưu trữ</Badge>}
          </p>
        </div>
        {leader && (
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="group" aria-label="Chế độ đội">
            <Button density="compact" variant={!isPublic ? 'primary' : 'ghost'}
              type="button"
              disabled={visibilityBusy}
              aria-pressed={!isPublic}
              onClick={() => toggleVisibility('private')}
            >
              Riêng tư
            </Button>
            <Button density="compact" variant={isPublic ? 'primary' : 'ghost'}
              type="button"
              disabled={visibilityBusy}
              aria-pressed={isPublic}
              onClick={() => toggleVisibility('public')}
            >
              Công khai
            </Button>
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
      {!board && <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">Thành viên</h2>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {data.team.members.map(member => <div key={member._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
            <span className="min-w-0 break-all text-sm">
              <ProfileLink member={member} />
              {member.email && <span className="text-slate-600"> · {member.email}</span>}
              {member._id === data.team.leaderId && <span className="ml-1.5 inline-flex rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-800">(Trưởng nhóm)</span>}
            </span>
            {leader && member._id !== data.team.leaderId && <Button density="compact" variant="danger" type="button"  disabled={busy} onClick={() => { if (window.confirm(`Xóa ${member.name}${member.email ? ` (${member.email})` : ""} khỏi đội? Các Task đang giao cho họ cần được giao lại trước.`)) act(() => teamsApi.remove(id, member._id)); }}>Xóa thành viên</Button>}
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
                <Button density="compact" variant="secondary" type="button" onClick={copyInvite} className="ml-auto">
                  {copied ? 'Đã sao chép ✓' : 'Sao chép'}
                </Button>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button busy={inviteBusy} onClick={generateInvite} className="px-4 py-2 text-sm">
                {inviteActive ? 'Tạo mã mới' : 'Tạo mã mời'}
              </Button>
              {inviteActive && (
                <Button density="compact" variant="danger" type="button" disabled={inviteBusy} onClick={revokeInvite} >
                  Hủy mã mời
                </Button>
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
                        <Button density="compact" variant="primary"
                          type="button"
                          disabled={joinReqBusy}
                          onClick={() => handleJoinRequest(reqItem, 'approve')}

                        >
                          Chấp nhận
                        </Button>
                        <Button density="compact" variant="danger"
                          type="button"
                          disabled={joinReqBusy}
                          onClick={() => handleJoinRequest(reqItem, 'reject')}

                        >
                          Từ chối
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold">Tiến độ: {doneTasks}/{totalTasks} hoàn thành ({progress}%)</span>
          {leader && <Button ref={createButtonRef} onClick={event => openEditor(null, event.currentTarget)}>+ Tạo Task</Button>}
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true"><div className="h-full bg-indigo-700 motion-safe:transition-all" style={{ width: `${progress}%` }} /></div>
      </div>
      {leader && editor && <form ref={taskFormRef} key={editor.key} className="grid min-w-0 scroll-mt-4 gap-3 rounded-xl border border-indigo-200 bg-white p-5 shadow-sm" onSubmit={e => {
        e.preventDefault(); if (pending.current || !isCurrent(context)) return;
        const input = Object.fromEntries(new FormData(e.currentTarget)); input.dueDate = new Date(input.dueDate).toISOString();
        if (editing && input.assigneeId && input.assigneeId !== editing.assigneeId && !window.confirm('Giao cho người khác sẽ đưa Task về Cần làm và xóa nhận xét duyệt cũ. Tiếp tục?')) return;
        const key = editor.key;
        act(() => teamsApi.saveTask(id, editing?._id, input), () => closeEditor(key));
      }}><h2 className="text-lg font-bold">{editing ? 'Sửa Task' : 'Tạo Task'}</h2>
        <label className="min-w-0 text-sm font-medium text-slate-700">Tiêu đề <Input density="standard" ref={taskTitleRef} name="title" required maxLength={200} defaultValue={editing?.title || ''} /></label>
        <label className="min-w-0 text-sm font-medium text-slate-700">Mô tả <Input as="textarea" density="standard" className="font-normal" name="description" maxLength={10000} rows={3} defaultValue={editing?.description || ''} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0 text-sm font-medium text-slate-700">Người được giao <Input as="select" density="standard" className="font-normal" name="assigneeId" required disabled={editing?.status === 'done'} defaultValue={editing?.assigneeId || data.team.leaderId}>{data.team.members.map(m => <option key={m._id} value={m._id}>{m.name}{m.email ? ` (${m.email})` : ""}</option>)}</Input></label>
          <label className="min-w-0 text-sm font-medium text-slate-700">Hạn hoàn thành <Input density="standard" className="font-normal" name="dueDate" type="datetime-local" required aria-describedby="task-deadline-help" onInvalid={e => e.target.setCustomValidity('Vui lòng chọn hạn hoàn thành hợp lệ.')} onInput={e => e.target.setCustomValidity('')} defaultValue={editing?.dueDate && Number.isFinite(new Date(editing.dueDate).getTime()) ? new Date(new Date(editing.dueDate).getTime() - new Date(editing.dueDate).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''} /></label>
        </div>
        <p id="task-deadline-help" className="text-sm text-slate-600">Mỗi công việc cần có hạn hoàn thành. Với công việc cũ chưa có thời hạn, hãy bổ sung trước khi lưu.</p>
        <div className="flex flex-wrap gap-3 pt-1"><Button type="submit" busy={busy}>Lưu Task</Button><Button variant="secondary" onClick={() => closeEditor(editor.key)}>Hủy</Button></div>
      </form>}
      {totalTasks > 0 && <div className="grid min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
        <label className="min-w-0 text-sm">Tìm Task<Input density="compact" value={taskQuery} onChange={e => setTaskQuery(e.target.value)} placeholder="Theo tiêu đề…" /></label>
        <label className="min-w-0 text-sm">Người được giao<Input density="compact" as="select" value={assigneeFilter} onChange={e => setAssigneeFilter(e.target.value)}><option value="">Tất cả thành viên</option>{data.team.members.some(member => member._id === user?._id) && <option value={user._id}>Việc của tôi ({user.name})</option>}{data.team.members.filter(member => member._id !== user?._id).map(member => <option key={member._id} value={member._id}>{member.name}</option>)}</Input></label>
        <label className="flex items-center gap-2 self-end py-3 text-sm"><input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)} />Chỉ hiện quá hạn</label>
        <div className="flex items-end">{hasFilter && <Button variant="secondary" onClick={resetFilters}>Đặt lại</Button>}</div>
      </div>}
      {!totalTasks ? <EmptyState title="Đội chưa có Task." hint={leader ? 'Bấm “+ Tạo Task” để giao việc đầu tiên.' : 'Trưởng nhóm chưa tạo công việc nào.'} /> : !filteredTasks.length ? <div><EmptyState title="Không có Task nào khớp bộ lọc." /><Button variant="text" onClick={resetFilters}>Đặt lại bộ lọc</Button></div> : <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{Object.entries(statuses).map(([status, label]) => <section className="min-w-0 space-y-3 rounded-xl bg-slate-100/90 p-3.5" key={status}><h2 className="flex items-center justify-between gap-2 text-sm font-bold text-slate-800"><span className="inline-flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${statusMeta[status].dot}`} aria-hidden="true" />{label}</span><span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 shadow-sm">{filteredTasks.filter(task => task.status === status).length}</span></h2>{filteredTasks.filter(t => t.status === status).map(task => {
        const isAssignee = task.assigneeId === user?._id;
        return <article key={task._id} className="min-w-0 space-y-3 [overflow-wrap:anywhere] rounded-xl border border-slate-200 bg-white p-4 motion-safe:transition-shadow hover:shadow-md focus-within:ring-2 focus-within:ring-indigo-200">
          <h3 className="font-bold text-slate-900">{task.title}</h3>
          {task.description && (task.description.length > 180 ? <details className="text-sm text-slate-600"><summary className="cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-indigo-700"><span className="line-clamp-3 whitespace-pre-wrap">{task.description}</span><span className="mt-1 block font-medium text-indigo-700">Đọc đầy đủ mô tả</span></summary><p className="mt-2 whitespace-pre-wrap">{task.description}</p></details> : <p className="whitespace-pre-wrap text-sm text-slate-600">{task.description}</p>)}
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
            <p><ProfileLink member={data.team.members.find(m => m._id === task.assigneeId)} /></p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{task.dueDate && Number.isFinite(new Date(task.dueDate).getTime()) ? formatTaskDeadline(new Date(task.dueDate)) : 'Chưa bổ sung thời hạn'}</span>
              {task.status !== 'done' && task.dueDate && new Date(task.dueDate) < now && <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700 ring-1 ring-red-200">Quá hạn</span>}
            </div>
          </div>

          {task.status === 'todo' && (
            <div className="border-t border-slate-100 pt-2.5">
              {isAssignee ? (
                <Button density="compact" variant="primary"
                  type="button"
                  disabled={busy}
                  onClick={() => act(() => teamsApi.status(id, task._id, 'in_progress'), null, `Đã nhận việc “${task.title}”.`)}
                  className="w-full"
                >
                  Nhận việc
                </Button>
              ) : (
                <p className="text-xs text-slate-500">Chờ người được giao nhận việc</p>
              )}
            </div>
          )}

          {task.status === 'in_progress' && (
            <div className="border-t border-slate-100 pt-2.5">
              {isAssignee ? (
                <Button density="compact" variant="primary"
                  type="button"
                  disabled={busy}
                  onClick={() => act(() => teamsApi.status(id, task._id, 'in_review'), null, `Đã gửi nhắc duyệt hoàn thành cho “${task.title}”.`)}
                  className="w-full"
                >
                  Gửi duyệt
                </Button>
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
                    <Input as="textarea" density="standard"
                      rows={2}
                      maxLength={2000}
                      value={reviewComments[task._id] || ''}
                      onChange={e => setReviewComments(prev => ({ ...prev, [task._id]: e.target.value }))}
                      placeholder="Nhập nhận xét khi chấp nhận hoặc yêu cầu làm lại…"
                      className="font-normal"
                    />
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <Button density="compact" variant="primary"
                      type="button"
                      disabled={busy}
                      onClick={() => submitReview(task, 'approve')}
                      className="flex-1"
                    >
                      Chấp nhận
                    </Button>
                    <Button density="compact" variant="danger"
                      type="button"
                      disabled={busy}
                      onClick={() => submitReview(task, 'reject')}
                      className="flex-1"
                    >
                      Không chấp nhận
                    </Button>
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
            if (window.confirm('Mở lại Task sẽ đưa về Đang thực hiện và xóa nhận xét duyệt cũ. Tiếp tục?')) {
              act(() => teamsApi.reopenTask(id, task._id), null, `Đã mở lại công việc “${task.title}”.`);
            }
          }}>Mở lại</Button>}
          {leader && <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-2"><Button variant="text" onClick={event => openEditor(task, event.currentTarget)}>Sửa</Button><Button variant="text" className="text-red-700 hover:text-red-800" disabled={busy} onClick={() => { if (window.confirm(`Xóa Task “${task.title}”? Thao tác không thể hoàn tác.`)) act(() => teamsApi.deleteTask(id, task._id)); }}>Xóa Task</Button></div>}
        </article>;
      })}</section>)}</div></>}
    </>}
  </section>;
}

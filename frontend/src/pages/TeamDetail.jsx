import { SearchInput, ResetButton, DropdownIcon } from '../components/FilterControls.jsx';
import DeadlineIcon from '../features/tasks/DeadlineIcon.jsx';
import TaskDetailModal from '../features/tasks/TaskDetailModal.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { teamsApi } from '../api/teams.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { myTasksReturn } from '../features/tasks/myTasksNavigation.js';
import ProfileLink from '../components/ProfileLink.jsx';
import Avatar from '../components/Avatar.jsx';
import Loading from '../components/Loading.jsx';
import Button, { buttonClassName } from '../components/Button.jsx';
import Badge from '../components/Badge.jsx';
import { ManagementIcon } from '../components/AdminManagementUI.jsx';
import Input from '../components/Input.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { containDialogFocus } from '../components/dialogFocus.js';

import { taskStatuses as statuses, taskStatusMeta as statusMeta, formatTaskDeadline } from '../features/tasks/taskStatus.js';
import '../features/tasks/kanban.css';
const navButtonClass = buttonClassName('secondary', 'compact');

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
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'team' ? 'team' : 'tasks';
  const returnTo = myTasksReturn(location.state?.fromMyTasks);
  const { id } = useParams(), { user, sessionId } = useAuth();
  const generation = sessionId.current;
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState(null);
  const [editorAssigneeId, setEditorAssigneeId] = useState('');
  const [assigneePickerOpen, setAssigneePickerOpen] = useState(false);
  const [memberAction, setMemberAction] = useState(null);
  const [memberError, setMemberError] = useState('');
  const [reassignTo, setReassignTo] = useState('');
  const [taskQuery, setTaskQuery] = useState(''), [assigneeFilter, setAssigneeFilter] = useState(''), [overdueOnly, setOverdueOnly] = useState(false);
  const [inviteState, setInviteState] = useState({ hasActiveCode: false, expiresAt: null, code: '' });
  const [inviteBusy, setInviteBusy] = useState(false), [inviteError, setInviteError] = useState(''), [copied, setCopied] = useState(false);
  const [inviteConfirm, setInviteConfirm] = useState(false);
  const [joinRequests, setJoinRequests] = useState([]), [joinReqError, setJoinReqError] = useState(''), [joinReqBusy, setJoinReqBusy] = useState(false);
  const [visibilityBusy, setVisibilityBusy] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [detail, setDetail] = useState(null), [detailMode, setDetailMode] = useState('view');
  const detailRef = useRef(null), detailDialogRef = useRef(null), detailCloseRef = useRef(null), detailTrigger = useRef(null), reassignmentRef = useRef(null), teamTitleRef = useRef(null);
  const [reassignment, setReassignment] = useState(null);
  const [reviewComments, setReviewComments] = useState({});
  const [review, setReview] = useState(null), [reviewDecision, setReviewDecision] = useState('approve'), [reviewError, setReviewError] = useState('');
  const reviewRef = useRef(null), reviewCancelRef = useRef(null);
  const editorRef = useRef(null), editorSequence = useRef(0), pending = useRef(null);
  const memberDialogRef = useRef(null), memberCancelRef = useRef(null), memberTrigger = useRef(null);
  const taskFormRef = useRef(null), taskTitleRef = useRef(null), createButtonRef = useRef(null), editorTrigger = useRef(null), assigneePickerRef = useRef(null);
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
  const member = Boolean(user && data?.team.members.some(item => item._id === user._id));
  const isPublic = data?.team.visibility === 'public';

  function selectTab(tab) {
    if (tab === activeTab) return;
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { state: location.state, preventScrollReset: true });
  }
  function navigateTabs(event) {
    const tabs = [...event.currentTarget.querySelectorAll('[role="tab"]')];
    const index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    let next;
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault(); tabs[next].focus(); tabs[next].click();
  }

  useEffect(() => {
    setData(null); setEditor(null); editorRef.current = null;
    setDetail(null); detailRef.current = null; setDetailMode('view'); setReassignment(null); reassignmentRef.current = null;
    pending.current = null; operations.current = {}; inviteVersion.current++;
    clearTimeout(copiedTimer.current);
    setBusy(false); setInviteBusy(false); setVisibilityBusy(false); setJoinReqBusy(false); setNotice('');
    setEditorAssigneeId(''); setAssigneePickerOpen(false);
    setMemberAction(null); setMemberError(''); setReassignTo('');
    setTaskQuery(''); setAssigneeFilter(''); setOverdueOnly(false);
    setInviteState({ hasActiveCode: false, expiresAt: null, code: '' });
    setInviteError(''); setCopied(false); setInviteConfirm(false); setReviewComments({});
    setReview(null); reviewRef.current = null; setReviewError('');
    setJoinRequests([]); setJoinReqError('');
  }, [context]);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController(); setError('');
    Promise.all([teamsApi.detail(id, controller.signal), teamsApi.tasks(id, controller.signal)]).then(([team, tasks]) => { if (!controller.signal.aborted && isCurrent(context)) setData({ team, tasks }); }).catch(e => { if (!controller.signal.aborted && isCurrent(context)) setError(e.response?.data?.message || 'Không tải được đội.'); });
    return () => controller.abort();
  }, [context, revision]);
  useEffect(() => {
    if (!leader || !teamsApi.inviteStatus) return;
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
    if (!editor.task) taskFormRef.current?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' });
    taskTitleRef.current?.focus({ preventScroll: true });
  }, [editor]);

  useEffect(() => {
    if (!assigneePickerOpen) return;
    assigneePickerRef.current?.querySelector?.('[aria-selected="true"]')?.focus();
    const onPointerDown = event => {
      if (assigneePickerRef.current && !assigneePickerRef.current.contains(event.target)) setAssigneePickerOpen(false);
    };
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        setAssigneePickerOpen(false);
        assigneePickerRef.current?.querySelector?.('[aria-haspopup="listbox"]')?.focus();
      }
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
    const element = memberDialogRef.current, trigger = memberTrigger.current;
    const overflow = document.body.style.overflow;
    element.showModal();
    memberCancelRef.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      if (isCurrent(memberAction.context) && trigger?.isConnected) trigger.focus();
    };
  }, [memberAction]);

  useEffect(() => {
    if (!detail || detail.context !== context) return;
    const element = detailDialogRef.current, trigger = detailTrigger.current;
    const overflow = document.body.style.overflow;
    element.showModal(); detailCloseRef.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close(); document.body.style.overflow = overflow;
      if (isCurrent(detail.context)) {
        (trigger?.isConnected ? trigger : createButtonRef.current || teamTitleRef.current)?.focus();
      }
    };
  }, [detail, context]);
  useEffect(() => {
    if (detailMode === 'edit') taskTitleRef.current?.focus({ preventScroll: true });
    else if (detailMode === 'review') reviewCancelRef.current?.focus();
    else if (detail && detailMode !== 'edit') detailCloseRef.current?.focus();
  }, [detailMode, detail]);

  function openDetail(task, trigger) {
    if (pending.current || !isCurrent(context)) return;
    if (editorRef.current) closeEditor(editorRef.current.key);
    const next = { taskId: task._id, context };
    detailTrigger.current = trigger; detailRef.current = next;
    setError(''); setDetailMode('view'); setDetail(next);
  }
  function closeDetail() {
    if (pending.current) return;
    if (editorRef.current) closeEditor(editorRef.current.key);
    detailRef.current = null; setDetail(null); setDetailMode('view');
    reviewRef.current = null; setReview(null); setReviewError('');
    setReassignment(null); reassignmentRef.current = null;
  }
  function changeDetailMode(mode) {
    if (pending.current || !isCurrent(context) || detailRef.current?.context !== context) return;
    setError(''); setDetailMode(mode);
  }
  function openReview(task) {
    if (!leader || task.status !== 'in_review' || pending.current || !isCurrent(context)) return;
    const next = { task, context };
    reviewRef.current = next;
    setReviewDecision('approve'); setReviewError(''); setReview(next); changeDetailMode('review');
  }
  function closeReview() {
    if (pending.current) return;
    reviewRef.current = null; setReview(null); setReviewError(''); changeDetailMode('view');
  }

  function openLeaveModal(event) {
    if (!isCurrent(context) || pending.current || !member || leader) return;
    memberTrigger.current = event.currentTarget;
    setMemberError('');
    setReassignTo(data?.team.leaderId || '');
    setMemberAction({ type: 'leave', member: user, context });
  }
  function openRemoveModal(member, event) {
    if (!isCurrent(context) || pending.current || !leader || member._id === data.team.leaderId) return;
    memberTrigger.current = event.currentTarget;
    setMemberError('');
    setReassignTo(data?.team.leaderId || '');
    setMemberAction({ type: 'remove', member, context });
  }
  function openDeleteModal(event) {
    if (!isCurrent(context) || pending.current || !leader) return;
    memberTrigger.current = event.currentTarget;
    setMemberError('');
    setMemberAction({ type: 'delete', member: user, context });
  }
  function closeMemberModal() {
    if (pending.current) return;
    setMemberAction(null); setMemberError('');
  }
  async function confirmMemberAction() {
    if (!memberAction || pending.current || !isCurrent(context) || memberAction.context !== context) return;
    const { type, member } = memberAction;
    if (type === 'leave' ? leader || !data.team.members.some(item => item._id === user?._id) : !leader) return;
    setMemberError('');
    if (type === 'leave' || type === 'delete') {
      const request = routeRef.current; pending.current = request;
      setBusy(true); setError(''); setNotice('');
      try {
        if (type === 'delete') await teamsApi.destroy(id);
        else await teamsApi.leave(id, reassignTo || undefined);
        if (!isCurrent(request)) return;
        setMemberAction(null);
        navigate('/teams', { replace: true });
      } catch (e) {
        if (isCurrent(request)) setMemberError(e.response?.data?.message || (type === 'delete' ? 'Không thể xóa đội.' : 'Không thể rời khỏi nhóm.'));
      } finally {
        if (pending.current === request && isCurrent(request)) { pending.current = null; setBusy(false); }
      }
      return;
    }
    act(
      () => teamsApi.remove(id, member._id, reassignTo || undefined),
      () => setMemberAction(null),
      `Đã xóa ${member.name} khỏi nhóm.`,
      setMemberError
    );
  }

  function openEditor(task, trigger) {
    if (!leader || pending.current || !isCurrent(context)) return;
    if (task) changeDetailMode('edit');
    const next = { key: ++editorSequence.current, task };
    editorTrigger.current = trigger; editorRef.current = next; setEditor(next);
    setEditorAssigneeId(task?.assigneeId || user?._id || data?.team.leaderId || '');
    setAssigneePickerOpen(false);
  }
  function closeEditor(key) {
    if (editorRef.current?.key !== key) return;
    editorRef.current = null; setEditor(null);
    setAssigneePickerOpen(false);
    if (detailRef.current) { setDetailMode('view'); detailCloseRef.current?.focus(); return; }
    const trigger = editorTrigger.current;
    (trigger?.isConnected ? trigger : createButtonRef.current)?.focus();
  }
  async function act(action, onDone, successMessage = '', onError = setError) {
    if (pending.current || !isCurrent(context)) return;
    const request = routeRef.current; pending.current = request;
    setBusy(true); setError(''); setNotice('');
    try {
      await action();
      if (!isCurrent(request)) return;
      if (successMessage) setNotice(successMessage);
      onDone?.(); setRevision(v => v + 1);
    }
    catch (e) { if (isCurrent(request)) onError(e.response?.data?.message || 'Không kết nối được máy chủ.'); }
    finally { if (pending.current === request && isCurrent(request)) { pending.current = null; setBusy(false); } }
  }
  async function submitReview(event) {
    event.preventDefault();
    const draft = reviewRef.current;
    if (!draft || draft.context !== context || !isCurrent(context) || pending.current || !leader) return;
    const { task } = draft, decision = reviewDecision;
    if (!data.tasks.some(item => item._id === task._id && item.status === 'in_review')) return;
    const comment = (reviewComments[task._id] || '').trim();
    if (!comment) {
      setReviewError('Vui lòng nhập nhận xét trước khi chấp nhận hoặc không chấp nhận công việc.');
      return;
    }
    const request = context; pending.current = request;
    setBusy(true); setReviewError(''); setError(''); setNotice('');
    try {
      await teamsApi.reviewTask(id, task._id, decision, comment);
      if (!isCurrent(request) || reviewRef.current !== draft) return;
      setReviewComments(prev => ({ ...prev, [task._id]: '' }));
      reviewRef.current = null; setReview(null); detailRef.current = null; setDetail(null); setDetailMode('view');
      setNotice(decision === 'approve' ? `Đã duyệt hoàn thành công việc “${task.title}”.` : `Đã trả công việc “${task.title}” về Đang thực hiện kèm nhận xét.`);
      setRevision(v => v + 1);
    } catch (e) {
      if (isCurrent(request) && reviewRef.current === draft) setReviewError(e.response?.data?.message || 'Không kết nối được máy chủ.');
    } finally {
      if (pending.current === request && isCurrent(request)) { pending.current = null; setBusy(false); }
    }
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
      setInviteConfirm(false);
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
      setInviteConfirm(false);
    } catch (e) {
      if (isCurrent(request) && inviteVersion.current === version) setInviteError(e.response?.data?.message || 'Không thể hủy mã mời.');
    } finally {
      if (isCurrent(request) && operations.current.invite === request) { operations.current.invite = null; setInviteBusy(false); }
    }
  }
  async function copyInvite() {
    if (!inviteState.code || !isCurrent(context)) return;
    const request = context, version = inviteVersion.current;
    setInviteError('');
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
  const detailTask = detail?.context === context ? data?.tasks.find(task => task._id === detail.taskId) : null;
  useEffect(() => {
    if (detail && data && !detailTask && !pending.current) closeDetail();
  }, [detail, data, detailTask]);
  const taskEditor = leader && data && editor && (() => {
        const orderedMembers = [
          ...data.team.members.filter(m => m._id === user?._id),
          ...data.team.members.filter(m => m._id !== user?._id),
        ];
        const currentAssigneeId = editorAssigneeId || editing?.assigneeId || user?._id || data.team.leaderId;
        const assigneeLocked = editing?.status === 'done';
        const selectedMember = orderedMembers.find(m => m._id === (assigneeLocked ? editing.assigneeId : currentAssigneeId));
        return <form ref={taskFormRef} key={editor.key} className="grid min-w-0 scroll-mt-4 gap-3 rounded-xl border border-indigo-200 bg-white p-5 shadow-sm" onSubmit={e => {
          e.preventDefault(); if (pending.current || !isCurrent(context)) return;
          const input = Object.fromEntries(new FormData(e.currentTarget));
          if (assigneeLocked) delete input.assigneeId;
          input.dueDate = new Date(input.dueDate).toISOString();
          if (editing && input.assigneeId && input.assigneeId !== editing.assigneeId) {
            const draft = { input, key: editor.key, taskId: editing._id, context };
            reassignmentRef.current = draft; setReassignment(draft); changeDetailMode('reassign'); return;
          }
          const key = editor.key;
          act(() => teamsApi.saveTask(id, editing?._id, input), () => closeEditor(key));
        }}><h2 className="text-lg font-bold">{editing ? 'Sửa Task' : 'Tạo Task'}</h2>
          <label className="min-w-0 text-sm font-medium text-slate-700">Tiêu đề <Input density="standard" ref={taskTitleRef} name="title" required maxLength={200} defaultValue={editing?.title || ''} /></label>
          <label className="min-w-0 text-sm font-medium text-slate-700">Mô tả <Input as="textarea" density="standard" className="font-normal" name="description" maxLength={10000} rows={3} defaultValue={editing?.description || ''} /></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="relative min-w-0" ref={assigneePickerRef}>
              <span id="task-assignee-label" className="block text-sm font-medium text-slate-700">Người nhận nhiệm vụ</span>
              <input type="hidden" name="assigneeId" disabled={assigneeLocked} value={selectedMember?._id || ''} />
              <button
                type="button"
                disabled={assigneeLocked}
                aria-haspopup="listbox"
                aria-labelledby="task-assignee-label task-assignee-value"
                aria-expanded={assigneePickerOpen}
                onClick={() => setAssigneePickerOpen(open => !open)}
                className="hh-input mt-2 flex min-h-[var(--hh-control-standard)] w-full min-w-0 items-center justify-between gap-2 border bg-white px-3 py-2 text-left text-base text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {selectedMember && <Avatar name={selectedMember.name} color={selectedMember.avatarColor} size="sm" />}
                  <span id="task-assignee-value" className="min-w-0 truncate font-medium">
                    {selectedMember ? selectedMember.name : assigneeLocked ? editing.formerAssigneeLabel || 'someone we used to know' : 'Chọn người nhận'}
                    {selectedMember?._id === user?._id && <span className="ml-1.5 text-xs font-semibold text-indigo-700">(Bạn)</span>}
                  </span>
                </span>
                <DropdownIcon expanded={assigneePickerOpen} />
              </button>
              {assigneePickerOpen && !assigneeLocked && (
                <div
                  role="listbox"
                  aria-label="Bảng chọn người nhận nhiệm vụ"
                  onKeyDown={event => {
                    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
                    event.preventDefault();
                    const options = [...event.currentTarget.querySelectorAll('[role="option"]')];
                    const index = options.indexOf(document.activeElement);
                    const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
                    options[next]?.focus();
                  }}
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
                            assigneePickerRef.current?.querySelector?.('[aria-haspopup="listbox"]')?.focus();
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
            <label className="min-w-0 text-sm font-medium text-slate-700">Hạn hoàn thành <Input density="standard" className="font-normal" name="dueDate" type="datetime-local" required aria-describedby={editing ? 'task-deadline-help' : undefined} onInvalid={e => e.target.setCustomValidity('Vui lòng chọn hạn hoàn thành hợp lệ.')} onInput={e => e.target.setCustomValidity('')} defaultValue={editing?.dueDate && Number.isFinite(new Date(editing.dueDate).getTime()) ? new Date(new Date(editing.dueDate).getTime() - new Date(editing.dueDate).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ''} /></label>
          </div>
          {editing && <p id="task-deadline-help" className="text-sm text-slate-600">Mỗi công việc cần có hạn hoàn thành. Với công việc cũ chưa có thời hạn, hãy bổ sung trước khi lưu.</p>}
          <div className={editing ? "task-detail-actions" : "flex flex-wrap gap-3 pt-1"}><Button variant="secondary" disabled={busy} onClick={() => closeEditor(editor.key)}>Hủy</Button><Button type="submit" busy={busy}>Lưu Task</Button></div>
        </form>;
      })();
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
            <h1 ref={teamTitleRef} tabIndex={-1} className="hh-page-title">{data.team.name}</h1>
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
      <div role="tablist" aria-label="Nội dung đội" onKeyDown={navigateTabs} className="hh-segments w-full sm:w-fit">
        {[['team', 'Quản lý đội'], ['tasks', 'Công việc']].map(([key, label]) => <button key={key}
          id={`team-tab-${key}`} type="button" role="tab" aria-selected={activeTab === key}
          aria-controls={`team-panel-${key}`} tabIndex={activeTab === key ? 0 : -1}
          onClick={() => selectTab(key)}
          className="hh-motion flex-1 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700"
        >{label}</button>)}
      </div>
      {/* Keep panels mounted so drafts, filters and invitation state survive tab changes. */}
      <div id="team-panel-team" role="tabpanel" aria-labelledby="team-tab-team" hidden={activeTab !== 'team'} tabIndex={0}
        className="min-w-0 space-y-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700">
      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">Thành viên <Badge className="bg-slate-50 text-slate-600 ring-slate-200">{data.team.members.length}</Badge></h2>
        </div>
        <div className="grid auto-rows-fr gap-3 md:grid-cols-2">
          {data.team.members.map(member => <div key={member._id} className="flex min-w-0 flex-col gap-3 rounded-lg border border-slate-200 p-4">
            <div className="min-w-0">
              <ProfileLink member={member} appearance="member" />
              {member.email && <p className="mt-1 truncate pl-14 text-sm text-slate-500" title={member.email}>{member.email}</p>}
            </div>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={member._id === data.team.leaderId ? 'bg-indigo-50 text-indigo-700 ring-indigo-200' : 'bg-slate-50 text-slate-600 ring-slate-200'}>{member._id === data.team.leaderId ? 'Trưởng nhóm' : 'Thành viên'}</Badge>
                {member._id === user?._id && <span className="text-xs font-medium text-slate-500">Bạn</span>}
              </div>
              {leader && member._id !== data.team.leaderId && <Button density="compact" variant="dangerGhost" type="button" disabled={busy} onClick={event => openRemoveModal(member, event)}>Xóa thành viên</Button>}
            </div>
          </div>)}
        </div>
      </section>
      {leader && <section aria-labelledby="team-join-title" className="space-y-3">
        <h2 id="team-join-title" className="text-lg font-bold text-slate-900">Quản lý tham gia đội</h2>
        <div className={`grid min-w-0 gap-3 ${isPublic ? 'lg:grid-cols-2' : ''}`}>
          <article aria-labelledby="team-invite-title" className={`hh-card flex min-w-0 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${isPublic ? 'flex-col' : 'flex-col sm:flex-row sm:items-center sm:justify-between'}`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-indigo-50 p-2 text-indigo-700"><ManagementIcon name="key" /></span>
              <h3 id="team-invite-title" className="text-sm font-bold text-slate-900">Mã mời vào đội</h3>
              {inviteActive && <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-200">Còn {formatCountdown(inviteState.expiresAt, nowMs)}</Badge>}
            </div>
            <div className="min-w-0 space-y-2">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {inviteActive && inviteState.code ? <>
                  <code className="min-w-0 select-all break-all rounded-lg border border-indigo-200 bg-indigo-50/40 px-3 py-2 text-base font-bold tracking-wider text-indigo-800">{inviteState.code}</code>
                  <Button density="compact" variant="secondary" type="button" onClick={copyInvite}>{copied ? 'Đã sao chép ✓' : 'Sao chép'}</Button>
                </> : <p className="text-sm text-slate-500">{inviteActive ? 'Mã đang có hiệu lực.' : 'Chưa có mã mời.'}</p>}
                <Button density="compact" variant={inviteActive ? 'secondary' : 'primary'} type="button" busy={inviteBusy} onClick={() => inviteActive ? setInviteConfirm(true) : generateInvite()}>{inviteActive ? 'Tạo mã mới' : 'Tạo mã mời'}</Button>
                {inviteActive && <Button density="compact" variant="dangerGhost" type="button" disabled={inviteBusy} onClick={revokeInvite}>Hủy mã mời</Button>}
              </div>
              {inviteConfirm && inviteActive && <div role="alert" className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <p>Tạo lại mã sẽ vô hiệu hóa mã mời hiện tại.</p>
                <div className="flex flex-wrap gap-2">
                  <Button density="compact" variant="secondary" disabled={inviteBusy} onClick={() => setInviteConfirm(false)}>Hủy tạo lại</Button>
                  <Button density="compact" busy={inviteBusy} onClick={generateInvite}>Xác nhận tạo lại</Button>
                </div>
              </div>}
              {inviteError && <ErrorMessage message={inviteError} />}
            </div>
          </article>
          {isPublic && <article aria-labelledby="team-requests-title" className="hh-card flex min-w-0 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                <span className="rounded-lg bg-indigo-50 p-2 text-indigo-700"><ManagementIcon name="users" /></span>
                <h3 id="team-requests-title" className="text-sm font-bold text-slate-900">Yêu cầu tham gia đội</h3>
              </div>
              {isPublic && <Badge className="bg-amber-50 text-amber-800 ring-amber-200">{pendingJoinRequests.length} chờ duyệt</Badge>}
            </div>
              {joinReqError && <ErrorMessage message={joinReqError} />}
              {!joinRequests.length ? <p className="py-2 text-sm text-slate-500">Chưa có yêu cầu tham gia.</p> : (
                <ul className="space-y-2">
                  {joinRequests.map(reqItem => <li key={reqItem._id} className="min-w-0 space-y-2 rounded-lg border border-slate-200 p-3">
                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 text-sm">
                      {reqItem.user ? <ProfileLink member={reqItem.user} /> : <span className="font-semibold">Người dùng</span>}
                      <Badge className={reqItem.status === 'pending' ? 'bg-amber-50 text-amber-800 ring-amber-200' : reqItem.status === 'approved' ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-slate-50 text-slate-600 ring-slate-200'}>{reqItem.status === 'pending' ? 'Chờ duyệt' : reqItem.status === 'approved' ? 'Đã chấp nhận' : 'Đã từ chối'}</Badge>
                    </div>
                    {reqItem.message && <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm text-slate-600">“{reqItem.message}”</p>}
                    <p className="text-xs text-slate-500">{new Date(reqItem.createdAt).toLocaleString('vi-VN')}</p>
                    {reqItem.status === 'pending' && <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      <Button density="compact" type="button" disabled={joinReqBusy} onClick={() => handleJoinRequest(reqItem, 'approve')}>Chấp nhận</Button>
                      <Button density="compact" variant="dangerGhost" type="button" disabled={joinReqBusy} onClick={() => handleJoinRequest(reqItem, 'reject')}>Từ chối</Button>
                    </div>}
                  </li>)}
                </ul>
              )}
          </article>}
        </div>
      </section>}
      {member && <div className="flex justify-end border-t border-slate-200 pt-4">
        <Button variant="dangerOutline" density="compact" type="button" disabled={busy}
          onClick={leader ? openDeleteModal : openLeaveModal}>
          {leader ? 'Xóa đội' : 'Rời khỏi nhóm'}
        </Button>
      </div>}
      </div>
      <div id="team-panel-tasks" role="tabpanel" aria-labelledby="team-tab-tasks" hidden={activeTab !== 'tasks'} tabIndex={0}
        className="min-w-0 space-y-4 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700">
      {leader && pendingReviewTasks.length > 0 && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 shadow-sm">
          <div>
            <p className="font-bold">Có {pendingReviewTasks.length} công việc đang chờ bạn duyệt hoàn thành</p>
            <p className="mt-0.5 text-xs text-amber-800">Thành viên đã báo xong việc. Hãy xem cột “Chờ duyệt” và để lại nhận xét khi chấp nhận hoặc yêu cầu làm lại.</p>
          </div>
          <span className="inline-flex rounded-full bg-amber-200/80 px-3 py-1 text-xs font-bold text-amber-900">{pendingReviewTasks.length} chờ duyệt</span>
        </div>
      )}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold">Tiến độ: {doneTasks}/{totalTasks} hoàn thành ({progress}%)</span>
          {leader && <Button ref={createButtonRef} onClick={event => openEditor(null, event.currentTarget)}>+ Tạo Task</Button>}
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200" aria-hidden="true"><div className="h-full bg-indigo-700 motion-safe:transition-all" style={{ width: `${progress}%` }} /></div>
      </div>
      {!editing && taskEditor}
      {totalTasks > 0 && <div className="hh-filter-toolbar sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
        <label className="min-w-0 text-sm">Tìm Task<SearchInput value={taskQuery} onChange={e => setTaskQuery(e.target.value)} placeholder="Theo tiêu đề…" /></label>
        <label className="min-w-0 text-sm">Người được giao<Input density="compact" as="select" value={assigneeFilter} onChange={e => setAssigneeFilter(e.target.value)}><option value="">Tất cả thành viên</option>{data.team.members.some(member => member._id === user?._id) && <option value={user._id}>Việc của tôi ({user.name})</option>}{data.team.members.filter(member => member._id !== user?._id).map(member => <option key={member._id} value={member._id}>{member.name}</option>)}</Input></label>
        <label className="flex items-center gap-2 self-end py-3 text-sm"><input type="checkbox" checked={overdueOnly} onChange={e => setOverdueOnly(e.target.checked)} />Chỉ hiện quá hạn</label>
        <div className="flex items-end">{hasFilter && <ResetButton onClick={resetFilters}>Đặt lại</ResetButton>}</div>
      </div>}
      {!totalTasks ? <EmptyState title="Đội chưa có Task." hint={leader ? 'Bấm “+ Tạo Task” để giao việc đầu tiên.' : 'Trưởng nhóm chưa tạo công việc nào.'} /> : !filteredTasks.length ? <div><EmptyState title="Không có Task nào khớp bộ lọc." /><ResetButton onClick={resetFilters}>Đặt lại bộ lọc</ResetButton></div> : <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{Object.entries(statuses).map(([status, label]) => <section className="min-w-0 space-y-3 rounded-xl bg-slate-100/90 p-3.5" key={status}><h2 className="flex items-center justify-between gap-2 text-sm font-bold text-slate-800"><span className="inline-flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${statusMeta[status].dot}`} aria-hidden="true" />{label}</span><span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700 shadow-sm">{filteredTasks.filter(task => task.status === status).length}</span></h2>{filteredTasks.filter(t => t.status === status).map(task => {
        const assignee = data.team.members.find(item => item._id === task.assigneeId);
        return <button key={task._id} type="button" aria-haspopup="dialog" onClick={event => openDetail(task, event.currentTarget)}
          className="kanban-card w-full min-w-0 rounded-xl border border-slate-200 bg-white text-left shadow-sm motion-safe:transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700">
          <span className="kanban-card-title line-clamp-2 font-bold text-slate-900">{task.title}</span>
          <span className="kanban-card-assignee flex min-w-0 items-center gap-2 text-sm text-slate-600">
            <Avatar name={assignee?.name || '?'} color={assignee?.avatarColor} size="sm" />
            <span className="truncate">{assignee?.name || task.formerAssigneeLabel || 'someone we used to know'}</span>
          </span>
          <span className="kanban-card-meta flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
            <span className="task-deadline-row"><DeadlineIcon /><span className="sr-only">Hạn hoàn thành</span>
              <time dateTime={task.dueDate || undefined}>{task.dueDate && Number.isFinite(new Date(task.dueDate).getTime()) ? formatTaskDeadline(new Date(task.dueDate)) : 'Chưa bổ sung thời hạn'}</time>
              {task.status !== 'done' && task.dueDate && new Date(task.dueDate) < now && <Badge className="task-deadline-badge bg-red-50 text-red-700 ring-red-200">Quá hạn</Badge>}
            </span>
            {task.reviewComment && (task.status === 'done' || task.lastReviewDecision === 'rejected') && <span className="shrink-0 font-semibold text-indigo-700" aria-label={task.status === 'done' ? 'Nhận xét duyệt' : 'Yêu cầu chỉnh sửa'} title={task.status === 'done' ? 'Nhận xét duyệt' : 'Yêu cầu chỉnh sửa'}>↳</span>}
          </span>
        </button>;
      })}</section>)}</div></>}
      </div>
    </>}
    {detail && detail.context === context && detailTask && <TaskDetailModal dialogRef={detailDialogRef}
      task={detailTask} team={data.team} asOf={now.toISOString()} closeRef={detailCloseRef} onClose={closeDetail} busy={busy} error={error}
      assignee={(() => { const assignee = data.team.members.find(item => item._id === detailTask.assigneeId); return assignee ? <ProfileLink member={assignee} appearance="assignee" /> : detailTask.formerAssigneeLabel || 'someone we used to know'; })()}
      showDetails={detailMode !== 'edit' && detailMode !== 'reassign'}
      showFeedback={detailTask.status === 'done' || detailTask.lastReviewDecision === 'rejected'}
      footer={detailMode === 'view' ? <>
          {leader && <><Button variant="secondary" disabled={busy} onClick={event => openEditor(detailTask, event.currentTarget)}>Sửa</Button><Button variant="dangerGhost" disabled={busy} onClick={() => changeDetailMode('delete')}>Xóa Task</Button></>}
          {(() => { const task = detailTask, isAssignee = task.assigneeId === user?._id; return <>
          {task.status === 'todo' && (
            <div className="flex min-h-11 items-center [&>p]:text-xs [&>p]:text-slate-500">
              {isAssignee ? (
                <Button density="compact" variant="primary"
                  type="button"
                  disabled={busy}
                  onClick={() => act(() => teamsApi.status(id, task._id, 'in_progress'), null, `Đã nhận việc “${task.title}”.`)}

                >
                  Nhận việc
                </Button>
              ) : (
                <p className="text-xs text-slate-500">Chờ người được giao nhận việc</p>
              )}
            </div>
          )}

          {task.status === 'in_progress' && (
            <div className="flex min-h-11 items-center [&>p]:text-xs [&>p]:text-slate-500">
              {isAssignee ? (
                <Button density="compact" variant="primary"
                  type="button"
                  disabled={busy}
                  onClick={() => act(() => teamsApi.status(id, task._id, 'in_review'), null, `Đã gửi nhắc duyệt hoàn thành cho “${task.title}”.`)}

                >
                  Gửi duyệt
                </Button>
              ) : (
                <p className="text-xs text-slate-500">Đang được người nhận thực hiện</p>
              )}
            </div>
          )}

          {task.status === 'in_review' && (
            leader ? <Button  disabled={busy} onClick={() => openReview(task)}>Duyệt Task</Button>
              : <p className="flex min-h-11 items-center text-xs text-slate-500">Đang chờ Trưởng nhóm duyệt hoàn thành</p>
          )}

          {leader && task.status === 'done' && <Button variant="secondary" disabled={busy} onClick={() => changeDetailMode('reopen')}>Mở lại</Button>}
          {task.status === 'done' && !leader && <p className="text-sm text-slate-500">Công việc đã hoàn thành</p>}

          </>; })()}
        </> : null}
      aria-modal="true" aria-labelledby="task-detail-title" onKeyDown={event => {
        if (event.key === 'Escape' && assigneePickerOpen) { event.preventDefault(); event.stopPropagation(); setAssigneePickerOpen(false); assigneePickerRef.current?.querySelector?.('[aria-haspopup="listbox"]')?.focus(); return; }
      }} onCancel={event => { event.preventDefault(); closeDetail(); }}
      >
      {detailMode === 'edit' || detailMode === 'reassign' ? <>
        <div hidden={detailMode !== 'edit'}>{taskEditor}</div>
        {detailMode === 'reassign' && <div className="space-y-4">
          <p>Giao cho người khác sẽ đưa Task về Cần làm và xóa nhận xét duyệt cũ. Tiếp tục?</p>
          <div className="task-detail-actions"><Button variant="secondary" disabled={busy} onClick={() => changeDetailMode('edit')}>Hủy</Button>
            <Button busy={busy} onClick={() => {
              const draft = reassignmentRef.current;
              if (!leader || !draft || !isCurrent(draft.context) || draft.context !== context || editorRef.current?.key !== draft.key) return;
              act(() => teamsApi.saveTask(id, draft.taskId, draft.input), () => { closeEditor(draft.key); reassignmentRef.current = null; setReassignment(null); });
            }}>Xác nhận giao lại</Button></div>
          {reassignment && <p className="text-sm text-slate-500">{reassignment.input.title}</p>}
        </div>}
      </> : <>
        {detailMode === 'review' && review && leader && <>
      <form onSubmit={submitReview} className="space-y-4">
        <h2 id="task-review-heading" className="text-lg font-bold text-slate-900">Duyệt Task</h2>
        <fieldset disabled={busy} className="space-y-2">
          <legend className="text-sm font-semibold text-slate-700">Kết quả duyệt</legend>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm"><input type="radio" name="decision" value="approve" checked={reviewDecision === 'approve'} onChange={() => setReviewDecision('approve')} />Chấp nhận</label>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 text-sm"><input type="radio" name="decision" value="reject" checked={reviewDecision === 'reject'} onChange={() => setReviewDecision('reject')} />Yêu cầu sửa</label>
        </fieldset>
        {reviewDecision === 'reject' && <p className="text-xs text-slate-600">Task sẽ trở về Đang thực hiện kèm nhận xét.</p>}
        <label className="block text-sm font-medium text-slate-700">Nhận xét duyệt (bắt buộc)
          <Input as="textarea" density="standard" rows={4} required maxLength={2000} disabled={busy}
            value={reviewComments[review.task._id] || ''} onChange={event => setReviewComments(prev => ({ ...prev, [review.task._id]: event.target.value }))}
            aria-describedby={reviewError ? 'task-review-error' : undefined} className="font-normal" />
        </label>
        {reviewError && <div id="task-review-error" role="alert"><ErrorMessage message={reviewError} /></div>}
        <div className="task-detail-actions">
          <Button ref={reviewCancelRef} variant="secondary" disabled={busy} onClick={closeReview}>Hủy</Button>
          <Button type="submit" busy={busy}>Xác nhận</Button>
        </div>
      </form>

        </>}
        {(detailMode === 'delete' || detailMode === 'reopen') && leader && <div className="space-y-4 border-t border-slate-100 pt-4">
          <p>{detailMode === 'delete' ? 'Xóa Task này? Thao tác không thể hoàn tác.' : (!detailTask.assigneeId || !data.team.members.some(item => item._id === detailTask.assigneeId)) ? 'Mở lại Task sẽ đưa về Đang thực hiện, giao lại cho Trưởng nhóm và xóa nhận xét duyệt cũ. Tiếp tục?' : 'Mở lại Task sẽ đưa về Đang thực hiện và xóa nhận xét duyệt cũ. Tiếp tục?'}</p>
          <div className="task-detail-actions"><Button variant="secondary" disabled={busy} onClick={() => changeDetailMode('view')}>Hủy</Button>
            <Button variant={detailMode === 'delete' ? 'danger' : 'primary'} busy={busy} onClick={() => {
              if (!leader || !isCurrent(context) || detailRef.current !== detail) return;
              if (detailMode === 'delete') act(() => teamsApi.deleteTask(id, detailTask._id), () => { detailRef.current = null; setDetail(null); }, 'Đã xóa công việc.');
              else if (detailTask.status === 'done') act(() => teamsApi.reopenTask(id, detailTask._id), () => setDetailMode('view'), `Đã mở lại công việc “${detailTask.title}”.`);
            }}>{detailMode === 'delete' ? 'Xác nhận xóa' : 'Xác nhận mở lại'}</Button></div>
        </div>}

      </>}
    </TaskDetailModal>}
    {memberAction && data && (() => {
      const targetId = memberAction.member?._id;
      const isLeave = memberAction.type === 'leave';
      const isDelete = memberAction.type === 'delete';
      const remainingMembers = data.team.members.filter(m => m._id !== targetId);
      const incompleteCount = data.tasks.filter(t => t.assigneeId === targetId && t.status !== 'done').length;
      const doneCountForMember = data.tasks.filter(t => t.assigneeId === targetId && t.status === 'done').length;
      return (
        <dialog ref={memberDialogRef}
            aria-modal="true"
            aria-labelledby="member-action-title"
            onKeyDown={containDialogFocus}
            onCancel={event => { event.preventDefault(); closeMemberModal(); }}
            className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-slate-900/40"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="member-action-title" className="text-lg font-bold text-slate-900">
                {isDelete ? 'Xác nhận xóa đội' : isLeave ? 'Xác nhận rời khỏi nhóm' : 'Xác nhận xóa thành viên'}
              </h2>
              <Button variant="ghost" density="compact"
                type="button"
                aria-label="Đóng"
                disabled={busy}
                onClick={closeMemberModal}
              >
                ×
              </Button>
            </div>
            <p className="break-words [overflow-wrap:anywhere] text-sm leading-6 text-slate-700">
              {isDelete
                ? <>Bạn có chắc chắn muốn xóa đội <strong>{data.team.name}</strong>? Toàn bộ công việc và yêu cầu tham gia của đội sẽ bị xóa và không thể khôi phục.</>
                : isLeave
                ? <>Bạn có chắc chắn muốn rời khỏi đội <strong>{data.team.name}</strong>?</>
                : <>Bạn có chắc chắn muốn xóa <strong>{memberAction.member?.name}</strong> khỏi đội <strong>{data.team.name}</strong>?</>}
            </p>
            {memberError && <ErrorMessage message={memberError} />}
            {!isDelete && incompleteCount > 0 && remainingMembers.length > 0 && (
              <label className="block text-sm font-medium text-slate-700">
                Bàn giao {incompleteCount} công việc chưa hoàn thành cho
                <Input as="select" density="compact"
                  value={reassignTo || data.team.leaderId}
                  onChange={e => setReassignTo(e.target.value)}
                  disabled={busy}
                >
                  {remainingMembers.map(m => (
                    <option key={m._id} value={m._id}>
                      {m.name}{m._id === data.team.leaderId ? ' · Trưởng nhóm' : ''}
                    </option>
                  ))}
                </Input>
              </label>
            )}
            {!isDelete && doneCountForMember > 0 && (
              <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                {doneCountForMember} công việc đã hoàn thành sẽ được gán cho <strong>someone we used to know</strong> (nếu mở lại sẽ giao cho Trưởng nhóm).
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
              <Button ref={memberCancelRef} density="compact" variant="secondary" disabled={busy} onClick={closeMemberModal}>Hủy</Button>
              <Button density="compact" variant="danger" busy={busy} onClick={confirmMemberAction}>
                {isDelete ? 'Xóa đội' : isLeave ? 'Xác nhận rời nhóm' : 'Xóa thành viên'}
              </Button>
            </div>
        </dialog>
      );
    })()}
  </section>;
}

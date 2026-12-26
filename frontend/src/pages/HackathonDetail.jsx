import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getHackathon } from '../api/hackathons.js';
import { cacheHackathonDetail, getCachedHackathon, isCacheFallbackError } from '../features/hackathons/hackathonCache.js';
import OfflineCacheNotice from '../features/hackathons/OfflineCacheNotice.jsx';
import { myTasksReturn } from '../features/tasks/myTasksNavigation.js';
import { teamsApi } from '../api/teams.js';
import { useAuth } from '../context/AuthContext.jsx';
import ProfileLink from '../components/ProfileLink.jsx';
import Button, { buttonClassName } from '../components/Button.jsx';
import Badge from '../components/Badge.jsx';
import Input from '../components/Input.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import '../features/hackathons/hackathonDetail.css';
import { DetailIcon, EventHeader, EventTimeline, EventActionPanel } from '../features/hackathons/DetailSections.jsx';

export default function HackathonDetail() {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true });
  const [revision, setRevision] = useState(0);
  const [showPublicTeams, setShowPublicTeams] = useState(false);
  const [publicTeams, setPublicTeams] = useState(null);
  const [teamsLoading, setTeamsLoading] = useState(false);
  const [teamsError, setTeamsError] = useState('');
  const [teamsRevision, setTeamsRevision] = useState(0);
  const [messages, setMessages] = useState({});
  const [requestBusyId, setRequestBusyId] = useState('');
  const [requestNotice, setRequestNotice] = useState('');
  const [requestError, setRequestError] = useState('');

  const fromSearch = location.state?.fromSearch;
  const tasksReturn = myTasksReturn(location.state?.fromMyTasks);
  const backTo = tasksReturn || (typeof fromSearch === 'string' && fromSearch.startsWith('?') ? `/${fromSearch}` : '/');

  useEffect(() => {
    const controller = new AbortController(); setState({ loading: true });
    getHackathon(id, controller.signal).then(item => {
      if (controller.signal.aborted) return;
      cacheHackathonDetail(item);
      setState({ item });
    }).catch(error => {
      if (controller.signal.aborted) return;
      if (isCacheFallbackError(error)) {
        const cached = getCachedHackathon(id);
        if (cached) { setState({ item: cached.item, fromCache: true, cachedAt: cached.savedAt }); return; }
      }
      setState({ error: error.response?.data?.message || 'Không thể kết nối máy chủ.' });
    });
    return () => controller.abort();
  }, [id, revision]);

  useEffect(() => {
    setShowPublicTeams(false);
    setPublicTeams(null);
    setTeamsError('');
    setRequestNotice('');
    setRequestError('');
    setMessages({});
  }, [id]);

  useEffect(() => {
    if (!showPublicTeams) return;
    const controller = new AbortController();
    setTeamsLoading(true);
    setTeamsError('');
    teamsApi.publicByHackathon(id, controller.signal)
      .then(list => { if (!controller.signal.aborted) setPublicTeams(list); })
      .catch(error => { if (!controller.signal.aborted) setTeamsError(error.response?.data?.message || 'Không tải được danh sách đội tuyển thành viên.'); })
      .finally(() => { if (!controller.signal.aborted) setTeamsLoading(false); });
    return () => controller.abort();
  }, [id, showPublicTeams, teamsRevision, user?._id]);

  async function submitJoinRequest(team) {
    if (requestBusyId) return;
    setRequestBusyId(team._id);
    setRequestError('');
    setRequestNotice('');
    try {
      await teamsApi.requestJoin(team._id, (messages[team._id] || '').trim());
      setRequestNotice(`Đã gửi yêu cầu tham gia đội “${team.name}”.`);
      setMessages(prev => ({ ...prev, [team._id]: '' }));
      setTeamsRevision(v => v + 1);
    } catch (error) {
      setRequestError(error.response?.data?.message || 'Không thể gửi yêu cầu tham gia.');
    } finally {
      setRequestBusyId('');
    }
  }

  if (state.loading) return <div role="status" aria-label="Đang tải chi tiết Hackathon" className="space-y-5"><p className="text-sm text-slate-600">Đang tải chi tiết…</p><div aria-hidden="true" className="h-36 rounded-xl bg-slate-100 motion-safe:animate-pulse" /><div aria-hidden="true" className="h-64 rounded-xl bg-slate-100 motion-safe:animate-pulse" /></div>;
  if (state.error) return <section className="hd-page hd-error"><ErrorMessage message={state.error} onRetry={() => setRevision(value => value + 1)} /><Link className="hh-link" to={backTo}>{tasksReturn ? 'Về Công việc' : 'Về danh sách'}</Link></section>;
  const item = state.item;
  const isOpen = new Date(item.registrationDeadline) >= new Date();
  const stage = item.endDate && new Date(item.endDate) < new Date() ? 'Đã kết thúc' : new Date(item.startDate) <= new Date() ? 'Đang diễn ra' : 'Sắp diễn ra';

  return <article className="hd-page">
    <nav className="hd-breadcrumb" aria-label="Điều hướng đường dẫn"><Link className="hh-link" to={backTo}><DetailIcon name="arrow" />{tasksReturn ? 'Công việc' : 'Khám phá'}</Link><span aria-hidden="true">/</span><span aria-current="page">Chi tiết cuộc thi</span></nav>
    {state.fromCache && <OfflineCacheNotice savedAt={state.cachedAt} onRetry={() => setRevision(value => value + 1)} />}
    <EventHeader item={item} isOpen={isOpen} stage={stage} />
    <div className="hd-main-grid">
      <div className="hd-main-content">
        {item.description?.trim() && <section className="hd-overview" aria-labelledby="hd-overview-title"><h2 id="hd-overview-title">Về cuộc thi</h2><p>{item.description}</p></section>}
        <EventTimeline item={item} />
      </div>
      <EventActionPanel item={item} isOpen={isOpen} />
    </div>
      <section aria-label="Các đội tuyển thành viên" className="hd-teams">
        <div className="hd-teams-header">
          <div className="hd-teams-title"><DetailIcon name="people" /><div><h2>Cùng đội, cùng thử thách</h2><p>Các đội công khai đang tìm đồng đội cho cuộc thi này.</p></div></div>
          <button type="button" className="hd-teams-refresh" disabled={teamsLoading} aria-controls="hd-public-teams" aria-expanded={showPublicTeams} onClick={() => { if (showPublicTeams) setTeamsRevision(v => v + 1); else setShowPublicTeams(true); }}><DetailIcon name={showPublicTeams ? 'refresh' : 'people'} />{teamsLoading ? 'Đang tải…' : showPublicTeams ? 'Làm mới' : 'Xem các đội tuyển thành viên'}</button>
        </div>

        {!showPublicTeams && <div className="hd-teams-placeholder"><p>Tìm đội phù hợp và gửi lời nhắn giới thiệu của bạn.</p></div>}

        <div id="hd-public-teams" aria-busy={teamsLoading} className="space-y-4">
        {requestNotice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">{requestNotice}</p>}
        {requestError && <ErrorMessage message={requestError} />}
        {teamsError && <ErrorMessage message={teamsError} onRetry={() => setTeamsRevision(v => v + 1)} />}

        {teamsLoading && !publicTeams ? (
          <p role="status" className="text-sm text-slate-600">Đang tải danh sách đội…</p>
        ) : publicTeams && !publicTeams.length ? (
          <p className="hd-team-empty"><DetailIcon name="people" />
            Chưa có đội công khai nào cho cuộc thi này.
          </p>
        ) : publicTeams && (
          <div className="hd-team-grid">
            {publicTeams.map(team => (
              <article key={team._id} className="hd-team-card">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="break-words text-base font-bold text-slate-900">{team.name}</h3>
                    <Badge className="bg-emerald-50 text-emerald-800 ring-emerald-200">Công khai · {team.memberCount} thành viên</Badge>
                  </div>
                  {team.leader && (
                    <p className="text-xs text-slate-600">
                      Trưởng nhóm: <ProfileLink member={team.leader} />
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-3">
                  {!user ? (
                    <Link to="/login" state={{ from: location.pathname + location.search }} className={buttonClassName('secondary', 'compact')}>
                      Đăng nhập để gửi yêu cầu
                    </Link>
                  ) : team.isMember ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-emerald-700">Bạn đang ở trong đội này</span>
                      <Link to={`/teams/${team._id}`} className={buttonClassName('secondary', 'compact')}>Mở đội →</Link>
                    </div>
                  ) : team.hasTeamInHackathon ? (
                    <p className="text-xs text-slate-500">Bạn đã thuộc một đội khác trong cuộc thi này.</p>
                  ) : team.myRequestStatus === 'pending' ? (
                    <p className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                      Chờ Trưởng nhóm duyệt
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {team.myRequestStatus === 'rejected' && (
                        <p className="text-xs text-red-700">Yêu cầu trước đó đã bị từ chối.</p>
                      )}
                      <Input density="compact"
                        type="text"
                        aria-label={`Lời nhắn cho đội ${team.name}`}
                        maxLength={500}
                        value={messages[team._id] || ''}
                        onChange={e => setMessages(prev => ({ ...prev, [team._id]: e.target.value }))}
                        placeholder="Lời nhắn (tùy chọn)…"
                        className="mt-0"
                      />
                      <Button
                        disabled={Boolean(requestBusyId)}
                        busy={requestBusyId === team._id}
                        onClick={() => submitJoinRequest(team)}
                        density="compact"
                      >
                        Gửi yêu cầu tham gia
                      </Button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
        </div>
      </section>
  </article>;
}

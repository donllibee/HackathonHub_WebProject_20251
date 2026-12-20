import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getHackathon } from '../api/hackathons.js';
import { myTasksReturn } from '../features/tasks/myTasksNavigation.js';
import { teamsApi } from '../api/teams.js';
import { useAuth } from '../context/AuthContext.jsx';
import SaveButton from '../features/registrations/SaveButton.jsx';
import ProfileLink from '../components/ProfileLink.jsx';
import Button from '../components/Button.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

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
    getHackathon(id, controller.signal).then(item => { if (!controller.signal.aborted) setState({ item }); }).catch(error => {
      if (!controller.signal.aborted) setState({ error: error.response?.data?.message || 'Không thể kết nối máy chủ.' });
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
      setRequestNotice(`Đã gửi yêu cầu tham gia đội “${team.name}”. Hãy chờ Trưởng nhóm duyệt.`);
      setMessages(prev => ({ ...prev, [team._id]: '' }));
      setTeamsRevision(v => v + 1);
    } catch (error) {
      setRequestError(error.response?.data?.message || 'Không thể gửi yêu cầu tham gia.');
    } finally {
      setRequestBusyId('');
    }
  }

  if (state.loading) return <p role="status">Đang tải chi tiết…</p>;
  if (state.error) return <section><p role="alert">{state.error}</p><button className="my-4 underline" onClick={() => setRevision(value => value + 1)}>Thử lại</button><p><Link to={backTo}>{tasksReturn ? "Về Công việc" : "Về danh sách"}</Link></p></section>;
  const item = state.item;
  const isOpen = new Date(item.registrationDeadline) >= new Date();
  return <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
    <div>
      <Link to={backTo} className="inline-flex items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 no-underline hover:bg-indigo-100">{tasksReturn ? '← Công việc' : '← Danh sách Hackathon'}</Link>
      <div className="my-4 flex flex-wrap items-center gap-3">
        <h1 className="break-words text-2xl font-bold sm:text-3xl">{item.title}</h1>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isOpen ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}>
          {isOpen ? 'Đang mở đăng ký' : 'Đã hết hạn đăng ký'}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SaveButton key={item._id} hackathonId={item._id} />
        <a href={item.registrationUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white no-underline hover:bg-indigo-800">Trang đăng ký chính thức</a>
        {item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-slate-400 px-4 py-2.5 text-sm font-semibold text-slate-700 no-underline hover:bg-slate-100">Nguồn thông tin</a>}
        <button
          type="button"
          aria-expanded={showPublicTeams}
          onClick={() => setShowPublicTeams(open => !open)}
          className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:border-indigo-300 hover:bg-indigo-100"
        >
          {showPublicTeams ? 'Ẩn các đội tuyển thành viên' : 'Các đội tuyển thành viên'}
        </button>
      </div>
    </div>

    {showPublicTeams && (
      <section aria-label="Các đội công khai đang tuyển thành viên" className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50/40 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Các đội công khai đang tuyển thành viên</h2>
            <p className="mt-0.5 text-xs text-slate-600">Chỉ hiển thị các đội ở chế độ Công khai (Public). Gửi yêu cầu tham gia để Trưởng nhóm xét duyệt.</p>
          </div>
          <Button variant="ghost" onClick={() => setTeamsRevision(v => v + 1)} className="border border-slate-200 bg-white py-1.5 text-xs hover:bg-slate-50">Làm mới</Button>
        </div>

        {requestNotice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">{requestNotice}</p>}
        {requestError && <ErrorMessage message={requestError} />}
        {teamsError && <ErrorMessage message={teamsError} onRetry={() => setTeamsRevision(v => v + 1)} />}

        {teamsLoading && !publicTeams ? (
          <p role="status" className="text-sm text-slate-600">Đang tải danh sách đội công khai…</p>
        ) : publicTeams && !publicTeams.length ? (
          <p className="rounded-xl border border-slate-200 bg-white p-5 text-center text-sm text-slate-600">
            Chưa có đội công khai nào tuyển thành viên cho cuộc thi này.
          </p>
        ) : publicTeams && (
          <div className="grid gap-3 md:grid-cols-2">
            {publicTeams.map(team => (
              <article key={team._id} className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="break-words text-base font-bold text-slate-900">{team.name}</h3>
                    <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
                      Công khai · {team.memberCount} thành viên
                    </span>
                  </div>
                  {team.leader && (
                    <p className="text-xs text-slate-600">
                      Trưởng nhóm: <ProfileLink member={team.leader} />
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-3">
                  {!user ? (
                    <Link to="/login" state={{ from: location.pathname + location.search }} className="inline-flex rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 no-underline hover:bg-indigo-100">
                      Đăng nhập để gửi yêu cầu
                    </Link>
                  ) : team.isMember ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-emerald-700">Bạn đang ở trong đội này</span>
                      <Link to={`/teams/${team._id}`} className="inline-flex rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 no-underline hover:bg-indigo-100">Mở đội →</Link>
                    </div>
                  ) : team.hasTeamInHackathon ? (
                    <p className="text-xs text-slate-500">Bạn đã thuộc một đội khác trong cuộc thi này.</p>
                  ) : team.myRequestStatus === 'pending' ? (
                    <p className="inline-flex rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                      Đã gửi yêu cầu — chờ Trưởng nhóm duyệt
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {team.myRequestStatus === 'rejected' && (
                        <p className="text-xs text-red-700">Yêu cầu trước đó đã bị từ chối. Bạn có thể gửi lại.</p>
                      )}
                      <input
                        type="text"
                        maxLength={500}
                        value={messages[team._id] || ''}
                        onChange={e => setMessages(prev => ({ ...prev, [team._id]: e.target.value }))}
                        placeholder="Lời nhắn giới thiệu ngắn (tùy chọn)…"
                        className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                      />
                      <Button
                        busy={requestBusyId === team._id}
                        onClick={() => submitJoinRequest(team)}
                        className="min-h-9 bg-indigo-700 px-3 py-1.5 text-xs text-white hover:bg-indigo-800"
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
      </section>
    )}

    <dl className="grid gap-3 break-words rounded-xl bg-slate-50 p-4 sm:grid-cols-2">{[['Ban tổ chức', item.organizer], ['Chủ đề', item.topic], ['Hình thức', item.format], ['Địa điểm', item.location], ['Hạn đăng ký', new Date(item.registrationDeadline).toLocaleString('vi-VN')], ['Bắt đầu', new Date(item.startDate).toLocaleString('vi-VN')], ...(item.endDate ? [['Kết thúc', new Date(item.endDate).toLocaleString('vi-VN')]] : [])].map(([label, value]) => <div key={label}><dt className="text-sm text-slate-600">{label}</dt><dd className="font-medium text-slate-900">{value}</dd></div>)}</dl>
    <p className="whitespace-pre-wrap break-words leading-relaxed text-slate-800">{item.description}</p>
  </article>;
}

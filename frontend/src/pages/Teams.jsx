import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { teamsApi } from '../api/teams.js';
import { listHackathons } from '../api/hackathons.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';

const navButtonClass = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-medium text-indigo-700 no-underline motion-safe:transition-colors hover:border-indigo-300 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600';

export default function Teams() {
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const [options, setOptions] = useState([]), [optionsError, setOptionsError] = useState(''), [optionsBusy, setOptionsBusy] = useState(false);
  const [page, setPage] = useState(1), [total, setTotal] = useState(0);
  const [formError, setFormError] = useState('');
  const [visibility, setVisibility] = useState('private');
  const [inviteCode, setInviteCode] = useState(''), [joinBusy, setJoinBusy] = useState(false), [joinError, setJoinError] = useState(''), [joinedTeam, setJoinedTeam] = useState(null);

  useEffect(() => {
    const controller = new AbortController(); setData(null); setError('');
    teamsApi.list(controller.signal).then(setData).catch(e => { if (!controller.signal.aborted) setError(e.response?.data?.message || 'Không tải được đội.'); });
    return () => controller.abort();
  }, [revision]);
  useEffect(() => {
    const controller = new AbortController(); setOptions([]); setOptionsError(''); setOptionsBusy(true);
    listHackathons({ page, limit: 50 }, false, controller.signal).then(result => { if (!controller.signal.aborted) { setOptions(result.items); setTotal(result.total); } }).catch(e => { if (!controller.signal.aborted) setOptionsError(e.response?.data?.message || 'Không tải được danh sách Hackathon. Hãy thử lại.'); }).finally(() => { if (!controller.signal.aborted) setOptionsBusy(false); });
    return () => controller.abort();
  }, [page, revision]);

  async function create(event) {
    event.preventDefault(); setBusy(true); setFormError(''); const form = event.currentTarget;
    const payload = { ...Object.fromEntries(new FormData(form)), visibility };
    try { await teamsApi.create(payload); form.reset(); setVisibility('private'); setRevision(v => v + 1); }
    catch (e) { setFormError(e.response?.data?.message || 'Không tạo được đội.'); }
    finally { setBusy(false); }
  }

  async function join(event) {
    event.preventDefault();
    const cleaned = inviteCode.trim().toUpperCase();
    if (!/^[0-9A-F]{16}$/.test(cleaned)) {
      setJoinError('Mã mời phải gồm đúng 16 ký tự (0-9, A-F).');
      return;
    }
    setJoinBusy(true); setJoinError(''); setJoinedTeam(null);
    try {
      const team = await teamsApi.join(cleaned);
      setInviteCode('');
      setJoinedTeam(team);
      setRevision(v => v + 1);
    } catch (e) {
      setJoinError(e.response?.data?.message || 'Không thể tham gia đội. Hãy kiểm tra lại mã mời.');
    } finally {
      setJoinBusy(false);
    }
  }

  return <section className="space-y-6">
    <div>
      <h1 className="text-2xl font-bold sm:text-3xl">Đội thi của tôi</h1>
      <p className="mt-1 text-sm text-slate-600">Tạo đội Công khai (tuyển thành viên trên trang Hackathon) hoặc đội Riêng tư (tham gia bằng mã mời 16 ký tự).</p>
    </div>
    {error && <ErrorMessage message={error} onRetry={() => setRevision(v => v + 1)} />}

    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <form onSubmit={create} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Tạo đội mới</h2>
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <label className="min-w-0 text-sm font-medium text-slate-700">Tên đội <Input className="mt-1.5 w-full min-w-0 rounded-lg border border-slate-300 p-2.5 font-normal" name="name" required maxLength={100} placeholder="Ví dụ: Team Alpha" /></label>
          <div className="min-w-0">
            <label className="block min-w-0 text-sm font-medium text-slate-700">Cuộc thi <Input as="select" className="mt-1.5 w-full max-w-full min-w-0 truncate rounded-lg border border-slate-300 p-2.5 font-normal" name="hackathonId" required defaultValue=""><option value="" disabled>{optionsBusy ? 'Đang tải cuộc thi…' : 'Chọn cuộc thi'}</option>{options.map(h => <option key={h._id} value={h._id}>{h.title}</option>)}</Input></label>
          </div>
        </div>
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium text-slate-700">Loại đội</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ['private', 'Riêng tư (Private)', 'Ẩn khỏi trang Hackathon. Chỉ vào bằng mã mời 16 ký tự.'],
              ['public', 'Công khai (Public)', 'Hiện ở mục tuyển thành viên trên trang Hackathon để người dùng gửi yêu cầu.'],
            ].map(([value, label, desc]) => {
              const active = visibility === value;
              return (
                <label
                  key={value}
                  className={`flex cursor-pointer flex-col gap-0.5 rounded-lg border p-3 text-xs motion-safe:transition-colors ${active ? 'border-indigo-300 bg-indigo-50/70 text-indigo-900' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
                >
                  <span className="flex items-center gap-2 font-semibold text-slate-900">
                    <input
                      type="radio"
                      name="visibility"
                      value={value}
                      checked={active}
                      onChange={() => setVisibility(value)}
                      className="accent-indigo-700"
                    />
                    {label}
                  </span>
                  <span className="pl-5 text-[11px] text-slate-600">{desc}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <Button variant="secondary" disabled={page === 1 || optionsBusy} onClick={() => setPage(p => p - 1)} className="min-h-8 rounded-lg border border-slate-300 px-2.5 py-1 disabled:opacity-40">Trước</Button>
            <span>Trang {page}/{Math.max(1, Math.ceil(total / 50))} cuộc thi</span>
            <Button variant="secondary" disabled={optionsBusy || page * 50 >= total} onClick={() => setPage(p => p + 1)} className="min-h-8 rounded-lg border border-slate-300 px-2.5 py-1 disabled:opacity-40">Tiếp</Button>
          </div>
          <Button type="submit" disabled={busy || optionsBusy || !options.length} className="rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-60">{busy ? 'Đang tạo…' : '+ Tạo đội'}</Button>
        </div>
        {formError && <ErrorMessage message={formError} />}
        {optionsError && <ErrorMessage message={optionsError} onRetry={() => setRevision(v => v + 1)} />}
      </form>

      <form onSubmit={join} className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-5 shadow-sm">
        <div className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Tham gia đội riêng tư bằng mã mời</h2>
            <p className="mt-0.5 text-xs text-slate-600">Mã mời gồm 16 ký tự và chỉ có hiệu lực trong 10 phút. Muốn vào đội công khai, hãy gửi yêu cầu từ trang chi tiết Hackathon.</p>
          </div>
          <label className="block min-w-0 text-sm font-medium text-slate-700">Mã mời
            <Input
              className="mt-1.5 w-full min-w-0 rounded-lg border border-slate-300 bg-white p-2.5 font-mono uppercase tracking-wider font-normal"
              name="inviteCode"
              value={inviteCode}
              onChange={e => setInviteCode(e.target.value.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 16))}
              maxLength={16}
              required
              placeholder="VD: A1B2C3D4E5F67890"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-500">{inviteCode.length}/16 ký tự</span>
          <Button type="submit" busy={joinBusy} disabled={inviteCode.trim().length !== 16}>Tham gia đội</Button>
        </div>
        {joinError && <ErrorMessage message={joinError} />}
        {joinedTeam && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
            <span>Đã tham gia đội <strong>{joinedTeam.name}</strong>!</span>
            <Link className={navButtonClass} to={`/teams/${joinedTeam._id}`}>Mở đội →</Link>
          </div>
        )}
      </form>
    </div>

    {data ? (!data.length ? <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">Bạn chưa có đội thi.</p> : <div className="grid gap-4 md:grid-cols-2">{data.map(team => {
      const isPublic = team.visibility === 'public';
      return <article className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm motion-safe:transition-shadow hover:shadow-md" key={team._id}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="break-words text-lg font-bold text-slate-900">{team.name}</h2>
            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${isPublic ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-slate-100 text-slate-700 ring-slate-200'}`}>
              {isPublic ? 'Công khai' : 'Riêng tư'}
            </span>
          </div>
          <p className="mt-1 break-words text-sm text-slate-600">
            {team.hackathon?.title}
            {team.hackathon?.archived && <span className="ml-2 inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">Đã lưu trữ</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className={navButtonClass} to={`/teams/${team._id}`}>Chi tiết đội</Link>
          <Link className={navButtonClass} to={`/teams/${team._id}/board`}>Bảng công việc</Link>
        </div>
      </article>;
    })}</div>) : !error && <Loading>Đang tải đội…</Loading>}
  </section>;
}

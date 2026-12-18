import Button from '../components/Button.jsx';
import Input from '../components/Input.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { teamsApi } from '../api/teams.js';
import { listHackathons } from '../api/hackathons.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
export default function Teams() {
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const [options, setOptions] = useState([]), [optionsError, setOptionsError] = useState(''), [optionsBusy, setOptionsBusy] = useState(false);
  const [page, setPage] = useState(1), [total, setTotal] = useState(0);
  const [formError, setFormError] = useState('');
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
    try { await teamsApi.create(Object.fromEntries(new FormData(form))); form.reset(); setRevision(v => v + 1); }
    catch (e) { setFormError(e.response?.data?.message || 'Không tạo được đội.'); }
    finally { setBusy(false); }
  }
  return <section className="space-y-5"><h1 className="text-2xl font-bold">Đội thi của tôi</h1>
    {error && <ErrorMessage message={error} onRetry={() => setRevision(v => v + 1)} />}
    <form onSubmit={create} className="grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
      <label className="min-w-0">Tên đội <Input className="mt-2 w-full min-w-0 rounded border border-slate-400 p-3" name="name" required maxLength={100} /></label>
      <div className="min-w-0">
        <label className="block min-w-0">Cuộc thi <Input as="select" className="mt-2 w-full max-w-full min-w-0 truncate rounded border border-slate-400 p-3" name="hackathonId" required defaultValue=""><option value="" disabled>{optionsBusy ? 'Đang tải cuộc thi…' : 'Chọn cuộc thi'}</option>{options.map(h => <option key={h._id} value={h._id}>{h.title}</option>)}</Input></label>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <Button variant="secondary" disabled={page === 1 || optionsBusy} onClick={() => setPage(p => p - 1)} className="rounded border border-slate-300 px-2 py-1 disabled:opacity-40">Trước</Button>
          <span>Trang {page}/{Math.max(1, Math.ceil(total / 50))} cuộc thi</span>
          <Button variant="secondary" disabled={optionsBusy || page * 50 >= total} onClick={() => setPage(p => p + 1)} className="rounded border border-slate-300 px-2 py-1 disabled:opacity-40">Tiếp</Button>
        </div>
      </div>
      <Button type="submit" disabled={busy || optionsBusy || !options.length} className="self-start rounded-lg bg-indigo-700 px-4 py-3 text-sm font-semibold text-white disabled:opacity-60 sm:mt-8">{busy ? 'Đang tạo…' : 'Tạo đội'}</Button>
    </form>
    {formError && <ErrorMessage message={formError} />}
    {optionsError && <ErrorMessage message={optionsError} onRetry={() => setRevision(v => v + 1)} />}
    {data ? (!data.length ? <p>Bạn chưa có đội thi.</p> : data.map(team => <article className="rounded-xl border border-slate-200 bg-white p-4" key={team._id}><Link className="font-bold text-indigo-700 underline" to={`/teams/${team._id}`}>{team.name}</Link><p className="break-words">{team.hackathon?.title} {team.hackathon?.archived && '(Đã lưu trữ)'}</p></article>)) : !error && <Loading>Đang tải đội…</Loading>}
  </section>;
}

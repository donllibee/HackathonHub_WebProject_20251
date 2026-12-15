import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { teamsApi } from '../api/teams.js';
import { listHackathons } from '../api/hackathons.js';
export default function Teams() {
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const [options, setOptions] = useState([]), [page, setPage] = useState(1), [total, setTotal] = useState(0);
  useEffect(() => {
    const controller = new AbortController(); setData(null); setError('');
    teamsApi.list(controller.signal).then(setData).catch(e => { if (!controller.signal.aborted) setError(e.response?.data?.message || 'Không tải được đội.'); });
    return () => controller.abort();
  }, [revision]);
  useEffect(() => {
    const controller = new AbortController(); setOptions([]);
    listHackathons({ page, limit: 50 }, false, controller.signal).then(result => { if (!controller.signal.aborted) { setOptions(result.items); setTotal(result.total); } }).catch(e => { if (!controller.signal.aborted) setError('Không tải được danh sách Hackathon. Hãy thử lại.'); });
    return () => controller.abort();
  }, [page, revision]);
  async function create(event) {
    event.preventDefault(); setBusy(true); setError(''); const form = event.currentTarget;
    try { await teamsApi.create(Object.fromEntries(new FormData(form))); form.reset(); setRevision(v => v + 1); }
    catch (e) { setError(e.response?.data?.message || 'Không tạo được đội.'); }
    finally { setBusy(false); }
  }
  return <section className="space-y-5"><h1 className="text-2xl font-bold">Đội thi của tôi</h1>
    {error && <p role="alert">{error} <button onClick={() => setRevision(v => v + 1)}>Thử lại</button></p>}
    <form onSubmit={create} className="flex flex-wrap gap-3 rounded bg-white p-4">
      <label>Tên đội <input className="border p-2" name="name" required maxLength={100} /></label>
      <label>Cuộc thi <select className="max-w-full border p-2" name="hackathonId" required defaultValue=""><option value="" disabled>Chọn cuộc thi</option>{options.map(h => <option key={h._id} value={h._id}>{h.title}</option>)}</select></label>
      <button disabled={busy || !options.length}>{busy ? 'Đang tạo…' : 'Tạo đội'}</button>
    </form>
    <div className="flex gap-3"><button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Cuộc thi trước</button><span>Trang {page}</span><button disabled={page * 50 >= total} onClick={() => setPage(p => p + 1)}>Cuộc thi tiếp</button></div>
    {!data ? <p role="status">Đang tải đội…</p> : !data.length ? <p>Bạn chưa có đội thi.</p> : data.map(team => <article className="rounded bg-white p-4" key={team._id}><Link className="font-bold text-indigo-700 underline" to={`/teams/${team._id}`}>{team.name}</Link><p>{team.hackathon?.title} {team.hackathon?.archived && '(Đã lưu trữ)'}</p></article>)}
  </section>;
}

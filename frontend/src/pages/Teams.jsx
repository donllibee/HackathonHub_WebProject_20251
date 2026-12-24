import { DropdownIcon } from '../components/FilterControls.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Button, { buttonClassName } from '../components/Button.jsx';
import Badge from '../components/Badge.jsx';
import Input from '../components/Input.jsx';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { teamsApi } from '../api/teams.js';
import { useRegistrations } from '../features/registrations/RegistrationsContext.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { containDialogFocus } from '../components/dialogFocus.js';

const navButtonClass = buttonClassName('secondary', 'compact');

export default function Teams() {
  const { items: registrations, loading: optionsBusy, error: optionsError, reload: reloadRegistrations } = useRegistrations();
  const [data, setData] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0);
  const [formError, setFormError] = useState('');
  const [visibility, setVisibility] = useState('private');
  const [hackathonQuery, setHackathonQuery] = useState('');
  const [selectedHackathonId, setSelectedHackathonId] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [inviteCode, setInviteCode] = useState(''), [joinBusy, setJoinBusy] = useState(false), [joinError, setJoinError] = useState(''), [joinedTeam, setJoinedTeam] = useState(null);
  const [joinOpen, setJoinOpen] = useState(false);
  const comboRef = useRef(null);
  const inviteInputRef = useRef(null);
  const joinDialog = useRef(null);
  const joinTrigger = useRef(null);
  const listboxId = useId();

  const options = (registrations || []).filter(item => item.hackathon && !item.hackathon.archived);
  const normalizedQuery = hackathonQuery.trim().toLowerCase();
  const filteredOptions = normalizedQuery
    ? options.filter(item => (item.hackathon.title || '').toLowerCase().includes(normalizedQuery))
    : options;

  useEffect(() => {
    const controller = new AbortController(); setData(null); setError('');
    teamsApi.list(controller.signal).then(setData).catch(e => { if (!controller.signal.aborted) setError(e.response?.data?.message || 'Không tải được đội.'); });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    function handlePointerDown(event) {
      if (comboRef.current && !comboRef.current.contains(event.target)) {
        setDropdownOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, []);

  useEffect(() => {
    if (!joinOpen) return;
    const element = joinDialog.current;
    const trigger = joinTrigger.current;
    const overflow = document.body.style.overflow;
    element.showModal();
    inviteInputRef.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = overflow;
      if (trigger?.isConnected) trigger.focus();
    };
  }, [joinOpen]);

  function openJoinModal() {
    setJoinError('');
    setJoinedTeam(null);
    setInviteCode('');
    setJoinOpen(true);
  }

  function selectHackathon(item) {
    setSelectedHackathonId(item.hackathonId);
    setHackathonQuery(item.hackathon.title);
    setDropdownOpen(false);
    setActiveIndex(-1);
    setFormError('');
  }

  function clearHackathon() {
    setSelectedHackathonId('');
    setHackathonQuery('');
    setActiveIndex(-1);
    setDropdownOpen(true);
  }

  function handleComboKeyDown(event) {
    if (event.key === 'Escape') {
      setDropdownOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!dropdownOpen) {
        setDropdownOpen(true);
        setActiveIndex(filteredOptions.length ? 0 : -1);
      } else if (filteredOptions.length) {
        setActiveIndex(prev => (prev + 1) % filteredOptions.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (dropdownOpen && filteredOptions.length) {
        setActiveIndex(prev => (prev <= 0 ? filteredOptions.length - 1 : prev - 1));
      }
      return;
    }
    if (event.key === 'Enter' && dropdownOpen && activeIndex >= 0 && filteredOptions[activeIndex]) {
      event.preventDefault();
      selectHackathon(filteredOptions[activeIndex]);
    }
  }

  async function create(event) {
    event.preventDefault();
    if (!selectedHackathonId) {
      setFormError('Vui lòng chọn một cuộc thi đã lưu hoặc đã đăng ký.');
      setDropdownOpen(true);
      return;
    }
    setBusy(true); setFormError(''); const form = event.currentTarget;
    const payload = { ...Object.fromEntries(new FormData(form)), hackathonId: selectedHackathonId, visibility };
    try {
      await teamsApi.create(payload);
      form.reset();
      setVisibility('private');
      setSelectedHackathonId('');
      setHackathonQuery('');
      setDropdownOpen(false);
      setRevision(v => v + 1);
    }
    catch (e) { setFormError(e.response?.data?.message || 'Không tạo được đội.'); }
    finally { setBusy(false); }
  }

  async function join(event) {
    event.preventDefault();
    const cleaned = inviteCode.trim().toUpperCase();
    if (!/^[0-9A-F]{6}$/.test(cleaned)) {
      setJoinError('Mã mời phải gồm đúng 6 ký tự (0-9, A-F).');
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
    <PageHeader title="Đội thi của tôi" actions={<Button ref={joinTrigger} variant="secondary" onClick={openJoinModal}>Tham gia đội</Button>} />
    {error && <ErrorMessage message={error} onRetry={() => setRevision(v => v + 1)} />}

    <form onSubmit={create} className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Tạo đội mới</h2>
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <label className="min-w-0 text-sm font-medium text-slate-700">Tên đội <Input density="standard" className="font-normal" name="name" required maxLength={100} placeholder="Ví dụ: Team Alpha" /></label>
          <div className="relative min-w-0" ref={comboRef}>
            <label htmlFor={`${listboxId}-input`} className="block min-w-0 text-sm font-medium text-slate-700">Cuộc thi</label>
            <div className="relative mt-2">
              <Input density="standard"
                id={`${listboxId}-input`}
                type="text"
                role="combobox"
                aria-expanded={dropdownOpen}
                aria-controls={listboxId}
                aria-autocomplete="list"
                aria-activedescendant={dropdownOpen && activeIndex >= 0 && filteredOptions[activeIndex] ? `${listboxId}-opt-${filteredOptions[activeIndex]._id}` : undefined}
                disabled={optionsBusy && !options.length}
                value={hackathonQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={e => {
                  setHackathonQuery(e.target.value);
                  setSelectedHackathonId('');
                  setDropdownOpen(true);
                  setActiveIndex(-1);
                }}
                onKeyDown={handleComboKeyDown}
                placeholder={optionsBusy && !options.length ? 'Đang tải cuộc thi…' : options.length ? 'Tìm hoặc chọn cuộc thi…' : 'Chưa có cuộc thi đã lưu'}
                autoComplete="off"
                className="mt-0 pr-12 font-normal"
              />
              {hackathonQuery ? (
                <button
                  type="button"
                  aria-label="Xóa cuộc thi đã chọn"
                  onClick={clearHackathon}
                  className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  ×
                </button>
              ) : (
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"><DropdownIcon expanded={dropdownOpen} /></span>
              )}
            </div>
            <input type="hidden" name="hackathonId" value={selectedHackathonId} />
            {dropdownOpen && (
              <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                {optionsBusy && !options.length ? (
                  <p className="px-3 py-2.5 text-sm text-slate-500">Đang tải cuộc thi…</p>
                ) : !options.length ? (
                  <div className="space-y-2 px-3 py-3 text-center text-sm text-slate-600">
                    <p>Chưa có cuộc thi đã lưu hoặc đã đăng ký.</p>
                    <Link to="/" className={`${navButtonClass} py-1.5 text-xs`}>Khám phá Hackathon →</Link>
                  </div>
                ) : !filteredOptions.length ? (
                  <p className="px-3 py-2.5 text-sm text-slate-500">Không tìm thấy cuộc thi phù hợp.</p>
                ) : (
                  <ul id={listboxId} role="listbox" className="space-y-0.5">
                    {filteredOptions.map((item, idx) => {
                      const selected = item.hackathonId === selectedHackathonId;
                      const active = idx === activeIndex;
                      const isRegistered = item.status === 'registered';
                      return (
                        <li
                          key={item._id}
                          id={`${listboxId}-opt-${item._id}`}
                          role="option"
                          aria-selected={selected}
                          onMouseDown={e => { e.preventDefault(); selectHackathon(item); }}
                          onMouseEnter={() => setActiveIndex(idx)}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${active || selected ? 'bg-indigo-50 text-indigo-900' : 'text-slate-700 hover:bg-slate-50'}`}
                        >
                          <span className="min-w-0 truncate font-medium">{item.hackathon.title}</span>
                          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${isRegistered ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-600'}`}>
                            {isRegistered ? 'Đã đăng ký' : 'Đã lưu'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium text-slate-700">Loại đội</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ['private', 'Riêng tư (Private)'],
              ['public', 'Công khai (Public)'],
            ].map(([value, label]) => {
              const active = visibility === value;
              return (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium motion-safe:transition-colors ${active ? 'border-indigo-300 bg-indigo-50/70 text-indigo-900' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
                >
                  <input
                    type="radio"
                    name="visibility"
                    value={value}
                    checked={active}
                    onChange={() => setVisibility(value)}
                    className="accent-indigo-700"
                  />
                  {label}
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="flex justify-end pt-1">
          <Button type="submit" disabled={busy || (optionsBusy && !options.length) || !options.length} className="px-5">{busy ? 'Đang tạo…' : '+ Tạo đội'}</Button>
        </div>
        {formError && <ErrorMessage message={formError} />}
        {optionsError && <ErrorMessage message={optionsError} onRetry={reloadRegistrations} />}
      </form>

    {joinOpen && (
      <dialog
        ref={joinDialog}
        aria-labelledby={`${listboxId}-join-title`}
        className="hh-modal-overlay"
        onKeyDown={containDialogFocus}
        onCancel={event => { event.preventDefault(); if (!joinBusy) setJoinOpen(false); }}
        onMouseDown={e => { if (e.target === e.currentTarget && !joinBusy) setJoinOpen(false); }}
      >
        <div
          className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 id={`${listboxId}-join-title`} className="text-lg font-bold text-slate-900">Tham gia đội bằng mã</h2>
            <button
              type="button"
              aria-label="Đóng"
              disabled={joinBusy}
              onClick={() => setJoinOpen(false)}
              className={`${buttonClassName('ghost', 'compact')} w-11 text-lg leading-none`}
            >
              ×
            </button>
          </div>
          <form onSubmit={join} className="space-y-4">
            <label className="block min-w-0 text-sm font-medium text-slate-700">Mã mời
              <Input density="standard"
                ref={inviteInputRef}
                className="font-mono uppercase tracking-wider font-normal"
                name="inviteCode"
                value={inviteCode}
                onChange={e => setInviteCode(e.target.value.toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 6))}
                maxLength={6}
                required
                placeholder="VD: A1B2C3"
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            {joinError && <ErrorMessage message={joinError} />}
            {joinedTeam && (
              <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 ring-1 ring-emerald-200">
                <span>Đã tham gia <strong>{joinedTeam.name}</strong>!</span>
                <Link className={navButtonClass} to={`/teams/${joinedTeam._id}`} onClick={() => setJoinOpen(false)}>Mở đội →</Link>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" disabled={joinBusy} onClick={() => setJoinOpen(false)}>Đóng</Button>
              <Button type="submit" busy={joinBusy} disabled={inviteCode.trim().length !== 6}>Tham gia</Button>
            </div>
          </form>
        </div>
      </dialog>
    )}

    {data ? (!data.length ? <EmptyState artwork title="Bạn chưa có đội thi." /> : <div className="grid gap-4 md:grid-cols-2">{data.map(team => {
      const isPublic = team.visibility === 'public';
      return <article className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm motion-safe:transition-shadow hover:shadow-md" key={team._id}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="[overflow-wrap:anywhere] text-lg font-bold text-slate-900">{team.name}</h2>
            <Badge className={`${isPublic ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-slate-100 text-slate-700 ring-slate-200'}`}>
              {isPublic ? 'Công khai' : 'Riêng tư'}
            </Badge>
          </div>
          <p className="mt-2 [overflow-wrap:anywhere] text-sm text-slate-600">
            {team.hackathon?.title}
            {team.hackathon?.archived && <Badge className="ml-2 bg-slate-100 text-slate-600 ring-slate-200">Đã lưu trữ</Badge>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link className={navButtonClass} to={`/teams/${team._id}`}>Chi tiết đội</Link>
        </div>
      </article>;
    })}</div>) : !error && <Loading>Đang tải đội…</Loading>}
  </section>;
}

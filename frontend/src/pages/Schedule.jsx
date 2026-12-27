import Input from '../components/Input.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useRegistrations } from '../features/registrations/RegistrationsContext.jsx';
import loadCalendar from '../features/schedule/loadCalendar.js';
import {
  addMonths, buildEvents, buildMonthCells, currentMonth, dateKey, eventsByDay, formatDayHeading,
  formatTime, monthEvents, monthRange,
} from '../features/schedule/calendar.js';
import Button from '../components/Button.jsx';
import Loading from '../components/Loading.jsx';

import ErrorMessage from '../components/ErrorMessage.jsx';
import EmptyState from '../components/EmptyState.jsx';

const weekdays = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
const badgeStyles = {
  saved: 'bg-slate-100 text-slate-600', todo: 'bg-slate-100 text-slate-600',
  in_progress: 'bg-blue-50 text-blue-700', in_review: 'bg-indigo-50 text-indigo-800',
  registered: 'bg-emerald-50 text-emerald-800', done: 'bg-emerald-50 text-emerald-800',
};
const typeStyles = {
  registration_deadline: { bar: 'border-l-[var(--bgColor-accent-emphasis)]', dot: 'bg-[var(--bgColor-accent-emphasis)]' },
  task_deadline: { bar: 'border-l-[var(--bgColor-attention-emphasis)]', dot: 'bg-[var(--bgColor-attention-emphasis)]' },
};
function eventSurface(event) {
  if (isOverdue(event)) return 'bg-red-50 text-red-800';
  if (event.category === 'task' || event.status === 'registered') return 'bg-emerald-50 text-emerald-800';
  return 'bg-slate-100 text-slate-600';
}
function isOverdue(event) {
  return event.date.getTime() < Date.now() && (event.category === 'task' ? event.status !== 'done' : event.status === 'saved');
}
function StatusBadges({ event }) {
  return <span className="inline-flex flex-wrap gap-1 text-xs">
    {event.status && <span className={`rounded-full px-2 py-0.5 ${badgeStyles[event.status] || ''}`}>{event.statusLabel}</span>}
    {isOverdue(event) && <span className="rounded-full bg-red-50 px-2 py-0.5 text-red-800">Quá hạn</span>}
  </span>;
}
function EventChip({ event }) {
  const label = `${event.typeLabel}: ${event.title}, ${formatTime(event.date)}, ${event.statusLabel || ''}${isOverdue(event) ? ', Quá hạn' : ''}`;
  const content = <><span className="shrink-0 tabular-nums">{formatTime(event.date)}</span><span className="min-w-0 truncate">{event.title}</span></>;
  const className = `flex h-6 min-w-0 items-center gap-1 overflow-hidden rounded border-l-[3px] px-1 text-xs ${typeStyles[event.type].bar} ${eventSurface(event)} focus-visible:outline-2 focus-visible:outline-indigo-700`;
  return event.href ? <Link to={event.href} className={className} aria-label={label} title={label}>{content}</Link> : <div className={className} aria-label={label} title={label}>{content}</div>;
}
function Agenda({ events, hasEvents }) {
  if (!events.length) return <EmptyState artwork title={hasEvents ? 'Không có sự kiện phù hợp bộ lọc.' : 'Không có sự kiện trong ngày này.'} className="border-dashed" />;
  return <ol className="divide-y divide-slate-100 bg-white">
    {events.map(event => <li key={event.key} className="grid min-h-[64px] grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-x-3 gap-y-2 py-3 text-sm sm:grid-cols-[4rem_minmax(0,1fr)_minmax(0,auto)]">
      <time dateTime={event.date.toISOString()} className="font-medium tabular-nums text-slate-600">{formatTime(event.date)}</time>
      <div className={`min-w-0 border-l-[3px] pl-3 ${typeStyles[event.type].bar}`}>
        {event.href ? <Link to={event.href} className="hh-link break-words [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-indigo-700" aria-label={`${event.typeLabel}: ${event.title}, ${formatTime(event.date)}, ${event.statusLabel || ''}${isOverdue(event) ? ', Quá hạn' : ''}`}>{event.title}</Link> : <span className="break-words [overflow-wrap:anywhere] font-semibold text-slate-800">{event.title}</span>}
        <p className="mt-1 break-words [overflow-wrap:anywhere] text-xs text-slate-500">{event.category === 'task' ? `Công việc · ${event.teamName}` : 'Hackathon · Hạn đăng ký'}</p>
      </div>
      <div className="col-start-2 min-w-0 sm:col-start-3 sm:max-w-56"><StatusBadges event={event} /></div>
    </li>)}
  </ol>;
}
export default function Schedule() {
  const { user, sessionId } = useAuth();
  return <CalendarWorkspace key={`${user?._id}:${sessionId.current}`} />;
}

function CalendarWorkspace() {
  const registrations = useRegistrations();
  const { sessionId } = useAuth();
  const generation = useRef(sessionId.current).current;
  const token = useRef(sessionStorage.getItem('authToken')).current;
  const [cursor, setCursor] = useState(() => currentMonth());
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const daySection = useRef(null);
  const [filter, setFilter] = useState('all');
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ loading: true });
  const sequence = useRef(0);
  const range = monthRange(cursor.year, cursor.month);
  const requestKey = `${range.dueFrom}:${range.dueTo}:${revision}`;
  const latestKey = useRef(requestKey);
  latestKey.current = requestKey;
  useEffect(() => {
    const controller = new AbortController();
    const request = ++sequence.current;
    const isCurrent = () => !controller.signal.aborted && request === sequence.current
      && latestKey.current === requestKey && sessionId.current === generation
      && sessionStorage.getItem('authToken') === token;
    setState({ loading: true, key: requestKey });
    loadCalendar(range, controller.signal, isCurrent).then(data => {
      if (isCurrent()) setState({ data, key: requestKey });
    }).catch(error => {
      if (isCurrent()) {
        controller.abort();
        setState({ key: requestKey, error: error.response?.data?.message || error.message || 'Không thể kết nối máy chủ.' });
      }
    });
    return () => controller.abort();
  }, [requestKey, generation, token, sessionId]);
  const reload = () => setRevision(value => value + 1);
  if (sessionId.current !== generation || sessionStorage.getItem('authToken') !== token
    || state.loading || state.key !== requestKey) return <Loading>Đang tải lịch cuộc thi…</Loading>;
  if (state.error) return <section><ErrorMessage message={state.error} onRetry={reload} /></section>;
  const { teams, tasks } = state.data;
  // Use the shared snapshot so Undo from a toast also updates an open calendar.
  const items = registrations?.loaded
    ? registrations.items.map(item => ({ registrationId: item._id, status: item.status, hackathon: item.hackathon }))
    : state.data.saved;

  const events = buildEvents(items, teams, tasks);
  const cells = buildMonthCells(cursor.year, cursor.month);
  const weeks = Array.from({ length: 6 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
  const filtered = events.filter(event => filter === 'all' || event.category === filter);
  const byDay = eventsByDay(filtered);
  const allInMonth = monthEvents(events, cursor.year, cursor.month);
  const inMonth = monthEvents(filtered, cursor.year, cursor.month);
  const todayKey = dateKey(new Date());
  const changeMonth = delta => {
    const next = addMonths(cursor, delta);
    setCursor(next);
    setSelectedDate(dateKey(new Date(next.year, next.month, 1)));
  };
  const selectDay = (key, scroll = false) => {
    setSelectedDate(key);
    if (scroll) { daySection.current?.scrollIntoView({ block: 'start' }); daySection.current?.focus({ preventScroll: true }); }
  };
  const dayEvents = byDay.get(selectedDate) || [];
  const selectedDay = new Date(...selectedDate.split('-').map((value, index) => Number(value) - (index === 1 ? 1 : 0)));

  return <section className="min-w-0 space-y-6">
    <PageHeader title="Lịch" description="Theo dõi hạn đăng ký Hackathon và hạn công việc." />

    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
        <div>
          <h2 className="text-lg font-bold" aria-live="polite">Tháng {cursor.month + 1}/{cursor.year}</h2>
          <p className="text-sm text-slate-600">{inMonth.length} / {allInMonth.length} sự kiện trong tháng</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => changeMonth(-1)} aria-label="Tháng trước">‹ Tháng trước</Button>
          <Button variant="secondary" onClick={() => { setCursor(currentMonth()); setSelectedDate(dateKey(new Date())); }}>Hôm nay</Button>
          <Button variant="secondary" onClick={() => changeMonth(1)} aria-label="Tháng sau">Tháng sau ›</Button>
        </div>
      </div>

      <div className="hh-segments m-4" role="group" aria-label="Loại sự kiện">
        {[['all', 'Tất cả'], ['hackathon', 'Hackathon'], ['task', 'Công việc']].map(([value, label]) => <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 px-4 pb-3 text-xs text-slate-600" aria-label="Chú thích sự kiện">
        <div className="flex flex-wrap items-center gap-3"><span className="font-semibold">Phân loại:</span><span className="inline-flex items-center gap-1"><span className="h-3 w-[3px] bg-[var(--bgColor-accent-emphasis)]" aria-hidden="true" />Hackathon</span><span className="inline-flex items-center gap-1"><span className="h-3 w-[3px] bg-[var(--bgColor-attention-emphasis)]" aria-hidden="true" />Công việc</span></div>
        <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">Tình trạng:</span><span className="rounded bg-slate-100 px-2 py-1 text-slate-600">Đang theo dõi</span><span className="rounded bg-emerald-50 px-2 py-1 text-emerald-800">Đã đăng ký / Công việc</span><span className="rounded bg-red-50 px-2 py-1 text-red-800">Quá hạn</span></div>
      </div>
      <div className="px-4 pb-3 md:hidden">
        <label className="block text-sm font-medium">Chọn ngày
          <Input density="compact" type="date" value={selectedDate} min={dateKey(new Date(cursor.year, cursor.month, 1))} max={dateKey(new Date(cursor.year, cursor.month + 1, 0))} onChange={event => { if (cells.some(cell => cell.inMonth && cell.key === event.target.value)) selectDay(event.target.value); }}  />
        </label>
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] table-fixed border-collapse text-left">
          <thead>
            <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
              {weekdays.map(day => <th key={day} scope="col" className="border-b border-slate-200 px-2 py-2 text-center">{day}</th>)}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, weekIndex) => <tr key={weekIndex}>
              {week.map(cell => {
                const dayEvents = cell.inMonth ? (byDay.get(cell.key) || []) : [];
                const isToday = cell.key === todayKey;
                const selected = cell.key === selectedDate;
                return <td key={cell.key} className={`border-b border-r border-slate-100 p-1 align-top ${selected ? 'bg-indigo-50 ring-1 ring-inset ring-indigo-500' : cell.inMonth ? 'bg-white' : 'bg-slate-50'}`}>
                  <div className="h-40 overflow-hidden">
                    <button type="button" disabled={!cell.inMonth} onClick={() => selectDay(cell.key)} aria-pressed={selected} aria-label={`Chọn ${formatDayHeading(cell.date)}`} aria-current={isToday ? 'date' : undefined} className={`mb-1 flex h-7 w-full items-center rounded px-1 text-xs focus-visible:outline-2 focus-visible:outline-indigo-700 ${!cell.inMonth ? 'text-slate-500' : ''}`}>
                      <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${isToday ? 'bg-indigo-700 text-white' : ''}`}>{cell.day}</span>
                    </button>
                    <ul className="space-y-1">{dayEvents.slice(0, 3).map(event => <li key={event.key}><EventChip event={event} /></li>)}</ul>
                    {dayEvents.length > 3 && <button type="button" onClick={() => selectDay(cell.key, true)} className="mt-1 block h-6 w-full truncate text-left text-xs font-semibold text-indigo-700 focus-visible:outline-2" aria-label={`Xem thêm ${dayEvents.length - 3} sự kiện, ${formatDayHeading(cell.date)}`}>+{dayEvents.length - 3} sự kiện khác</button>}
                  </div>
                </td>;
              })}
            </tr>)}
          </tbody>
        </table>
      </div>

      <div ref={daySection} tabIndex={-1} className="border-t border-slate-200 p-4 focus-visible:outline-2 focus-visible:outline-indigo-700">
        <h3 className="mb-1 text-lg font-bold">Sự kiện trong ngày</h3><p className="mb-3 text-sm" aria-live="polite">{formatDayHeading(selectedDay)} · {dayEvents.length} sự kiện</p>
        <Agenda events={dayEvents} hasEvents={events.some(event => event.dateKey === selectedDate)} />
      </div>
    </div>

    <p className="text-xs text-slate-600">Thời gian hiển thị theo giờ địa phương.</p>
  </section>;
}

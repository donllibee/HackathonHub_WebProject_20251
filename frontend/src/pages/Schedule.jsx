import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getSchedule } from '../api/registrations.js';
import usePersonalData from '../features/registrations/usePersonalData.js';
import {
  addMonths, buildEvents, buildMonthCells, currentMonth, dateKey, eventsByDay, formatDayHeading,
  formatTime, monthEvents, statusLabels,
} from '../features/schedule/calendar.js';
import Button from '../components/Button.jsx';
import Loading from '../components/Loading.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

const weekdays = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
const statusStyles = {
  saved: { chip: 'bg-slate-50 text-slate-800 ring-slate-200', badge: 'bg-slate-100 text-slate-700 ring-slate-200', dot: 'bg-slate-500' },
  preparing: { chip: 'bg-indigo-50 text-indigo-900 ring-indigo-200', badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200', dot: 'bg-indigo-500' },
  registered: { chip: 'bg-emerald-50 text-emerald-900 ring-emerald-200', badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
};
const typeStyles = {
  deadline: { bar: 'border-l-amber-500', dot: 'bg-amber-500' },
  start: { bar: 'border-l-indigo-500', dot: 'bg-indigo-500' },
  end: { bar: 'border-l-emerald-500', dot: 'bg-emerald-500' },
};

function EventChip({ event }) {
  const status = statusStyles[event.status] || statusStyles.saved;
  const type = typeStyles[event.type] || { bar: 'border-l-slate-400' };
  const className = `block min-w-0 rounded-md border-l-4 px-2 py-1 ring-1 ${type.bar} ${status.chip}`;
  const label = `${event.typeLabel}: ${event.title} (${event.statusLabel})${event.archived ? ' - Đã lưu trữ' : ''}`;
  const content = <>
    <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-600">{formatTime(event.date)} · {event.typeShort}</span>
    <span className="block break-words text-xs font-semibold leading-snug">{event.title}</span>
  </>;
  if (event.archived) return <div className={className} title={label} aria-label={label}>{content}</div>;
  return <Link to={`/hackathons/${encodeURIComponent(event.hackathonId)}`} className={`${className} motion-safe:transition-shadow hover:ring-indigo-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700`} title={label} aria-label={label}>{content}</Link>;
}

function Agenda({ events }) {
  const groups = [];
  for (const event of events) {
    const last = groups[groups.length - 1];
    if (last?.key === event.dateKey) last.events.push(event);
    else groups.push({ key: event.dateKey, date: event.date, events: [event] });
  }
  if (!groups.length) return <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600">Không có sự kiện nào trong tháng này. Dùng nút chuyển tháng để xem các tháng khác.</p>;
  return <ol className="space-y-4">
    {groups.map(group => <li key={group.key}>
      <h4 className="text-sm font-bold text-slate-800">{formatDayHeading(group.date)}</h4>
      <ul className="mt-2 space-y-2">
        {group.events.map(event => {
          const status = statusStyles[event.status] || statusStyles.saved;
          const type = typeStyles[event.type] || { dot: 'bg-slate-400' };
          return <li key={event.key} className="flex flex-wrap items-start gap-x-3 gap-y-1 rounded-lg border border-slate-200 p-3 text-sm">
            <span className="inline-flex items-center gap-1.5 tabular-nums text-slate-600"><span className={`h-2 w-2 rounded-full ${type.dot}`} aria-hidden="true" />{formatTime(event.date)}</span>
            <span className="font-medium text-slate-700">{event.typeLabel}</span>
            {event.archived
              ? <span className="min-w-0 break-words font-semibold text-slate-800">{event.title}</span>
              : <Link to={`/hackathons/${encodeURIComponent(event.hackathonId)}`} className="min-w-0 break-words font-semibold text-indigo-700 underline underline-offset-4">{event.title}</Link>}
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${status.badge}`}>{event.statusLabel}</span>
            {event.archived && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200">Đã lưu trữ</span>}
          </li>;
        })}
      </ul>
    </li>)}
  </ol>;
}

export default function Schedule() {
  const [state, reload] = usePersonalData(getSchedule);
  const [cursor, setCursor] = useState(() => currentMonth());
  if (state.loading) return <Loading>Đang tải lịch cuộc thi…</Loading>;
  if (state.error) return <section><ErrorMessage message={state.error} onRetry={reload} /></section>;
  const items = state.data || [];
  if (!items.length) return <section className="space-y-5">
    <div>
      <h1 className="text-2xl font-bold sm:text-3xl">Lịch cuộc thi</h1>
      <p className="mt-1 text-slate-600">Các mốc thời gian của những cuộc thi bạn đang theo dõi.</p>
    </div>
    <EmptyState title="Chưa theo dõi cuộc thi nào." hint="Lưu cuộc thi từ danh sách để hạn đăng ký và lịch diễn ra xuất hiện trên lịch." to="/" cta="Khám phá Hackathon" />
  </section>;

  const events = buildEvents(items);
  const cells = buildMonthCells(cursor.year, cursor.month);
  const weeks = Array.from({ length: 6 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
  const byDay = eventsByDay(events);
  const inMonth = monthEvents(events, cursor.year, cursor.month);
  const todayKey = dateKey(new Date());
  const changeMonth = delta => setCursor(value => addMonths(value, delta));

  return <section className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">Lịch cuộc thi</h1>
        <p className="mt-1 text-slate-600">Các mốc thời gian của những cuộc thi bạn đang theo dõi.</p>
      </div>
      <Link to="/my-hackathons" className="inline-flex min-h-11 items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 no-underline hover:bg-indigo-100">Quản lý đã lưu</Link>
    </div>

    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
        <div>
          <h2 className="text-lg font-bold" aria-live="polite">Tháng {cursor.month + 1}/{cursor.year}</h2>
          <p className="text-sm text-slate-600">Đang theo dõi {items.length} cuộc thi · {inMonth.length} sự kiện trong tháng</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => changeMonth(-1)} aria-label="Tháng trước">‹ Tháng trước</Button>
          <Button variant="secondary" onClick={() => setCursor(currentMonth())}>Hôm nay</Button>
          <Button variant="secondary" onClick={() => changeMonth(1)} aria-label="Tháng sau">Tháng sau ›</Button>
        </div>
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
                return <td key={cell.key} className={`h-28 border-b border-r border-slate-100 p-1.5 align-top last:border-r-0 ${cell.inMonth ? 'bg-white' : 'bg-slate-50'}`}>
                  <div className="mb-1 flex items-center">
                    <span aria-current={isToday ? 'date' : undefined} className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold ${isToday ? 'bg-indigo-700 text-white' : cell.inMonth ? 'text-slate-800' : 'text-slate-400'}`}>
                      {cell.day}{isToday && <span className="sr-only"> (hôm nay)</span>}
                    </span>
                  </div>
                  <ul className="space-y-1">
                    {dayEvents.map(event => <li key={event.key}><EventChip event={event} /></li>)}
                  </ul>
                </td>;
              })}
            </tr>)}
          </tbody>
        </table>
      </div>

      <div className="border-t border-slate-200 p-4">
        <h3 className="mb-3 text-lg font-bold">Sự kiện trong tháng</h3>
        <Agenda events={inMonth} />
      </div>
    </div>

    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
      <span className="font-semibold text-slate-700">Chú thích:</span>
      {Object.entries(statusLabels).map(([key, label]) => <span key={key} className="inline-flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-full ${statusStyles[key].dot}`} aria-hidden="true" />{label}</span>)}
      <span className="inline-flex items-center gap-1.5"><span className="h-3 w-1 rounded-sm bg-amber-500" aria-hidden="true" />Hạn ĐK</span>
      <span className="inline-flex items-center gap-1.5"><span className="h-3 w-1 rounded-sm bg-indigo-500" aria-hidden="true" />Bắt đầu</span>
      <span className="inline-flex items-center gap-1.5"><span className="h-3 w-1 rounded-sm bg-emerald-500" aria-hidden="true" />Kết thúc</span>
      <span>Thời gian hiển thị theo giờ địa phương.</span>
    </div>
  </section>;
}

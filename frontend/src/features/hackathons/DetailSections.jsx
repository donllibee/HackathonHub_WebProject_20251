import SaveButton from '../registrations/SaveButton.jsx';
import { buttonClassName } from '../../components/Button.jsx';
import { eventDate, eventFormat } from './presentation.js';

export function DetailIcon({ name, ...props }) {
  const paths = {
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 11h18" /></>,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2" /></>,
    external: <><path d="M14 3h7v7m0-7L10 14M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5" /></>,
    people: <><circle cx="9" cy="8" r="3" /><path d="M3 21v-3a6 6 0 0 1 12 0v3m1-16a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v3" /></>,
    refresh: <><path d="M20 7a9 9 0 1 0 1 8M20 2v6h-6" /></>,
    arrow: <path d="m14 6-6 6 6 6" />,
    flag: <><path d="M5 21V3m0 1c4-3 10 3 14 0v10c-4 3-10-3-14 0" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}

// Suppress a location only when it repeats the format, not when it adds a venue.
export function meaningfulLocation(item) {
  const value = item.location?.trim();
  if (!value) return '';
  const aliases = {
    online: ['online', 'trực tuyến', 'truc tuyen'],
    offline: ['offline', 'trực tiếp', 'truc tiep'],
    hybrid: ['hybrid', 'kết hợp', 'ket hop'],
  };
  return aliases[item.format]?.includes(value.toLocaleLowerCase('vi-VN')) ? '' : value;
}

function dateRange(item) {
  if (!item.startDate) return '';
  const start = eventDate(item.startDate);
  return item.endDate && eventDate(item.endDate) !== start ? `${start} — ${eventDate(item.endDate)}` : start;
}

export function EventHeader({ item, isOpen, stage }) {
  const location = meaningfulLocation(item);
  const topic = item.topic?.trim();
  const hasTopic = topic && topic.toLocaleLowerCase('vi-VN') !== 'khác';
  const initials = (item.organizer || item.title).trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toLocaleUpperCase('vi-VN');
  return <header className="hd-header">
    <div className="hd-header-top"><p className="hd-eyebrow">Hackathon{hasTopic && <> <span aria-hidden="true">/</span> {topic}</>}</p><div className="hd-header-bookmark"><SaveButton key={item._id} hackathonId={item._id} compact /></div></div>
    <h1>{item.title}</h1>
    {item.organizer && <div className="hd-organizer"><span className="hd-organizer-mark" aria-hidden="true">{initials}</span><div><span className="hd-organizer-label">Đơn vị tổ chức</span><p>{item.organizer}</p></div></div>}
    <div className="hd-header-footer">
      <div className="hd-meta"><span><DetailIcon name="calendar" />{dateRange(item)}</span>{item.format && <span className="hd-format">{eventFormat(item.format)}</span>}{location && <span><DetailIcon name="pin" />{location}</span>}</div>
      <div className="hd-statuses"><span className={`hd-registration ${isOpen ? 'is-open' : ''}`}><i aria-hidden="true" />{isOpen ? 'Đang mở đăng ký' : 'Đã đóng đăng ký'}</span><span className="hd-stage">{stage}</span></div>
    </div>
  </header>;
}

export function EventTimeline({ item, now = Date.now() }) {
  const milestones = [
    { key: 'registrationDeadline', label: 'Hạn đăng ký', icon: 'clock', past: 'Đã đóng', future: 'Còn hạn' },
    { key: 'startDate', label: 'Bắt đầu cuộc thi', icon: 'flag', past: 'Đã bắt đầu', future: 'Sắp tới' },
    { key: 'endDate', label: 'Kết thúc cuộc thi', icon: 'check', past: 'Đã kết thúc', future: 'Sắp tới' },
  ].filter(({ key }) => item[key] && !Number.isNaN(new Date(item[key]).getTime()));
  if (!milestones.length) return null;
  return <section className="hd-timeline-section" aria-labelledby="hd-timeline-title">
    <h2 id="hd-timeline-title">Các mốc thời gian</h2>
    <ol className="hd-timeline">{milestones.map(({ key, label, icon, past, future }) => {
      const elapsed = key === 'startDate' ? new Date(item[key]).getTime() <= now : new Date(item[key]).getTime() < now;
      return <li key={key} className={elapsed ? 'is-elapsed' : ''}><span className="hd-timeline-marker"><DetailIcon name={icon} /></span><div className="hd-milestone"><div className="hd-milestone-heading"><h3>{label}</h3><span>{elapsed ? past : future}</span></div><time dateTime={item[key]}>{eventDate(item[key])}<span>{new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit' }).format(new Date(item[key]))}</span></time></div></li>;
    })}</ol>
  </section>;
}

export function EventActionPanel({ item, isOpen }) {
  return <aside className="hd-action-panel" aria-labelledby="hd-action-title">
    <span className="hd-panel-icon"><DetailIcon name="external" /></span>
    <p className="hd-eyebrow">Tham gia cuộc thi</p>
    <h2 id="hd-action-title">{isOpen ? 'Sẵn sàng thử sức?' : 'Đăng ký đã khép lại'}</h2>
    <p className="hd-action-description">{isOpen ? 'Tìm hiểu thể lệ và hoàn tất đăng ký trên website của ban tổ chức.' : 'Bạn vẫn có thể xem thể lệ và thông tin cập nhật trên website của ban tổ chức.'}</p>
    <a href={item.registrationUrl} target="_blank" rel="noopener noreferrer" className={`${buttonClassName()} hd-official-action`}>{isOpen ? 'Đăng ký chính thức' : 'Website cuộc thi'}<DetailIcon name="external" /></a>
    <p className="hd-external-note">Mở website bên ngoài HackathonHub</p>
    {item.sourceUrl && <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="hh-link hd-source-link">Nguồn thông tin<DetailIcon name="external" /></a>}
  </aside>;
}

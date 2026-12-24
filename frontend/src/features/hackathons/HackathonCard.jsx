import { Link, useLocation } from 'react-router-dom';
import SaveButton from '../registrations/SaveButton.jsx';
import { eventDate, eventFormat, eventStage } from './presentation.js';

export default function HackathonCard({ item }) {
  const location = useLocation();
  const isOpen = new Date(item.registrationDeadline) >= new Date();
  const detailState = location.search ? { fromSearch: location.search } : undefined;
  return <article className="discovery-card">
    <div className="discovery-card-identity"><span className="event-monogram" aria-hidden="true">{(item.topic || item.title).slice(0, 2).toUpperCase()}</span><span className="event-topic">{item.topic || 'Hackathon'}</span><SaveButton hackathonId={item._id} compact /></div>
    <div className="discovery-card-body">
      <p className="event-eyebrow">{eventFormat(item.format)}<span aria-hidden="true"> · </span>{eventStage(item)}</p>
      <h2><Link className="hh-link event-card-link" to={`/hackathons/${item._id}`} state={detailState}>{item.title}</Link></h2>
      {item.organizer && <p className="event-organizer">{item.organizer}</p>}
      {item.location && <p className="event-location">{item.location}</p>}
    </div>
    <footer className="discovery-card-footer"><span className={isOpen ? 'event-registration is-open' : 'event-registration'}>{isOpen ? 'Đang mở đăng ký' : 'Đã đóng đăng ký'}</span><div className="event-deadline"><span>Hạn đăng ký</span><time dateTime={item.registrationDeadline} title={eventDate(item.registrationDeadline, true)}>{eventDate(item.registrationDeadline)}</time></div><span className="event-explore" aria-hidden="true">Khám phá cuộc thi <span>↗</span></span></footer>
  </article>;
}

import PageHeader from '../components/PageHeader.jsx';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Filters from '../features/hackathons/Filters.jsx';
import HackathonCard from '../features/hackathons/HackathonCard.jsx';
import ListResults from '../features/hackathons/ListResults.jsx';
import useHackathons from '../features/hackathons/useHackathons.js';
import '../features/hackathons/discovery.css';
export default function Hackathons() {
  const [query] = useSearchParams();
  const [revision, setRevision] = useState(0);
  const state = useHackathons(query, false, revision);
  return <section className="discovery-page"><PageHeader className="discovery-header" eyebrow="Hackline · Mọi hackathon trên một dòng" title="Khám phá Hackathon" description="Tìm cuộc thi phù hợp, lưu lịch quan trọng và kết nối với đội thi của bạn." actions={<Link className="hh-link discovery-saved-link" to="/my-hackathons">Cuộc thi đã lưu ›</Link>} /><Filters />
    <ListResults state={state} retry={() => setRevision(value => value + 1)}><div className="discovery-grid">{state.data?.items.map(item => <HackathonCard key={item._id} item={item} />)}</div></ListResults>
  </section>;
}
